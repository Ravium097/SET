# BASE 1.3.0 – PERFORMANCE

Stand: 1. Dezember 2026. Umsetzung im bestehenden Repository:
`/Users/noah/Documents/Codex/2026-11-30/referenced-chatgpt-conversation-this-is-an/work/SET`

Version 1.3.0, nativer Build 4. Bestehende Änderungen aus BASE 1.1 und 1.2 wurden erhalten. Datenbank `SET`, App-ID `com.ravium097.base` und bestehende Datensätze bleiben unverändert. Kein Commit, Push, öffentliches Deployment oder Geräteinstallation dieses Updates.

## Implementierte Features

### BASE Live

Die vorhandene ActivityKit-/WidgetKit-Integration wurde erweitert, nicht dupliziert:

- Trainingszeit anhand des gespeicherten Trainingsbeginns.
- Aktuelle Übung und abgeschlossene/gesamte Sätze dieser Übung.
- Pausen-Countdown mit Fortschrittsanzeige und pausiertem Zustand.
- Sperrbildschirm sowie kompakte, minimale und erweiterte Dynamic Island.
- Gemeinsame Activity für Training und Pause; Aktualisierungen werden serialisiert.
- Abgelaufene Pause wechselt während laufender App zum Trainingszustand; im Hintergrund verwendet die Darstellung den systemseitigen Stale-Zustand und gespeicherte Zeitpunkte.
- Trainingsabschluss beziehungsweise Verwerfen beendet die Activity; bestehende Timer-Benachrichtigungen werden bereinigt.
- Vorhandene lokale Benachrichtigung zum Pausenende erhalten. Keine Push-Infrastruktur, kein Server und kein zusätzlicher Hintergrundmodus.

Die optionalen Aktionen **+15 Sekunden** und **Pause überspringen direkt in der Live Activity** sind nicht enthalten. Die Activity bleibt dort lesend; Timeraktionen in BASE bleiben verfügbar.

### BASE Plates

Rechner-Icon an Gewichtsfeldern von Übungen mit Langhantel-/Barbell-Ausrüstung. Bestehendes Bottom Sheet mit aktuellem Satzgewicht als Ziel, konfigurierbarem Stangengewicht und Scheibenbestand nach Paaren. Lokale Einstellungen sind im Backup enthalten.

Die Berechnung verwendet einen begrenzten Bestandsalgorithmus statt einer einfachen Größte-Scheibe-zuerst-Heuristik. Anzeige der Scheiben pro Seite, grafische Hantel, Gesamtgewicht und nächstliegende erreichbare Gewichte unter und über einem nicht erreichbaren Ziel. Das Satzgewicht ändert sich ausschließlich über den ausdrücklich beschrifteten Übernehmen-Button. Scheiben- und Stangengewichte sind in 0,25-kg-Schritten konfigurierbar.

### BASE Flow

Horizontales Wischen auf der freien Satzfläche öffnet Aktionen für Abschließen, Duplizieren und Löschen. Vertikale Bewegungen brechen die Gestenerkennung ab; Eingabefelder und Buttons werden ausgenommen. Alternativ öffnet die Schaltfläche „⋯“ dieselben Aktionen. Bestehende manuelle Satzbedienung bleibt erhalten.

Kurze Animationen, bestehende native Haptik und Undo. Änderungen laufen transaktional gegen den aktuellen Datensatz. Duplikate erhalten neue Satz-IDs. Undo überschreibt keine zwischenzeitlich geänderte Kopie und stellt keinen abgeschlossenen oder gelöschten Workout-Datensatz wieder her. Ein von der Satzaktion gestarteter Timer wird beim Undo nur zurückgesetzt, wenn inzwischen kein neuer Timerzustand entstanden ist.

Undo bezieht sich auf die letzte Flow-Aktion und bleibt während der aktuellen Editor-Sitzung verfügbar. Es wird nicht über einen App-Neustart gespeichert.

### BASE Resume

Trainingsbeginn, Sätze, Gewichte, Wiederholungen und Timer waren bereits dauerhaft gespeichert. Ergänzt wurden Fokusstatus sowie aktuelle Übungs- und Satz-ID direkt im Workout-Datensatz. Dadurch gelten dieselben Werte für normale Ansicht, Fokus und Wiederaufnahme.

