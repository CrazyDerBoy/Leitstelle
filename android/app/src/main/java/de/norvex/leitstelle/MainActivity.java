package de.norvex.leitstelle;

import android.app.Activity;
import android.net.ConnectivityManager;
import android.net.NetworkInfo;
import android.net.http.HttpResponseCache;
import android.os.Bundle;
import android.view.View;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.HashMap;
import java.util.Map;

/** Leitstelle: lädt das mitgelieferte Spiel; neue Versionen kommen über den eingebauten Updater. */
public class MainActivity extends Activity {
  private static final String OFFLINE = "https://appassets.androidplatform.net/assets/index.html";
  private WebView web;
  private boolean fellBack = false;
  private Updater updater;

  @Override protected void onCreate(Bundle b) {
    super.onCreate(b);
    updater = new Updater(this);
    try { HttpResponseCache.install(new File(getCacheDir(), "geo"), 200L * 1024 * 1024); } catch (Exception ignored) { }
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
      @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
        WebResourceResponse geo = geoTile(r);
        return geo != null ? geo : loader.shouldInterceptRequest(r.getUrl());
      }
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
  /** Amtliche Gebäudedaten (BKG bzw. USA Structures): über die App laden und auf dem Gerät zwischenspeichern. */
  private WebResourceResponse geoTile(WebResourceRequest r) {
    String host = r.getUrl().getHost();
    if (host == null || !(host.equals("sgx.geodatenzentrum.de") || host.equals("sg.geodatenzentrum.de") || host.equals("services2.arcgis.com")) || !"GET".equals(r.getMethod())) return null;
    try {
      HttpURLConnection c = (HttpURLConnection) new URL(r.getUrl().toString()).openConnection();
      c.setConnectTimeout(10000);
      c.setReadTimeout(20000);
      c.addRequestProperty("Cache-Control", "max-stale=" + (60 * 60 * 24 * 60));
      int code = c.getResponseCode();
      if (code >= 300 && code < 400) { c.disconnect(); return null; }
      InputStream in = code >= 400 ? c.getErrorStream() : c.getInputStream();
      if (in == null) in = new ByteArrayInputStream(new byte[0]);
      Map<String, String> h = new HashMap<>();
      h.put("Access-Control-Allow-Origin", "*");
      String msg = c.getResponseMessage();
      String mime = r.getUrl().getPath() != null && (r.getUrl().getPath().endsWith(".json") || r.getUrl().getPath().endsWith("/query")) ? "application/json" : "application/octet-stream";
      return new WebResourceResponse(mime, null, code, msg == null || msg.isEmpty() ? "OK" : msg, h, in);
    } catch (Exception e) {
      return null;
    }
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
