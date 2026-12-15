import Cocoa
import WebKit
let app = NSApplication.shared
app.setActivationPolicy(.regular)
let menu = NSMenu()
let item = menu.addItem(withTitle:"Clover River Highlands 8",action:nil,keyEquivalent:"")
let sub = NSMenu()
item.submenu = sub
sub.addItem(withTitle:"Quit Clover River Highlands 8",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
app.mainMenu = menu
let window = NSWindow(contentRect:NSRect(x:0,y:0,width:1120,height:700), styleMask:[.titled,.closable,.resizable,.miniaturizable],backing:.buffered,defer:false)
window.title = "Clover River Highlands 8"
window.minSize = NSSize(width:740,height:480)
window.center()
let cfg = WKWebViewConfiguration()
cfg.mediaTypesRequiringUserActionForPlayback = []
class Navigation: NSObject, WKUIDelegate {
 func webView(_ webView: WKWebView, createWebViewWith config: WKWebViewConfiguration, for action: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
  if action.navigationType == .linkActivated, let url = action.request.url, url.scheme == "https", let host=url.host, ["github.com","sketchfab.com","commons.wikimedia.org","creativecommons.org","polyhaven.com","incompetech.com"].contains(host) { NSWorkspace.shared.open(url) }
  return nil
 }
}

// Serve only the packaged music tracks. The landscape can start without parsing the entire playlist.
final class MusicBank: NSObject, WKScriptMessageHandlerWithReply {
 func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage, replyHandler: @escaping (Any?, String?) -> Void) {
  guard message.frameInfo.isMainFrame, let track = message.body as? Int, (0..<27).contains(track),
    let file = Bundle.main.url(forResource:"slot" + String(track),withExtension:"mp3") else {
   replyHandler(nil,"Unknown track")
   return
  }
  DispatchQueue.global(qos:.userInitiated).async {
   let raw = try? Data(contentsOf:file).base64EncodedString()
   DispatchQueue.main.async { replyHandler(raw,raw == nil ? "Unable to load track" : nil) }
  }
 }
}
cfg.userContentController.addScriptMessageHandler(MusicBank(),contentWorld:.page,name:"cloverTrack")
let navigation = Navigation()
// Forward driving keys once and bypass the system's unhandled-key alert.
final class FieldView: WKWebView {
 private func steering(_ event:NSEvent,_ held:Bool)->Bool {
  guard event.modifierFlags.intersection([.command,.control,.option]).isEmpty,
   let key=event.charactersIgnoringModifiers?.lowercased(),["w","a","s","d"].contains(key) else{return false}
  if !event.isARepeat {
   let type=held ? "keydown" : "keyup"
   evaluateJavaScript("window.dispatchEvent(new KeyboardEvent('"+type+"',{key:'"+key+"',bubbles:true,cancelable:true}))",completionHandler:nil)
  }
  return true
 }
 override func keyDown(with e:NSEvent){if !steering(e,true){super.keyDown(with:e)}}
 override func keyUp(with e:NSEvent){if !steering(e,false){super.keyUp(with:e)}}
}
let web = FieldView(frame:window.contentView!.bounds,configuration:cfg)
web.uiDelegate=navigation
window.contentView = web
let page = Bundle.main.url(forResource:"mow",withExtension:"html")!
web.loadFileURL(page,allowingReadAccessTo:page)
window.makeKeyAndOrderFront(nil)
window.makeFirstResponder(web)
app.activate(ignoringOtherApps:true)
class Delegate:NSObject, NSApplicationDelegate {
 func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication)->Bool {true}
}
let delegate = Delegate()
app.delegate = delegate
app.run()
