// Renders an HTML or SVG file to a PNG of exact pixel size with WebKit.
// Usage: swift render.swift <input> <output.png> <width> <height>
import AppKit
import WebKit

let args = CommandLine.arguments
let input = URL(fileURLWithPath: args[1])
let output = URL(fileURLWithPath: args[2])
let width = CGFloat(Double(args[3])!)
let height = CGFloat(Double(args[4])!)

final class Renderer: NSObject, WKNavigationDelegate {
    let web: WKWebView
    init(size: CGSize) {
        web = WKWebView(frame: CGRect(origin: .zero, size: size))
        super.init()
        web.navigationDelegate = self
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) {
            let cfg = WKSnapshotConfiguration()
            cfg.rect = CGRect(x: 0, y: 0, width: width, height: height)
            cfg.snapshotWidth = NSNumber(value: Double(width))
            webView.takeSnapshot(with: cfg) { image, error in
                guard let image = image else { print("snapshot failed: \(String(describing: error))"); exit(1) }
                let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(width), pixelsHigh: Int(height),
                                           bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false,
                                           colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
                rep.size = NSSize(width: width, height: height)
                NSGraphicsContext.saveGraphicsState()
                NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
                image.draw(in: NSRect(x: 0, y: 0, width: width, height: height))
                NSGraphicsContext.restoreGraphicsState()
                try! rep.representation(using: .png, properties: [:])!.write(to: output)
                print("wrote \(output.path) \(Int(width))x\(Int(height))")
                exit(0)
            }
        }
    }
}

let app = NSApplication.shared
let r = Renderer(size: CGSize(width: width, height: height))
r.web.loadFileURL(input, allowingReadAccessTo: input.deletingLastPathComponent())
DispatchQueue.main.asyncAfter(deadline: .now() + 20) { print("timeout"); exit(1) }
app.run()
