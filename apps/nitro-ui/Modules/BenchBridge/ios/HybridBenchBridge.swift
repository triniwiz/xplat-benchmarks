internal import Foundation
internal import NitroModules
internal import UIKit

public final class HybridBenchBridge: HybridBenchBridgeSpec {
  private static var initialUrl: String?
  private static var listener: (any Callback<(String), Void>)?

  public static func onUrl(_ url: String?) {
    guard let url, !url.isEmpty else { return }
    initialUrl = url
    try? listener?.callSync(url)
  }

  public static func getInitialUrl() throws -> String? {
    return initialUrl
  }

  public static func setUrlListener(callback: any Callback<(String), Void>) throws {
    listener = callback
  }

  public static func getDeviceInfo() throws -> DeviceInfo {
    let model: String
    if let sim = ProcessInfo.processInfo.environment["SIMULATOR_MODEL_IDENTIFIER"] {
      model = "\(sim) (simulator)"
    } else {
      var u = utsname()
      uname(&u)
      model = withUnsafeBytes(of: &u.machine) {
        String(decoding: $0.prefix { $0 != 0 }, as: UTF8.self)
      }
    }
    return DeviceInfo(
      osVersion: UIDevice.current.systemVersion,
      deviceModel: model,
      screenWidth: Double(UIScreen.main.bounds.width)
    )
  }

  public static func gc() throws {}
}
