package de.norvex.leitstelle;

import android.app.Activity;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;

/** Leitstelle: lädt das mitgelieferte Spiel; neue Versionen kommen über den eingebauten Updater. */
public class MainActivity extends Activity {
  private static final String ONLINE = "https://crazyderboy.github.io/leitstelle/";
  private static final String OFFLINE = "https://appassets.androidplatform.net/assets/index.html";
  private WebView web;
  private boolean fellBack = false;
  private Updater updater;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    updater = new Updater(this);
    web = new WebView(this);
    web.setBackgroundColor(0xFF0A0A0C);
    setContentView(web);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setDatabaseEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setCacheMode(WebSettings.LOAD_DEFAULT);
    final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
        .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
    web.setWebViewClient(new WebViewClient() {
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) { return loader.shouldInterceptRequest(r.getUrl()); }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, android.webkit.WebResourceError e) {
        if (r.isForMainFrame() && !fellBack) { fellBack = true; v.loadUrl(OFFLINE); }
      }
      @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse resp) {
        if (r.isForMainFrame() && !fellBack && resp.getStatusCode() >= 400) { fellBack = true; v.loadUrl(OFFLINE); }
      }
    });
    web.addJavascriptInterface(new Object() {
      @android.webkit.JavascriptInterface public void checkUpdate() { runOnUiThread(() -> updater.check(true)); }
      @android.webkit.JavascriptInterface public int build() { return BuildConfig.VERSION_CODE; }
    }, "LeitstelleApp");
    if (b != null) web.restoreState(b); else web.loadUrl(OFFLINE);
    getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_LAYOUT_STABLE);
    if (online()) updater.check(false);
  }
  private boolean online() {
    ConnectivityManager cm = (ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
    NetworkInfo n = cm == null ? null : cm.getActiveNetworkInfo();
    return n != null && n.isConnected();
  }
  @Override protected void onSaveInstanceState(Bundle o) { super.onSaveInstanceState(o); web.saveState(o); }
  @Override protected void onPause() { super.onPause(); web.evaluateJavascript("window.G&&G.save&&G.save()", null); web.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); if (updater != null) updater.resume(); }
  @Override public void onBackPressed() {
    web.evaluateJavascript("(function(){var s=document.getElementById('sheet');if(document.getElementById('dlg').classList.contains('on')){document.getElementById('dlg').click();return 1}if(s&&!s.classList.contains('closed')){document.getElementById('sClose').click();return 1}return 0})()",
      v -> { if ("0".equals(v)) MainActivity.super.onBackPressed(); });
  }
}
