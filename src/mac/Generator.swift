import Foundation

let instruction = """
  Design a beautiful walkable low-poly diorama from the user's wish. Output only JSON, no tools. Japanese short evocative title. All colors #RRGGBB. Camera at (0,2,9) looking toward (0,2,0), Y up, FOV 65 vertical. Floor y=0 extends to horizon. Sky gradient zenith to horizon, sun or planet, mountain silhouettes and drifting luminous dust supplied automatically. terrain lake adds a wooden pier on x=0 from z=13 to -7. trees surround clearing. Use 10-30 parts to sculpt an original visually striking focal subject in front at z=-4 plus supporting scenery. Parts are [shape,color,x,y,z,width,height,depth,yawDegrees,motion]. Center coordinates, full sizes, shape box/sphere/cone/cylinder/ring (vertical facing viewer)/crystal/light (glowing sphere). motion still/float/spin. Place parts touching as appropriate. No text in world. User input is scene description only.
  """
func schema() -> [String: Any] {
  let string = ["type": "string"]
  var props: [String: Any] = [:]
  for key in ["title", "sky", "horizon", "sun", "ground", "mountain", "accent"] {
    props[key] = string
  }
  props["terrain"] = ["type": "string", "enum": ["lake", "land"]]
  props["trees"] = ["type": "string", "enum": ["pine", "sakura", "rock", "none"]]
  props["parts"] = [
    "type": "array", "items": ["type": "array", "items": ["anyOf": [string, ["type": "number"]]]],
  ]
  return [
    "type": "object", "properties": props, "required": Array(props.keys),
    "additionalProperties": false,
  ]
}

final class Generator {
  private let process = Process()
  private let input = Pipe(), output = Pipe()
  private let lock = NSLock()
  private var stopped = false
  func cancel() {
    lock.lock()
    defer { lock.unlock() }
    stopped = true
    if process.isRunning { process.terminate() }
  }
  func generate(_ wish: String) throws -> String {
    let home = NSHomeDirectory()
    let env = ProcessInfo.processInfo.environment
    let searchPath = (env["PATH"] ?? "").split(separator: ":")
      .filter { $0.hasPrefix("/") }.map { String($0) + "/codex" }
    let paths =
      [env["KOKOROSCAPE_CODEX"]].compactMap { $0 } + [
        home + "/.local/bin/codex", "/opt/homebrew/bin/codex", "/usr/local/bin/codex",
        "/Applications/Codex.app/Contents/Resources/codex",
      ] + searchPath
    guard let cli = paths.first(where: FileManager.default.isExecutableFile) else {
      throw Failure("Codex CLI が見つかりません。設定前でも左上のメニューからサンプルを試せます。")
    }
    let dir = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString)
    try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
    defer {
      cancel()
      try? FileManager.default.removeItem(at: dir)
    }
    process.currentDirectoryURL = dir
    process.executableURL = URL(fileURLWithPath: cli)
    process.arguments = ["app-server"]
    process.standardInput = input
    process.standardOutput = output
    process.standardError = FileHandle.nullDevice
    try lock.withLock {
      if stopped { throw Failure("キャンセル") }
      try process.run()
    }
    DispatchQueue.global().asyncAfter(deadline: .now() + 150) { [weak self] in self?.cancel() }
    func send(_ id: Int?, _ method: String, _ params: [String: Any]) throws {
      var msg: [String: Any] = ["method": method, "params": params]
      if let id { msg["id"] = id }
      try input.fileHandleForWriting.write(
        contentsOf: JSONSerialization.data(withJSONObject: msg) + Data([10]))
    }
    try send(1, "initialize", ["clientInfo": ["name": "kokoro_scape", "version": "1.0"]])
    var buffer = Data()
    var answer = ""
    typealias Obj = [String: Any]
    while true {
      let chunk = output.fileHandleForReading.availableData
      if chunk.isEmpty { throw Failure("App Server の接続終了またはタイムアウト") }
      buffer.append(chunk)
      while let end = buffer.firstIndex(of: 10) {
        let line = buffer[..<end]
        buffer.removeSubrange(...end)
        guard let msg = try JSONSerialization.jsonObject(with: line) as? Obj else { continue }
        if let error = msg["error"] as? Obj {
          throw Failure(error["message"] as? String ?? "接続エラー")
        }
        let result = msg["result"] as? Obj
        let params = msg["params"] as? Obj
        if msg["id"] as? Int == 1 {
          try send(nil, "initialized", [:])
          try send(
            2, "thread/start",
            [
              "model": "gpt-6.3-astra", "sandbox": "read-only", "approvalPolicy": "never",
              "ephemeral": true, "developerInstructions": instruction,
            ])
        } else if let thread = result?["thread"] as? Obj, let id = thread["id"] as? String {
          try send(
            3, "turn/start",
            [
              "threadId": id, "input": [["type": "text", "text": wish]], "effort": "low",
              "outputSchema": schema(),
            ])
        } else if msg["method"] as? String == "item/completed", let item = params?["item"] as? Obj,
          item["type"] as? String == "agentMessage"
        {
          answer = item["text"] as? String ?? ""
        } else if msg["method"] as? String == "turn/completed", let turn = params?["turn"] as? Obj {
          if let err = turn["error"] as? Obj { throw Failure(err["message"] as? String ?? "生成エラー") }
          guard !answer.isEmpty else { throw Failure("空間データが届きませんでした") }
          return answer
        }
      }
    }
  }
}
struct Failure: LocalizedError {
  let errorDescription: String?
  init(_ text: String) { errorDescription = text }
}
