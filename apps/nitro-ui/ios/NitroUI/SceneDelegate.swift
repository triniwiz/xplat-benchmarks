import BenchBridge
import NitroUIRuntime
import UIKit

final class SceneDelegate: NitroUISceneDelegate {
  override func scene(
    _ scene: UIScene,
    willConnectTo session: UISceneSession,
    options connectionOptions: UIScene.ConnectionOptions
  ) {
    let url = ProcessInfo.processInfo.environment["XPLATBENCH_URL"] ?? connectionOptions.urlContexts.first?.url.absoluteString
    HybridBenchBridge.onUrl(url)
    super.scene(scene, willConnectTo: session, options: connectionOptions)
  }

  override func scene(_ scene: UIScene, openURLContexts URLContexts: Set<UIOpenURLContext>) {
    if let url = URLContexts.first?.url.absoluteString {
      HybridBenchBridge.onUrl(url)
    }
  }
}
