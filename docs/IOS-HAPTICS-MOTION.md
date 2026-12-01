# BASE 1.1 — haptics and motion

Uses @capacitor/haptics 8.0.2 with Capacitor 8.6.3. The plugin invokes UISelectionFeedbackGenerator, UIImpactFeedbackGenerator and UINotificationFeedbackGenerator on iOS. `services/haptics.ts` centralizes foreground, preference, failure and short duplicate-feedback guards. Web feedback is intentionally a silent no-op, without navigator.vibrate.

Existing interactions: dock/progress navigation, numeric +/- (only actual value changes), set type, language/theme/rest-duration selections, persisted set completion (medium), pause/resume/cancel (light), +30 seconds (selection), foreground expiry and saved workout completion (success), and handled validation/save errors. Automatic timer start accompanies the medium set-completion signal; it does not add a second vibration. Typing and scrolling are silent.

The native Settings screen offers a persisted Haptic feedback toggle. The optional settings.haptics field is included in backups and accepts old backups without migration; absence means enabled. No workout or timer schema fields are changed.

Motion is CSS and Web Animations inside WKWebView, not UIKit navigation transitions. Existing press states, set completion styling, timer appearance/completion and sheet entry are refined. Route fades do not remount editors. prefers-reduced-motion disables CSS motion and route fades, including pre-existing press scaling. Existing dialog focus management, touch sizes and focus outlines remain intact. No new gesture recognizers or UI rewrite.

The ActivityKit bridge, extension and timer persistence are unchanged by this feature. The same native build includes them. No production deployment is performed.

Verification: 110 unit/integration tests pass, translations pass, native/web bundles build, browser layout checks pass at six viewport sizes and existing workout/backup flow passes. Device build/install and remaining hands-on observations are recorded in the accompanying task report.

Reference: https://capacitorjs.com/docs/apis/haptics
