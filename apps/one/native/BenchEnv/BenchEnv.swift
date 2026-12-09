import Foundation

@MainActor final class BenchEnv: PeachModule {
  init() {}

  func launchUrl() -> String? {
    guard let url = ProcessInfo.processInfo.environment["XPLATBENCH_URL"], !url.isEmpty else {
      return nil
    }
    return url
  }
}
