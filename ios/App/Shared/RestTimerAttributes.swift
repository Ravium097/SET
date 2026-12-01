import ActivityKit
import Foundation

@available(iOS 16.2, *)
struct RestTimerAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var endDate: Date
        var pausedSeconds: Int?
        var language: String
        var workoutId: String?
        var workoutStarted: Date?
        var exercise: String?
        var completedSets: Int?
        var totalSets: Int?
        var restStarted: Date?

        var isEnglish: Bool { language == "en" }
        var title: String { isEnglish ? "Rest timer" : "Pausentimer" }
        var finished: String { isEnglish ? "Rest finished" : "Pause beendet" }
        var paused: String { isEnglish ? "Paused" : "Pausiert" }
    }
    var startDate: Date
}

import AppIntents

func queueBaseAction(_ action: String) {
    guard ["reps", "start", "resume", "focus"].contains(action) else {return}
    UserDefaults.standard.set(action, forKey: "base.instant.action")
    NotificationCenter.default.post(name: Notification.Name("BaseInstantAction"), object: nil)
}
@available(iOS 16.0, *)
struct OpenPushupTracker: AppIntent {
    static var title: LocalizedStringResource = "Push-up Tracker öffnen"
    static var description = IntentDescription("Öffnet BASE Reps. Die Kamera startet erst nach deiner Bestätigung in BASE.")
    static var openAppWhenRun: Bool = true
    @MainActor func perform() async throws -> some IntentResult {
        queueBaseAction("reps")
        return .result()
    }
}
