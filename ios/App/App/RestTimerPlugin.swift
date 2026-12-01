import ActivityKit
import Capacitor
import UserNotifications
import UIKit

@objc(RestTimerPlugin)
public class RestTimerPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "RestTimerPlugin"
    public let jsName = "RestTimer"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "sync", returnType: CAPPluginReturnPromise)]

    @objc func sync(_ call: CAPPluginCall) {
        guard #available(iOS 16.2, *) else {
            call.resolve(["supported": false]); return
        }
        let end = call.getDouble("timerEnd")
        let paused = call.getInt("paused")
        guard (end == nil || (end!.isFinite && end! > 0)),
              (paused == nil || (paused! >= 0 && paused! <= 86400)) else {
            call.reject("Invalid rest timer timestamp or duration"); return
        }
        Task { @MainActor in
            RestTimerCoordinator.shared.enqueue {
                do {
                    let active = try await RestTimerCoordinator.shared.sync(
                        endDate: end.map { Date(timeIntervalSince1970: $0 / 1000) },
                        paused: paused, language: call.getString("language") ?? "de",
                        workoutId: call.getString("workoutId"), workoutStarted: call.getDouble("workoutStarted").map { Date(timeIntervalSince1970: $0 / 1000) },
                        exercise: call.getString("exercise"), completedSets: call.getInt("completedSets"), totalSets: call.getInt("totalSets"))
                    call.resolve(["supported": true, "active": active])
                } catch {
                    call.reject("Could not synchronize rest timer: \(error.localizedDescription)")
                }
            }
        }
    }
}

@available(iOS 16.2, *)
@MainActor
final class RestTimerCoordinator {
    static let shared = RestTimerCoordinator()
    private let notificationID = "base.rest-timer.finished"
    private var pending: Task<Void, Never>?
    private var completion: Task<Void, Never>?
    private var notificationRevision = 0
    private var notificationTask: Task<Void, Never>?
    private var foregroundObserver: NSObjectProtocol?

    private init() {
        foregroundObserver = NotificationCenter.default.addObserver(
            forName: UIApplication.didBecomeActiveNotification, object: nil, queue: .main
        ) { _ in
            Task { @MainActor in
                self.enqueue { await self.finishExpiredActivities() }
            }
        }
    }

    func enqueue(_ operation: @escaping @MainActor () async -> Void) {
        let previous = pending
        pending = Task { await previous?.value; await operation() }
    }

    func sync(endDate: Date?, paused: Int?, language: String, workoutId: String?, workoutStarted: Date?, exercise: String?, completedSets: Int?, totalSets: Int?) async throws -> Bool {
        completion?.cancel()
        let running = paused == nil && (endDate ?? .distantPast) > Date()
        let isPaused = (paused ?? 0) > 0
        if !running && !isPaused && workoutId == nil {
            notificationRevision += 1
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notificationID])
            // Keep a just-delivered completion notification, remove it only on explicit cancel.
            if endDate == nil {
                UNUserNotificationCenter.current().removeDeliveredNotifications(withIdentifiers: [notificationID])
            }
            for activity in Activity<RestTimerAttributes>.activities {
                await activity.end(nil, dismissalPolicy: .immediate)
            }
            return false
        }

        let state = RestTimerAttributes.ContentState(
            endDate: endDate ?? Date().addingTimeInterval(Double(paused ?? 0)),
            pausedSeconds: isPaused ? paused : nil, language: language, workoutId: workoutId, workoutStarted: workoutStarted, exercise: exercise, completedSets: completedSets, totalSets: totalSets, restStarted: Activity<RestTimerAttributes>.activities.first.flatMap { $0.content.state.endDate > Date() ? $0.content.state.restStarted : nil } ?? Date())
        if running || isPaused { scheduleNotification(for: state) } else {
            notificationRevision += 1
            UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notificationID])
        }
        let content = ActivityContent(state: state, staleDate: running ? state.endDate : nil)
        let activities = Activity<RestTimerAttributes>.activities.filter {
            $0.activityState == .active || $0.activityState == .stale
        }
        if let activity = activities.first {
            await activity.update(content)
            for duplicate in activities.dropFirst() {
                await duplicate.end(nil, dismissalPolicy: .immediate)
            }
        } else if ActivityAuthorizationInfo().areActivitiesEnabled {
            _ = try Activity.request(attributes: RestTimerAttributes(startDate: Date()),
                                     content: content, pushType: nil)
        }
        if running {
            let delay = max(0, state.endDate.timeIntervalSinceNow)
            completion = Task {
                // Best effort while executing. No fake background mode: system-rendered
                // countdown + scheduled notification cover suspension/termination.
                try? await Task.sleep(nanoseconds: UInt64(min(delay, 86400) * 1_000_000_000))
                guard !Task.isCancelled else { return }
                self.enqueue { await self.finishExpiredActivities() }
            }
        }
        return !Activity<RestTimerAttributes>.activities.isEmpty
    }

    private func finishExpiredActivities() async {
        for activity in Activity<RestTimerAttributes>.activities {
            let state = activity.content.state
            if state.pausedSeconds == nil && state.endDate <= Date() {
                if state.workoutId != nil {
                    await activity.update(ActivityContent(state: state, staleDate: nil))
                    continue
                }
                await activity.end(ActivityContent(state: state, staleDate: state.endDate), dismissalPolicy: .immediate)
            }
        }
    }

    private func scheduleNotification(for state: RestTimerAttributes.ContentState) {
        notificationRevision += 1
        let revision = notificationRevision
        let center = UNUserNotificationCenter.current()
        center.removePendingNotificationRequests(withIdentifiers: [notificationID])
        center.removeDeliveredNotifications(withIdentifiers: [notificationID])
        guard state.pausedSeconds == nil else { return }
        // Permission prompts must not delay ActivityKit or block a later pause/cancel.
        let previous = notificationTask
        notificationTask = Task {
            await previous?.value
            guard revision == notificationRevision else { return }
            var settings = await center.notificationSettings()
            if settings.authorizationStatus == .notDetermined {
                _ = try? await center.requestAuthorization(options: [.alert, .sound])
                settings = await center.notificationSettings()
            }
            guard revision == notificationRevision,
                  settings.authorizationStatus == .authorized || settings.authorizationStatus == .provisional,
                  state.endDate > Date() else { return }
            let content = UNMutableNotificationContent()
            content.title = "BASE."
            content.body = state.isEnglish ? "Rest finished. Ready for your next set." : "Pause beendet. Bereit für deinen nächsten Satz."
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1, state.endDate.timeIntervalSinceNow), repeats: false)
            do {
                try await center.add(UNNotificationRequest(identifier: notificationID, content: content, trigger: trigger))
                // A cancellation may have arrived while the system stored the request.
                if revision != notificationRevision {
                    center.removePendingNotificationRequests(withIdentifiers: [notificationID])
                }
            } catch {
                NSLog("BASE rest notification failed: %@", error.localizedDescription)
            }
        }
    }
}
