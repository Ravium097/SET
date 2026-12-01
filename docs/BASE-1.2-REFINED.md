# BASE 1.2.0 – REFINED

Stand: 1. Dezember 2026. Im bestehenden lokalen Repository umgesetzt:
`/Users/noah/Documents/Codex/2026-11-30/referenced-chatgpt-conversation-this-is-an/work/SET`

Vorhandene uncommittete Änderungen des 1.1-Haptik-Updates und der Live Activity wurden erhalten. Kein Commit, Push, Deployment, Löschen oder Installieren auf dem Benutzergerät. App-Version auf 1.2.0, native Buildnummer auf 3 gesetzt; die zuvor noch vorhandene interne Versionsnummer 3.1.0 ersetzt.

## Implementiert

- **Glass:** dezente aktive Tabfläche, vorhandene Icons und Geometrie, Übergänge und vorhandene Haptik. Separate Auswahl Dark, Light, Clear, Classic und System in den Darstellungseinstellungen. System folgt der Betriebssystemdarstellung. Bestehende App-Designs bleiben verfügbar. Speicherung in IndexedDB und JSON-Backup.
- **Canvas:** vorhandene Widget-Galerie, Größen, Austausch, Ausblenden und Drag-and-drop weiterverwendet. Long Press funktioniert auch auf Button-Widgets, toleriert kleine Fingerbewegungen und verhindert versehentliches Öffnen beim Loslassen. Dezentes Jiggle mit Reduce-Motion-Ausnahme, Haptik nach Layoutänderungen, Plus- und Fertig-Steuerung. Keine neuen Schein-Widgets.
- **Focus+:** direkter Fokusbutton an jedem Satz aktiver Trainings. Gezielt gewählter Satz erscheint im Focus Mode, einschließlich bereits abgeschlossener Sätze. Finish Workout ist sichtbar und nutzt die bestehende Bestätigung sowie die transaktionale Abschlussfunktion. Speicherfehler bleiben auch im Focus Mode sichtbar. Normale Ansicht und Fokus verwenden dieselben Trainingsdaten.
- **Structure:** Satzaktion als eigene, erreichbare Zeile; Fokusaktionen über volle Breite. Bestehende Komponenten, Farben, Navigation und Trainingsfunktionen beibehalten.
- **Reps:** optionaler Track-Reps-Button für Liegestütz-/Push-up-Übungen im Fokus. Native Frontkamera über ARKit, TrueDepth-Geräteprüfung, expliziter Start und Systemberechtigung. Kalibrierung, geglättete Gesichtsdistanz, Zustandsmaschine, Mindestbewegung, Zeitgrenzen und Ausrichtungskontrolle. Start, Pause, Beenden, optionaler Ton, manuelle Korrektur und bestätigte Übernahme ausschließlich in den zugehörigen Satz.
- **Datenschutz:** kein Kamerabild in der Oberfläche, keine Aufnahme, Bildspeicherung oder Übertragung. Native Session pausiert bei Beenden, Hintergrundwechsel und Unterbrechung; Schließen der Oberfläche beendet Tracking ebenfalls. Systemindikator unverändert. Ohne native Unterstützung bleibt manuelles Zählen verfügbar.
- **Textauswahl:** UI nicht markierbar; iOS-Touch-Callouts unterdrückt. Eingabefelder, Textareas, editierbare Inhalte sowie explizit mit `data-copyable` oder `.copyable` markierte Inhalte bleiben auswählbar.

Datenbankname `SET`, App-ID `com.ravium097.base`, bestehende Trainings-IDs und Speicherschlüssel bleiben erhalten. Keine destruktive Datenmigration, keine Ernährungsfunktionen und keine kostenpflichtigen Dienste hinzugefügt.

## Geänderte Dateien dieses Updates

