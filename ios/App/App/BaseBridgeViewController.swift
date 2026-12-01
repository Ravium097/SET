import Capacitor

class BaseBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(RestTimerPlugin())
        bridge?.registerPluginInstance(BaseRepsPlugin())
        bridge?.registerPluginInstance(BaseInstantPlugin())
    }
}

import ARKit
import AVFoundation

/// No renderer, recording, networking, or frame export. Only scalar distance reaches JS.
@objc(BaseRepsPlugin)
public class BaseRepsPlugin: CAPPlugin, CAPBridgedPlugin, ARSessionDelegate {
    public let identifier = "BaseRepsPlugin"
    public let jsName = "BaseReps"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "start", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "stop", returnType: CAPPluginReturnPromise)
    ]
    private let session = ARSession()
    private var running = false
    private var generation = 0
    private var lastSample: TimeInterval = 0
    public override func load() {
        session.delegate = self
        session.delegateQueue = .main
        NotificationCenter.default.addObserver(self, selector: #selector(background), name: UIApplication.willResignActiveNotification, object: nil)
    }
    deinit { NotificationCenter.default.removeObserver(self); session.pause() }
    @objc private func background() {
        generation += 1
        running = false
        session.pause()
        notifyListeners("sample", data: ["stopped": true, "valid": false, "distance": 0])
    }
    @objc public func start(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard ARFaceTrackingConfiguration.isSupported,
                  AVCaptureDevice.default(.builtInTrueDepthCamera, for: .video, position: .front) != nil else {
                call.reject("TrueDepth-Tracking ist hier nicht verfügbar. Bitte manuell zählen."); return
            }
            self.generation += 1
            let token = self.generation
            let begin: (Bool) -> Void = { allowed in
                DispatchQueue.main.async {
                    guard token == self.generation, UIApplication.shared.applicationState == .active else {call.reject("Tracking abgebrochen.");return}
                    guard allowed else {call.reject("Kamerazugriff fehlt. Erlaube BASE den Zugriff in den iOS-Einstellungen oder zähle manuell.");return}
                    let config = ARFaceTrackingConfiguration()
                    config.isLightEstimationEnabled = false
                    self.lastSample = 0
                    self.running = true
                    self.session.run(config, options: [.resetTracking, .removeExistingAnchors])
                    call.resolve()
                }
            }
            switch AVCaptureDevice.authorizationStatus(for: .video) {
            case .authorized: begin(true)
            case .notDetermined: AVCaptureDevice.requestAccess(for: .video, completionHandler: begin)
            default: begin(false)
            }
        }
    }
    @objc public func stop(_ call: CAPPluginCall) {
        DispatchQueue.main.async {self.generation += 1;self.running=false;self.session.pause();call.resolve()}
    }
    public func session(_ session: ARSession, didUpdate frame: ARFrame) {
        guard running, frame.timestamp-lastSample >= 0.06 else {return}
        lastSample = frame.timestamp
        guard let face = frame.anchors.compactMap({$0 as? ARFaceAnchor}).first, face.isTracked else {
            notifyListeners("sample", data:["distance":0,"valid":false]);return
        }
        let relative = simd_inverse(frame.camera.transform) * face.transform
        let p = relative.columns.3
        // Reject pronounced turns and lateral displacement. This cannot verify body form.
        let aligned = abs(relative.columns.2.z) > 0.85 && abs(p.x) < 0.18 && abs(p.y) < 0.22
        notifyListeners("sample", data:["distance":Double(abs(p.z)),"valid":aligned])
    }
    public func sessionWasInterrupted(_ session: ARSession) { background() }
    public func session(_ session: ARSession, didFailWithError error: Error) { background() }
}


import AppIntents

@objc(BaseInstantPlugin)
public class BaseInstantPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "BaseInstantPlugin"
    public let jsName = "BaseInstant"
    public let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "consume", returnType: CAPPluginReturnPromise)]
    public override func load() {
        NotificationCenter.default.addObserver(self, selector: #selector(changed), name: Notification.Name("BaseInstantAction"), object: nil)
    }
    deinit { NotificationCenter.default.removeObserver(self) }
    @objc private func changed() {notifyListeners("action", data: [:])}
    @objc func consume(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let action = UserDefaults.standard.string(forKey: "base.instant.action")
            UserDefaults.standard.removeObject(forKey: "base.instant.action")
            call.resolve(["action": action ?? ""])
        }
    }
}
@available(iOS 16.0, *)
struct BaseShortcuts: AppShortcutsProvider {
    static var appShortcuts: [AppShortcut] {
        AppShortcut(intent: OpenPushupTracker(), phrases: ["Open push-up tracker in \(.applicationName)"], shortTitle: "Push-up Tracker", systemImageName: "figure.strengthtraining.functional")
    }
}
