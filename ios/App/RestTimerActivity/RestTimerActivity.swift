import ActivityKit
import SwiftUI
import WidgetKit
import AppIntents

private struct Countdown: View {
    let context: ActivityViewContext<RestTimerAttributes>
    var body: some View {
        if let seconds = context.state.pausedSeconds {
            Text("\(seconds / 60):\(String(format: "%02d", seconds % 60))")
                .monospacedDigit()
        } else if let started = context.state.workoutStarted, context.isStale || context.state.endDate <= Date() {
            Text(started, style: .timer).monospacedDigit()
        } else {
            // The system renders this timestamp countdown while BASE is suspended.
            // Unlike Text(date, style: .timer), it never counts upward after zero.
            Text(timerInterval: min(context.attributes.startDate, context.state.endDate)...context.state.endDate,
                 countsDown: true, showsHours: false)
                .monospacedDigit()
        }
    }
}

struct RestTimerActivity: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: RestTimerAttributes.self) { context in
            HStack(spacing: 16) {
                Image(systemName: context.state.pausedSeconds == nil ? "timer" : "pause.fill")
                    .font(.title2)
                VStack(alignment: .leading, spacing: 5) {
                    Text("BASE.").font(.headline).tracking(3)
                    Text(status(context)).font(.subheadline).foregroundStyle(.secondary)
                    if let exercise = context.state.exercise {Text(exercise).font(.caption).lineLimit(1)}
                    if let total = context.state.totalSets {Text("\(context.state.completedSets ?? 0)/\(total) \(context.state.isEnglish ? "sets" : "Sätze")").font(.caption)}
                    if context.state.endDate > Date(), context.state.pausedSeconds == nil, !context.isStale {
                        ProgressView(timerInterval: min(context.state.restStarted ?? context.attributes.startDate, context.state.endDate)...context.state.endDate, countsDown: false).tint(.white)
                    }
                }
                Spacer()
                Countdown(context: context).font(.system(size: 36, weight: .semibold, design: .rounded))
                    .frame(width: 130, alignment: .trailing)
            }
            .padding(20)
            .activityBackgroundTint(.black)
            .activitySystemActionForegroundColor(.white)
            .foregroundStyle(.white)
            .colorScheme(.dark)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("BASE.").font(.headline).tracking(2).padding(.top, 8)
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Image(systemName: context.state.pausedSeconds == nil ? "timer" : "pause.fill")
                        .padding(.top, 8)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(spacing: 4) {
                        Countdown(context: context)
                            .font(.system(size: 42, weight: .semibold, design: .rounded))
                            .frame(maxWidth: 180)
                        Text(context.state.exercise ?? status(context)).font(.caption).lineLimit(1)
                        if let total = context.state.totalSets {Text("\(context.state.completedSets ?? 0)/\(total) \(context.state.isEnglish ? "sets" : "Sätze")").font(.caption)}
                        if context.state.endDate > Date(), context.state.pausedSeconds == nil, !context.isStale {
                            ProgressView(timerInterval: min(context.state.restStarted ?? context.attributes.startDate, context.state.endDate)...context.state.endDate, countsDown: false).tint(.white)
                        }
                    }.padding(.bottom, 8)
                }
            } compactLeading: {
                Image(systemName: context.state.pausedSeconds == nil ? "timer" : "pause.fill")
            } compactTrailing: {
                Countdown(context: context).font(.caption.weight(.semibold)).frame(width: 48)
            } minimal: {
                Countdown(context: context).font(.system(size: 11, weight: .semibold)).frame(width: 36)
            }
            .keylineTint(.white)
        }
    }

    private func status(_ context: ActivityViewContext<RestTimerAttributes>) -> String {
        if context.state.pausedSeconds != nil { return context.state.paused }
        if context.state.workoutId != nil && (context.isStale || context.state.endDate <= Date()) {return context.state.isEnglish ? "Workout" : "Im Training"}
        return context.isStale ? context.state.finished : context.state.title
    }
}


@main
struct BaseWidgets: WidgetBundle {
    var body: some Widget {
        RestTimerActivity()
        if #available(iOS 18.0, *) { BasePushupControl() }
    }
}
@available(iOS 18.0, *)
struct BasePushupControl: ControlWidget {
    var body: some ControlWidgetConfiguration {
        StaticControlConfiguration(kind: "com.ravium097.base.pushups") {
            ControlWidgetButton(action: OpenPushupTracker()) {
                Label("Push-up Tracker", systemImage: "figure.strengthtraining.functional")
            }
        }
        .displayName("Push-up Tracker")
        .description("Öffnet BASE Reps. Kamera erst nach Start.")
    }
}
