// swift-tools-version: 6.2
import PackageDescription

let package = Package(
  name: "BenchEnv",
  platforms: [.iOS(.v17)],
  targets: [
    .executableTarget(name: "BenchEnv", path: ".", swiftSettings: [.swiftLanguageMode(.v6)]),
  ]
)