- `src/main.tsx`: Satzauswahl, Fokusabschluss, Reps-Einbindung, Glass-Einstellung anwenden.
- `src/features/Dashboard.tsx`: Canvas-Gesten und Feedback.
- `src/features/ThemeStudio.tsx`: Glass-Auswahl.
- `src/features/RepTracker.tsx` (neu): Tracking-Oberfläche und native Verbindung.
- `src/services/repCounter.ts` (neu): Kalibrierung und Zählzustandsmaschine.
- `src/styles/refined.css` (neu), `src/style.css`: gezielte Darstellungs- und Auswahlregeln.
- `src/data.ts`: kompatibles optionales Glass-Einstellungsfeld.
- `src/i18n/en.json`: ergänzte Übersetzungen.
- `src/tests/reps.test.ts` (neu): Zählzyklen, unvollständige Bewegungen, Signalverlust, Zeitgrenzen und Kalibrierungsdistanz.
- `src/components/pwa/UpdateControl.tsx`, `package.json`, `package-lock.json`: Release 1.2.0.
- `ios/App/App/BaseBridgeViewController.swift`: lokales BaseReps-Plugin und Registrierung; bestehende Timerregistrierung erhalten.
- `ios/App/App/Info.plist`: Kamera-Berechtigungstext.
- `ios/App/App.xcodeproj/project.pbxproj`: Version/Buildnummer.
- `README.md`, `docs/BASE-1.2-REFINED.md`: Release-Dokumentation.
- Native Web-Assets durch `npm run ios:sync` neu erzeugt und kopiert.

## Testergebnisse

- **114 Tests in 25 Testdateien bestanden**, darunter vier neue Tests der Rep-Zustandsmaschine und bestehende Tests für Datenmigration, alte Backups, konkurrierende Trainingsänderungen, Abschluss, Widgets und Haptik.
- TypeScript-Prüfung bestanden.
- Übersetzungsprüfung bestanden: 670 Einträge, Platzhalter und JSX-Texte geprüft.
- Web-Build und Native-Build bestanden; Capacitor-iOS-Synchronisierung erfolgreich.
- Xcode-Gerätebuild ohne Signierung und anschließend mit vorhandener Personal-Team-Signierung erfolgreich, einschließlich vorhandener Live-Activity-Erweiterung.
- Bestehende Browserprüfungen: Layout bei 320, 375, 393, 430, 820 und 1180 Pixeln; Trainingsvorlagen, Eingaben, Satzabschluss, Timer, Neuladen, Verlauf, Diagramme und JSON-Backup-Restore bestanden.
- Zusätzliche Browserprüfung: Canvas-Long-Press ohne Navigation; alle fünf Glass-Modi nach Neuladen erhalten; gezielter zweiter Satz; manuelle Reps-Alternative; bestätigte Übernahme ohne Änderung des ersten Satzes; Abbrechen und Bestätigen des Trainingsabschlusses; genau ein abgeschlossener Trainingseintrag; CSS-Auswahlregeln für Buttons und Inputs bestanden.
- Focus-Ansicht als Screenshot visuell geprüft; umgebrochenen Track-Reps-Button korrigiert.
- PWA-Prüfung: Worker-Update, Datenerhalt, JSON-Export und Offline-Neuladen bestanden.
- `git diff --check` ohne Befund.

Die Browserprüfungen nutzen isolierte Daten. Benutzertrainings wurden nicht verändert.

## Bekannte Einschränkungen

**Reps ist experimentell.** Das Verfahren misst Gesichtsdistanz und filtert starke Drehungen sowie seitliche Abweichungen. Es beobachtet keine vollständige Körperhaltung: reine Kopfbewegungen können zählen, das Gesicht kann außerhalb des Kamerabereichs liegen, und Licht, Abstand oder Ausrichtung können Tracking verhindern. Keine behauptete oder gemessene Erkennungsgenauigkeit. Das Ergebnis muss geprüft und bestätigt werden.