Beim Start mit einem aktiven Training erscheint „Continue your workout?“ mit Resume Workout und Discard Workout. Verwerfen benötigt eine zusätzliche Bestätigung und entfernt Training sowie zugehörigen Pausentimer in einer Transaktion. Wiederaufnahme erzeugt kein neues Workout und startet keine Zeitmessung neu. Abgeschlossene Workouts öffnen sich weiterhin in der normalen Trainingsansicht.

Ein JSON-Backup-Import setzt Timer weiterhin absichtlich zurück, wie schon vor dem Update. Das ist von der Wiederaufnahme nach App-Neustart zu unterscheiden: Dort bleibt der absolute Endzeitpunkt erhalten.

### BASE Instant

- Home-Screen-Quick-Actions: Push-up Tracker, Training starten, Training fortsetzen und Focus Mode.
- App Intent und App Shortcut zum Öffnen des Push-up Trackers.
- WidgetKit-Control für Sperrbildschirm und Kontrollzentrum auf unterstützten Systemen ab iOS 18.
- Native Startaktion wird zwischengespeichert und von der Webansicht übernommen, auch beim Kaltstart.
- Wiederverwendung des bestehenden BASE-Reps-Trackers als direkte Ansicht, ohne zusätzliche Navigationstabs und ohne automatisch ein Workout anzulegen.
- Kein automatischer Kamerastart. Erst der explizite Start im Tracker aktiviert die vorhandene Berechtigungs- und Kamera-Logik. Eine systemseitig erforderliche Entsperrung wird nicht umgangen.

Ein bestätigtes Ergebnis im eigenständigen Tracker wird dort angezeigt; es erzeugt keinen erfundenen Trainingseintrag. Im Focus Mode wird es weiterhin gezielt in den zugehörigen Satz übernommen.

## Geänderte Dateien in diesem Update

- `src/data.ts`: optionale Resume- und Plates-Felder; kompatibel zu bestehenden Daten und Backups.
- `src/main.tsx`: Einbindung von Plates, Flow, Resume, Instant und Workout-Live-Daten; persistenter Fokus; Timerbereinigung beim Löschen.
- `src/services/plates.ts` (neu): Bestandsberechnung und Nachbargewichte.
- `src/services/setActions.ts` (neu): transaktionale Satzaktionen und Undo.
- `src/services/restTimerActivity.ts`: zusätzliche Trainingsinformationen in der nativen Synchronisierung.
- `src/features/Plates.tsx`, `SetFlow.tsx`, `ResumeWorkout.tsx`, `Instant.tsx` (neu): Oberflächen und Integrationen.
- `src/features/RepTracker.tsx`: vorhandenen Tracker auch eigenständig nutzbar gemacht.
- `src/styles/performance130.css` (neu), `src/style.css`: gezielte Ergänzungen; vorhandene Auswahl- und Reduce-Motion-Regeln bleiben wirksam.
- `src/i18n/en.json`: neue Übersetzungen.
- `src/components/pwa/UpdateControl.tsx`, `package.json`, `package-lock.json`: Release 1.3.0 und QA-Skript.
- `src/tests/performance130.test.ts` (neu), `src/tests/restTimerActivity.test.tsx`: Berechnungs-, Undo-, Persistenz- und Live-Synchronisierungstests.
- `scripts/check-performance.cjs` (neu), `scripts/check-ui.cjs`: neue Abläufe und Anpassung der vorhandenen Tests an den Resume-Dialog.
- `ios/App/App/RestTimerPlugin.swift`: Live-Activity-Zustand für Training und Pause.
- `ios/App/Shared/RestTimerAttributes.swift`: gemeinsame Activity-Daten und Öffnungs-Intent.
- `ios/App/RestTimerActivity/RestTimerActivity.swift`: erweiterte Darstellung, WidgetBundle und Control.
- `ios/App/App/BaseBridgeViewController.swift`: Instant-Brücke und App-Shortcut-Registrierung.
- `ios/App/App/SceneDelegate.swift`, `ios/App/App/Info.plist`: Quick-Actions für Kalt- und Warmstart.
- `ios/App/App.xcodeproj/project.pbxproj`: Version 1.3.0 / Build 4.
- `README.md`, `docs/BASE-1.3-PERFORMANCE.md`: Release-Dokumentation.
- Native Web-Assets durch Capacitor-Synchronisierung aktualisiert.

