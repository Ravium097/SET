# BASE native 1.1 — gym rest timer

The existing `settings.timerEnd` (Unix milliseconds) and `settings.paused` remain the source of truth. There is no database migration or workout-data change. The PWA remains a separate build and does not call this iOS plugin. Existing public version 3.1.0 is retained; native build number is 2.

## Implementation

- `src/services/restTimerActivity.ts` observes loaded timer settings and foreground visibility, serializing calls to the local Capacitor `RestTimer` bridge. It never syncs initial placeholder settings or ticks every second.
- `BaseBridgeViewController` registers `RestTimerPlugin`; both the scene delegate and storyboard use this controller.
- `RestTimerCoordinator` starts or updates one ActivityKit activity; pauses freeze the time; resume and +30 change the end timestamp; cancel and workout completion end it. Existing activities are recovered after relaunch and duplicates are ended.
- `Shared/RestTimerAttributes.swift` is compiled into both the app and the embedded WidgetKit extension.
- Compact, minimal, expanded and lock-screen views use `Text(timerInterval:countsDown:)`. The system renders the countdown independently of the web view and clamps it at zero. Read-only, monochrome UI; German and English labels follow the app language. Tap the activity to return to BASE.
- A local notification is requested on the first running rest timer. Denial does not prevent the timer or Live Activity. Pause/cancel removes pending notifications; resume/+30 replaces the deadline. No remote notification service, App Group, paid entitlement or background execution workaround is used.
- iOS 16.2+ supports the Live Activity; the app retains its iOS 15 deployment target and guards unsupported systems.

## Completion limitation

A local ActivityKit timer cannot guarantee ending/removing an activity at the exact deadline while iOS suspends or terminates the app. `staleDate` is a freshness marker, not a scheduled `end` call. The countdown stops at 0:00; the system may subsequently show the finished label. The local notification is independently scheduled by iOS (subject to notification permission, Focus and system delivery policy). Expired activities are ended while BASE is executing and on return to the foreground. No promise of exact background dismissal is made.

## Build

```sh
npm run ios:sync
xcodebuild -project ios/App/App.xcodeproj -scheme App -configuration Debug \
  -destination 'id=<connected-device-udid>' -allowProvisioningUpdates build
```

Keep both targets on the existing Personal Team. The extension identifier is `com.ravium097.base.RestTimerActivity`; the app identifier remains `com.ravium097.base`. Install as an update, never uninstall to refresh the signing; uninstalling would erase local data.

## Verification checklist

1. Complete a normal set: rest timer starts and the Live Activity appears after leaving BASE.
2. Compare remaining seconds in BASE, compact Island, expanded Island and lock screen.
3. Pause: time freezes and no completion notification remains pending. Resume: new deadline.
4. +30: both views and notification deadline extend. Rapid pause/resume/+30 must not restore old state.
5. Cancel or finish the workout: activity and pending notification disappear.
6. Wait through a short timer in the foreground and in the background. Background countdown stays at zero; local notification arrives if permitted; reopen BASE to remove any stale activity.
7. Relaunch with a running or expired timer; no duplicates or newly restarted expired timer.
8. Deny notifications or disable Live Activities: the existing app timer continues to work.

References: [Apple ActivityKit](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities), [Capacitor custom native code](https://capacitorjs.com/docs/ios/custom-code).
