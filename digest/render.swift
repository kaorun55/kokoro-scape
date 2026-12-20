import Cocoa
import WebKit

let app = NSApplication.shared
app.setActivationPolicy(.prohibited)
final class Export: NSObject, WKNavigationDelegate {
  let web = WKWebView(frame: NSRect(x: 0, y: 0, width: 1600, height: 900))
  let dir = URL(fileURLWithPath: CommandLine.arguments[1], isDirectory: true)
  var indices = CommandLine.arguments.dropFirst(2).compactMap(Int.init)
  func start() {
    web.navigationDelegate = self
    web.loadFileURL(dir.appendingPathComponent("index.html"), allowingReadAccessTo: dir)
  }
  func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { frame() }
  func frame() {
    guard !indices.isEmpty else { exit(0) }
    let i = indices.removeFirst()
    web.evaluateJavaScript("window.frame(\(i))") { value, error in
      guard let str = value as? String, let data = Data(base64Encoded: str) else {
        print(error as Any)
        exit(1)
      }
      try! data.write(to: self.dir.appendingPathComponent(String(format: "frames/%04d.jpg", i)))
      self.frame()
    }
  }
}
let export = Export()
export.start()
app.run()
