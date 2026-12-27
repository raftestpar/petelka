package pl.mythjong.game;

import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.pm.ApplicationInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.ImageView;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;

/** Pokazuje grę z pliku assets/index.html na całym ekranie, w przeglądarce wbudowanej w Androida. */
public class MainActivity extends ComponentActivity {
  // Stały adres trzyma zapis gry. Jego zmiana skasowałaby graczom postęp.
  private static final String ADRES = "https://mythjong.invalid/";
  private WebView web;
  private View powitanie;

  @Override protected void onCreate(Bundle stan) {
    super.onCreate(stan);
    WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
    if (android.os.Build.VERSION.SDK_INT >= 28) {
      WindowManager.LayoutParams p = getWindow().getAttributes();
      p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
      getWindow().setAttributes(p);
    }
    FrameLayout rama = new FrameLayout(this);
    rama.setBackgroundColor(getColor(R.color.noc));
    // Tylko wersja testowa daje się podglądać narzędziami z komputera
    WebView.setWebContentsDebuggingEnabled((getApplicationInfo().flags & ApplicationInfo.FLAG_DEBUGGABLE) != 0);
    web = new WebView(this);
    web.setBackgroundColor(Color.TRANSPARENT);
    rama.addView(web);
    // Na wolnym telefonie gra rysuje się chwilę, więc do tego czasu widać jej ikonę
    ImageView ikona = new ImageView(this);
    ikona.setImageResource(R.mipmap.powitanie);
    int bok = Math.round(180 * getResources().getDisplayMetrics().density);
    rama.addView(ikona, new FrameLayout.LayoutParams(bok, bok, Gravity.CENTER));
    powitanie = ikona;
    setContentView(rama);
    // Paski systemu są schowane, zostaje miejsce na aparat i klawiaturę
    ViewCompat.setOnApplyWindowInsetsListener(rama, (v, in) -> {
      Insets i = in.getInsets(WindowInsetsCompat.Type.systemBars() | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
      v.setPadding(i.left, i.top, i.right, i.bottom);
      return WindowInsetsCompat.CONSUMED;
    });
    WebSettings u = web.getSettings();
    u.setJavaScriptEnabled(true);
    u.setDomStorageEnabled(true);
    u.setAllowFileAccess(false);
    u.setAllowContentAccess(false);
    u.setTextZoom(100);
    web.addJavascriptInterface(new Most(), "Most");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) { return !r.getUrl().toString().startsWith(ADRES); }
      @Override public WebResourceResponse shouldInterceptRequest(WebView w, WebResourceRequest r) {
        if (!r.getUrl().toString().startsWith(ADRES)) return null;
        boolean strona = "/".equals(r.getUrl().getPath());
        return new WebResourceResponse(strona ? "text/html" : "text/plain", "utf-8", new ByteArrayInputStream(strona ? gra() : new byte[0]));
      }
      @Override public void onPageFinished(WebView w, String adres) {
        // Gra potrzebuje Chrome 99 lub nowszego. Stary WebView zostawiłby puste tło.
        w.evaluateJavascript("!!(window.goBack && CanvasRenderingContext2D.prototype.roundRect)", o -> { if (!"true".equals(o) && !isFinishing()) zaStary(); });
      }
      @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail d) { recreate(); return true; }
    });
    web.loadUrl(ADRES);
    getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
      @Override public void handleOnBackPressed() { wstecz(); }
    });
  }

  private void zaStary() {
    new AlertDialog.Builder(this).setTitle(R.string.stary_tytul).setMessage(R.string.stary_opis)
        .setPositiveButton(R.string.zamknij, (d, k) -> finish()).setCancelable(false).show();
  }

  private byte[] gra() {
    String most = "<script>" + plik("most.js") + "</script></body>";
    return plik("index.html").replace("</body>", most).getBytes(StandardCharsets.UTF_8);
  }

  private String plik(String nazwa) {
    try (InputStream we = getAssets().open(nazwa)) {
      ByteArrayOutputStream wy = new ByteArrayOutputStream();
      byte[] b = new byte[65536];
      for (int n; (n = we.read(b)) > 0; ) wy.write(b, 0, n);
      return new String(wy.toByteArray(), StandardCharsets.UTF_8);
    } catch (IOException e) {
      throw new IllegalStateException(e);
    }
  }

  /** Wstecz cofa o jeden ekran w grze, a ze strony tytułowej chowa aplikację. */
  private void wstecz() {
    web.evaluateJavascript("goBack()", w -> { if (!"true".equals(w)) moveTaskToBack(true); });
  }

  @Override public void onWindowFocusChanged(boolean jest) {
    super.onWindowFocusChanged(jest);
    if (!jest) return;
    WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), web);
    c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    c.hide(WindowInsetsCompat.Type.systemBars());
  }

  // pauseTimers zatrzymuje też muzykę, gdy gra jest w tle
  @Override protected void onPause() { web.onPause(); web.pauseTimers(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.resumeTimers(); web.onResume(); }
  @Override protected void onDestroy() { ((FrameLayout) web.getParent()).removeView(web); web.destroy(); super.onDestroy(); }

  private class Most {
    @JavascriptInterface public void gotowe() {
      runOnUiThread(() -> powitanie.animate().alpha(0).setDuration(250).withEndAction(() -> powitanie.setVisibility(View.GONE)));
    }

    @JavascriptInterface public void kopiuj(String tekst) {
      runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Mythjong", tekst)));
    }

    @JavascriptInterface public void udostepnij(String tekst) {
      Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, tekst);
      runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
    }

    @JavascriptInterface public void otworz(String adres) {
      boolean list = adres.startsWith("mailto:");
      if (!list && !adres.startsWith("https://")) return;
      runOnUiThread(() -> {
        try { startActivity(new Intent(list ? Intent.ACTION_SENDTO : Intent.ACTION_VIEW, Uri.parse(adres))); } catch (ActivityNotFoundException e) { kopiuj(list ? adres.substring(7).split("\\?")[0] : adres); }
      });
    }
  }
}