## Verifizierte Tests und Builds

- **123 Tests in 26 Testdateien bestanden.** Bestehende BASE-1.2-Tests eingeschlossen.
- TypeScript-Prüfung bestanden.
- Übersetzungsprüfung bestanden: 704 Einträge, Platzhalter und JSX-Texte.
- Berechnung mit begrenzten Scheibenbeständen, nicht erreichbaren Gewichten, leeren Beständen und ungültigen Werten geprüft.
- Undo von Löschung, Duplikat und Abschluss sowie Schutz vor Überschreiben neuer Änderungen geprüft.
- Datenbank schließen/öffnen: Fokus, Satzwerte, Trainingsbeginn und ursprünglicher Timer erhalten.
- Absichtlicher Chromium-Renderer-Absturz per DevTools: neue Seite im selben isolierten Browserprofil geöffnet; ursprüngliches Workout, Fokus, gewählter Satz, Wiederholungen und unveränderter Timer-Endzeitpunkt wiederhergestellt. Dies simuliert einen Web-Prozessabsturz, keinen physischen iOS-Absturz.
- Native Synchronisierung für aktive Übung, Satzfortschritt und Trainingsabschluss mit Plugin-Mock geprüft.
- Zusätzlicher Browsertest: Plates-Übernahme, echtes horizontales Wischen, alle Flow-Aktionen mit Undo, Fokus-/Satzwiederherstellung nach Reload und direkter Tracker ohne neues Workout bestanden.
- Abgeschlossene, zuvor fokussierte Einheit erneut geöffnet: normale Trainingsansicht bestätigt.
- Vorhandene Browserprüfung bei 320, 375, 393, 430, 820 und 1180 Pixeln bestanden; Trainingsablauf, Timer, Verlauf, Diagramme und JSON-Backup-Restore ebenfalls.
- Fokuslayout per Screenshot visuell kontrolliert.
- Web-Build, Native-Build und `npm run ios:sync` erfolgreich.
- Signierter Xcode-Gerätebuild mit vorhandenem Personal Team erfolgreich, einschließlich App-Intent-Metadaten und WidgetKit-Control.
- PWA-Prüfung mit Worker-Update, Datenerhalt und Offline-Neuladen bestanden.
- `git diff --check` ohne Befund.

Testdaten wurden in isolierten Browserprofilen beziehungsweise Testdatenbanken verwendet. Benutzertrainings wurden nicht verändert.

## Personal Team und bekannte Grenzen

Das tatsächlich verwendete Profil ist ein lokales Entwicklungsprofil (`LocalProvision: true`). Seine Berechtigungen enthalten App-Identifier, Keychain-Zugriff, Debugging und Team-Identifier; keine App Groups oder APNs-Berechtigung. Der konkrete signierte Build bestätigt, dass die hier verwendete lokale ActivityKit-, WidgetKit- und App-Intent-Integration damit gebaut werden kann. Das untersuchte Profil läuft am **8. Dezember 2026** ab; für weitere Nutzung muss anschließend über Xcode neu signiert werden. Nicht deinstallieren, um lokale Daten zu behalten.

Live Activities haben systemseitige Laufzeit- und Aktualisierungsgrenzen. Ein Zeitstempel-Countdown funktioniert ohne laufenden JavaScript-Timer. Eine sekundengenaue Zustandsumschaltung oder Entfernung bei beendetem App-Prozess kann ohne serverseitige Push-Aktualisierung jedoch nicht zugesichert werden. Die App gleicht den Zustand beim nächsten Vordergrundstart ab. Apple begrenzt Live Activities typischerweise auf acht Stunden; dies ist keine unbegrenzt laufende Trainingsanzeige.

