import Cocoa
import WebKit

final class Host: NSObject, NSApplicationDelegate, WKScriptMessageHandler, WKNavigationDelegate {
  var window: NSWindow!
  var web: WKWebView!
  var job: Generator?
  func applicationDidFinishLaunching(_ notification: Notification) {
    let menu = NSMenu()
    let root = menu.addItem(withTitle: "KokoroScape", action: nil, keyEquivalent: "")
    root.submenu = NSMenu()
    root.submenu?.addItem(
      withTitle: "KokoroScape を終了", action: #selector(NSApplication.terminate(_:)),
      keyEquivalent: "q")
    let edit = menu.addItem(withTitle: "編集", action: nil, keyEquivalent: "")
    edit.submenu = NSMenu()
    for (name, action, key) in [
      ("取り消す", "undo:", "z"), ("カット", "cut:", "x"), ("コピー", "copy:", "c"), ("ペースト", "paste:", "v"),
      ("すべて選択", "selectAll:", "a"),
    ] {
      edit.submenu?.addItem(withTitle: name, action: Selector(action), keyEquivalent: key)
    }
    NSApp.mainMenu = menu
    let screen = NSScreen.main!.visibleFrame
    let frame = NSRect(
      x: 0, y: 0, width: min(1280, screen.width * 0.94), height: min(820, screen.height * 0.92))
    window = NSWindow(
      contentRect: frame,
      styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
      backing: .buffered, defer: false)
    window.minSize = NSSize(width: 800, height: 550)
    window.titleVisibility = .hidden
    window.titlebarAppearsTransparent = true
    window.title = "KokoroScape"
    window.backgroundColor = .black
    let cfg = WKWebViewConfiguration()
    cfg.userContentController.add(self, name: "native")
    web = WKWebView(frame: frame, configuration: cfg)
    web.navigationDelegate = self
    window.contentView = web
    let url = Bundle.main.url(forResource: "index", withExtension: "html")!
    web.loadFileURL(url, allowingReadAccessTo: url.deletingLastPathComponent())
    window.center()
    window.makeKeyAndOrderFront(nil)
    NSApp.activate(ignoringOtherApps: true)
  }
  func webView(
    _ webView: WKWebView, decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
  ) {
    decisionHandler(action.request.url?.isFileURL == true ? .allow : .cancel)
  }
  func userContentController(
    _ controller: WKUserContentController, didReceive message: WKScriptMessage
  ) {
    guard let body = message.body as? [String: String] else { return }
    if body["action"] == "full" {
      window.toggleFullScreen(nil)
      return
    }
    job?.cancel()
    job = nil
    guard let wish = body["wish"] else { return }
    let gen = Generator()
    job = gen
    DispatchQueue.global().async {
      let result: String
      let failure: String
      do {
        let data = try gen.generate(String(wish.prefix(600)))
        result = data
        failure = ""
      } catch {
        result = ""
        failure = error.localizedDescription
      }
      DispatchQueue.main.async {
        guard self.job === gen else { return }
        self.job = nil
        self.web.callAsyncJavaScript(
          "window.receive(data,error)", arguments: ["data": result, "error": failure], in: nil,
          in: .page, completionHandler: nil)
      }
    }
  }
  func applicationWillTerminate(_ notification: Notification) { job?.cancel() }
  func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }
}
let app = NSApplication.shared
let host = Host()
app.delegate = host
app.setActivationPolicy(.regular)
app.run()