Das iPhone 16 hat eine TrueDepth-Frontkamera. ARKit-Unterstützung wird dennoch zur Laufzeit geprüft; hier wird zusätzlich ausdrücklich eine TrueDepth-Kamera vorausgesetzt. Auf nicht unterstützten Geräten und im Browser gibt es eine transparente Meldung und manuelle Eingabe. Kamera-Tracking läuft nicht im Hintergrund.

Die neuen Reps-Hinweise sind überwiegend lokalisiert; einzelne dynamische Fehler-/Aktionsbeschriftungen bleiben derzeit deutsch. Die technische Übersetzungsprüfung ersetzt keine vollständige englische Sprachprüfung.

**Nicht als getestet bestätigt:** Kamera-Berechtigungsdialog auf dem Gerät, tatsächliche Kamerafreigabe/Indikator, reale Liegestützzyklen, Haptikempfinden, native WKWebView-Textauswahl, VoiceOver und längerfristiges Batterie-/Thermalverhalten. Der native Build ist kompiliert und signiert, wurde in diesem Update aber nicht auf einem physischen iPhone gestartet.

## Noch auf dem physischen iPhone prüfen

1. Bestehende Daten vor und nach dem Update vergleichen; App nicht deinstallieren.
2. Alle Glass-Modi und Light/Dark prüfen, Systemdarstellung wechseln. Haptik ein/aus und iOS „Bewegung reduzieren“ prüfen.
3. Widgets lange drücken, verschieben, skalieren, ersetzen und ausblenden; App schließen und Konfiguration erneut prüfen.
4. Einen beliebigen Satz fokussieren, bearbeiten, zur normalen Ansicht zurückkehren; Abschluss abbrechen und anschließend bestätigen. Keine doppelten Einträge.
5. Kamera zunächst ablehnen, manuell zählen, Berechtigung später in iOS erlauben. Track Reps ausdrücklich starten; den grünen Indikator bei Pause, Beenden, Schließen, Sperren und Hintergrundwechsel kontrollieren.
6. Kalibrierung oben, vollständige und unvollständige Liegestütze, Kopfbewegungen, Drehungen, Gesicht verloren, unterschiedliche Beleuchtung und Unterbrechungen testen. Automatische Zahl mit manueller Referenz vergleichen und korrigieren.
7. In WKWebView statische Inhalte lange drücken; keine Textauswahl/Callouts. In Trainingsnotizen und Eingaben Auswahl, Kopieren und Einfügen prüfen. Canvas-Long-Press muss weiterhin funktionieren.
8. Flugmodus, Neustart, längere Trainingssession, VoiceOver und Performance/Batterie prüfen.

## Installation über Xcode

Im oben genannten Repository:

```sh
npm run ios:sync
npm run ios:open
```

In Xcode das Target **App** wählen, unter **Signing & Capabilities** das bestehende Personal Team und automatische Signierung beibehalten. Bundle-ID `com.ravium097.base` unverändert lassen. Entsperrtes iPhone verbinden, gegebenenfalls Entwicklermodus aktivieren, als Ziel wählen und mit **⌘R** starten. Dadurch die vorhandene App aktualisieren; nicht deinstallieren, da sonst lokale Daten verloren gehen.

Die Kamerafunktion benötigt kein kostenpflichtiges API-Abo und keine zusätzliche kostenpflichtige Apple-Capability. Personal-Team-Signierungen sind zeitlich begrenzt; bei Ablauf erneut über Xcode signieren und installieren. Kein App-Store-/TestFlight-Release Teil dieses Updates.

## Technische Quellen

- [Apple: iPhone 16 – technische Daten](https://support.apple.com/en-us/121029): TrueDepth-Frontkamera.
- [Apple: ARFaceTrackingConfiguration](https://developer.apple.com/documentation/arkit/arfacetrackingconfiguration): Unterstützung prüfen, Face-Tracking-Konfiguration.
- [Apple: Tracking and visualizing faces](https://developer.apple.com/documentation/ARKit/tracking-and-visualizing-faces): Face-Tracking mit ARKit.

BASE 1.2 – REFINED. Built around you.