Die zusätzlichen Systemflächen sind kompiliert und signiert, aber ihre tatsächliche Registrierung, Anzeige, Entsperrung und Bedienung wurden für dieses Update noch nicht auf einem physischen iPhone bestätigt. Dynamische Erkennung von Liegestützen behält die dokumentierten experimentellen Grenzen aus BASE 1.2; Gesichtsdistanz ist keine verlässliche Körperhaltungsprüfung.

Keine kostenpflichtige API, kein Server, keine neuen App Groups oder Push-Berechtigungen, kein App-Store-/TestFlight-Release.

## Noch notwendige Tests am physischen iPhone

1. Update installieren, ohne BASE zu löschen; vorhandene Daten und Einstellungen vergleichen.
2. Training starten: Dynamic Island und Sperrbildschirm prüfen. Übung wechseln, Satz abschließen, Pause starten/pausieren/verlängern und ablaufen lassen. Zeiten und Fortschritt mit BASE vergleichen.
3. App während einer Pause in den Hintergrund bringen und beenden. Nach Neustart verbleibende Zeit anhand desselben Endzeitpunkts prüfen; keine neu gestartete Pause und keine doppelte Activity.
4. Trainingsabschluss und bestätigtes Verwerfen: Activity und Timer müssen verschwinden.
5. Fokus auf einen späteren Satz setzen, Werte ändern und Speicherung abwarten. App beenden/neustarten; Resume muss dieselbe Einheit mit Fokus, Satz und Werten öffnen.
6. Swipe auf freien Satzflächen, vertikales Scrollen und Texteingaben prüfen. Alle Aktionen und Undo testen; Haptik ein/aus sowie Reduce Motion vergleichen.
7. Plates bei unterschiedlichen Langhantelübungen, Beständen und Stangengewichten prüfen; keine Gewichtsänderung ohne Übernahme. Light/Dark, kleine Displays und Tastatur testen.
8. App-Icon lange drücken und alle vier Quick Actions im kalten sowie warmen Zustand aufrufen. In Kurzbefehle „Push-up Tracker öffnen“ auswählen. BASE-Control zum Sperrbildschirm/Kontrollzentrum hinzufügen und ausprobieren. Kamera darf vor Start nicht aktiv sein.
9. Kamera-Ablehnung, Entsperrung, Offline-Nutzung, VoiceOver und längere Trainingssession prüfen. Statische Texte dürfen nicht markierbar sein; Notizen und Eingaben müssen auswählbar bleiben.

## Installation über Xcode

Im oben genannten Repository:

```sh
npm run ios:sync
npm run ios:open
```

In Xcode **App** als Scheme und das angeschlossene, entsperrte iPhone als Ziel wählen. Bestehendes Personal Team und automatische Signierung beibehalten; App-ID `com.ravium097.base` nicht ändern. Mit **⌘R** installieren und starten. Falls nötig Entwicklermodus aktivieren und dem Entwicklerprofil unter **Einstellungen → Allgemein → VPN & Geräteverwaltung** vertrauen.

Auf einem weiteren iPhone muss Xcode ein für dieses Gerät gültiges Entwicklungsprofil erzeugen. Das ist eine Entwicklungsinstallation mit begrenzter Signaturgültigkeit, keine dauerhafte öffentliche Verteilung.

## Quellen

- [Apple: Live Activities](https://developer.apple.com/documentation/activitykit/displaying-live-data-with-live-activities): Darstellung, Aktualisierung und Laufzeitgrenzen.
- [Apple: Developer account overview](https://developer.apple.com/help/account/basics/about-your-developer-account/): Personal Team und Entwicklerprogramm.
- [Apple: AppIntent](https://developer.apple.com/documentation/AppIntents/AppIntent): Systemaktionen und Kurzbefehle.
- [Apple: Controls erstellen](https://developer.apple.com/documentation/WidgetKit/Creating-controls-to-perform-actions-across-the-system): WidgetKit-Control und Öffnen einer App-Ansicht.
- [Apple: Controls unter iOS 18](https://developer.apple.com/videos/play/wwdc2024/10157/): Sperrbildschirm, Kontrollzentrum und Action Button.

BASE 1.3 – PERFORMANCE. Less tracking. More training.
