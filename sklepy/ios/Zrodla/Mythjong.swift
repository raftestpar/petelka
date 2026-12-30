import AVFoundation
import UIKit
import WebKit

@main
final class Aplikacja: UIResponder, UIApplicationDelegate {
  func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    // Gra nie przerywa muzyki gracza i słucha przełącznika wyciszenia
    try? AVAudioSession.sharedInstance().setCategory(.ambient)
    return true
  }
}

/// Okno gry. Aplikacja zbudowana na iOS 27 SDK bez sceny się nie uruchamia. Klasę wskazuje Info.plist.
final class Okno: UIResponder, UIWindowSceneDelegate {
  var window: UIWindow?

  func scene(_ scene: UIScene, willConnectTo s: UISceneSession, options o: UIScene.ConnectionOptions) {
    guard let scena = scene as? UIWindowScene else { return }
    window = UIWindow(windowScene: scena)
    window?.rootViewController = Gra()
    window?.makeKeyAndVisible()
  }
}

/// Pokazuje grę z pliku index.html na całym ekranie.
final class Gra: UIViewController, WKURLSchemeHandler, WKScriptMessageHandler, WKNavigationDelegate {
  // Stały adres trzyma zapis gry. Jego zmiana skasowałaby graczom postęp.
  private static let adres = URL(string: "mythjong://gra/")!
  private static let klucze = ["mythjong-1", "mythjong-lang"]
  private var web: WKWebView!
  private var lekko = UIImpactFeedbackGenerator(style: .light)
  private var mocno = UIImpactFeedbackGenerator(style: .medium)

  override var prefersStatusBarHidden: Bool { true }
  override var prefersHomeIndicatorAutoHidden: Bool { true }

  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(named: "noc")
    let k = WKWebViewConfiguration()
    k.setURLSchemeHandler(self, forURLScheme: "mythjong")
    k.mediaTypesRequiringUserActionForPlayback = []
    k.userContentController.add(self, name: "most")
    k.userContentController.addUserScript(WKUserScript(source: poczatek(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
    web = WKWebView(frame: view.bounds, configuration: k)
    web.autoresizingMask = [.flexibleWidth, .flexibleHeight]
    web.isOpaque = false
    web.backgroundColor = .clear
    web.scrollView.backgroundColor = .clear
    web.scrollView.contentInsetAdjustmentBehavior = .never
    web.scrollView.bounces = false
    web.allowsLinkPreview = false
    web.navigationDelegate = self
    view.addSubview(web)
    web.load(URLRequest(url: Self.adres))
  }

  /// iOS może wyczyścić pamięć strony, gdy brakuje miejsca. Dlatego zapis gry ma drugą kopię w ustawieniach aplikacji.
  private func poczatek() -> String {
    var kopia: [String: String] = [:]
    for n in Self.klucze { kopia[n] = UserDefaults.standard.string(forKey: n) }
    let json = (try? JSONSerialization.data(withJSONObject: kopia)).flatMap { String(data: $0, encoding: .utf8) } ?? "{}"
    return """
    {
      const wyslij = (co, dane) => webkit.messageHandlers.most.postMessage({ co, dane }), kopia = \(json);
      window.Most = Object.fromEntries(['kopiuj', 'udostepnij', 'otworz', 'drgaj'].map(n => [n, d => wyslij(n, d)]));
      if (!sessionStorage.start) { sessionStorage.start = 1; for (const n in kopia) if (localStorage.getItem(n) === null) localStorage.setItem(n, kopia[n]); }
      const zapisz = Storage.prototype.setItem;
      Storage.prototype.setItem = function (n, w) { zapisz.call(this, n, w); if (this === localStorage) wyslij('zapis', [n, String(w)]); };
      addEventListener('pagehide', () => { const j = localStorage.getItem('mythjong-lang'); if (j) wyslij('zapis', ['mythjong-lang', j]); });
    }
    """
  }

  // MARK: Pliki gry

  func webView(_ w: WKWebView, start z: WKURLSchemeTask) {
    let url = z.request.url!, strona = url.path.isEmpty || url.path == "/"
    let dane = strona ? Data(gra().utf8) : Data()
    z.didReceive(HTTPURLResponse(url: url, statusCode: strona ? 200 : 404, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": "text/html; charset=utf-8"])!)
    z.didReceive(dane)
    z.didFinish()
  }

  func webView(_ w: WKWebView, stop z: WKURLSchemeTask) {}

  private func gra() -> String {
    plik("index", "html").replacingOccurrences(of: "</body>", with: "<script>" + plik("most", "js") + "</script></body>")
  }

  private func plik(_ n: String, _ r: String) -> String {
    try! String(contentsOf: Bundle.main.url(forResource: n, withExtension: r)!, encoding: .utf8)
  }

  func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
    decisionHandler(a.request.url?.scheme == "mythjong" ? .allow : .cancel)
  }

  func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.load(URLRequest(url: Self.adres)) }

  #if DEBUG
  // Test w symulatorze podaje tu polecenia, bo nie umie dotykać ekranu. Wynik i obraz gry trafiają do dokumentów aplikacji.
  func webView(_ w: WKWebView, didFinish n: WKNavigation!) {
    guard let js = ProcessInfo.processInfo.environment["TEST_JS"] else { return }
    let katalog = FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
    DispatchQueue.main.asyncAfter(deadline: .now() + 5) {
      // Polecenie może też zwrócić obietnicę, wtedy test czeka na jej wynik
      w.callAsyncJavaScript("return await (0, eval)(js)", arguments: ["js": js], in: nil, in: .page) { r in
        let wynik: String
        switch r {
        case .success(let o): wynik = "\(o ?? "brak"), błąd: nie"
        case .failure(let e): wynik = "brak, błąd: \(e)"
        }
        try? wynik.write(to: katalog.appendingPathComponent("test.txt"), atomically: true, encoding: .utf8)
        DispatchQueue.main.asyncAfter(deadline: .now() + 4) {
          w.takeSnapshot(with: nil) { i, _ in try? i?.pngData()?.write(to: katalog.appendingPathComponent("test.png")) }
        }
      }
    }
  }
  #endif

  // MARK: Prośby z gry

  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard let b = m.body as? [String: Any], let co = b["co"] as? String else { return }
    let tekst = b["dane"] as? String ?? ""
    switch co {
    case "zapis":
      if let p = b["dane"] as? [String], p.count == 2, Self.klucze.contains(p[0]) { UserDefaults.standard.set(p[1], forKey: p[0]) }
    case "drgaj": ((b["dane"] as? Double ?? 0) < 25 ? lekko : mocno).impactOccurred()
    case "kopiuj": UIPasteboard.general.string = tekst
    case "otworz": if let u = URL(string: tekst), ["https", "mailto"].contains(u.scheme ?? "") { UIApplication.shared.open(u) }
    case "udostepnij":
      let a = UIActivityViewController(activityItems: [tekst], applicationActivities: nil)
      // iPad pokazuje to okno jako dymek i musi wiedzieć, skąd
      a.popoverPresentationController?.sourceView = view
      a.popoverPresentationController?.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 0, height: 0)
      a.popoverPresentationController?.permittedArrowDirections = []
      present(a, animated: true)
    default: break
    }
  }
}
