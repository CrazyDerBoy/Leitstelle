package de.norvex.leitstelle;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.ProgressDialog;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import android.widget.Toast;
import androidx.core.content.FileProvider;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONArray;
import org.json.JSONObject;

/** Prüft beim Start die neueste GitHub-Release dieser Ausgabe (Tag build-… für Deutschland, us-build-… für die USA) und bietet das Update an. */
final class Updater {
  private static final String API = "https://api.github.com/repos/CrazyDerBoy/Leitstelle/releases?per_page=40";
  private final Activity a;
  private boolean busy;
  private String pendingUrl; private int pendingBuild;
  Updater(Activity a) { this.a = a; }

  void check(boolean manual) {
    if (busy) return; busy = true;
    new Thread(() -> {
      try {
        JSONArray list = new JSONArray(get(API)); String url = null; int build = 0;
        for (int k = 0; k < list.length(); k++) {
          JSONObject r = list.getJSONObject(k); String tag = r.optString("tag_name");
          if (!tag.matches(java.util.regex.Pattern.quote(BuildConfig.TAG) + "\\d+") || r.optBoolean("draft")) continue;
          int n = Integer.parseInt(tag.substring(BuildConfig.TAG.length())); if (n <= build) continue;
          JSONArray as = r.getJSONArray("assets");
          for (int i = 0; i < as.length(); i++) { JSONObject x = as.getJSONObject(i); if (x.getString("name").endsWith(".apk")) { url = x.getString("browser_download_url"); build = n; } }
        }
        final String u = url; final int b = build;
        a.runOnUiThread(() -> {
          busy = false;
          if (u != null && b > BuildConfig.VERSION_CODE) offer(u, b);
          else if (manual) Toast.makeText(a, a.getString(R.string.app_name) + " ist aktuell (Build " + BuildConfig.VERSION_CODE + ")", Toast.LENGTH_SHORT).show();
        });
      } catch (Exception e) { busy = false; if (manual) a.runOnUiThread(() -> Toast.makeText(a, "Update-Prüfung fehlgeschlagen", Toast.LENGTH_SHORT).show()); }
    }).start();
  }

  private void offer(String url, int build) {
    new AlertDialog.Builder(a).setTitle("Update verfügbar")
      .setMessage("Build " + build + " ist da (installiert: Build " + BuildConfig.VERSION_CODE + "). Dein Spielstand bleibt erhalten.")
      .setPositiveButton("Jetzt aktualisieren", (d, w) -> download(url, build))
      .setNegativeButton("Später", null).show();
  }

  private void download(String url, int build) {
    if (Build.VERSION.SDK_INT >= 26 && !a.getPackageManager().canRequestPackageInstalls()) {
      pendingUrl = url; pendingBuild = build;
      Toast.makeText(a, "Bitte „Apps aus dieser Quelle zulassen“ einschalten und zurückkehren", Toast.LENGTH_LONG).show();
      a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName())));
      return;
    }
    final ProgressDialog pd = new ProgressDialog(a);
    pd.setTitle("Update wird geladen"); pd.setProgressStyle(ProgressDialog.STYLE_HORIZONTAL); pd.setCancelable(false); pd.setMax(100); pd.show();
    new Thread(() -> {
      try {
        File dir = new File(a.getCacheDir(), "updates"); dir.mkdirs();
        File f = new File(dir, "Update-" + build + ".apk");
        HttpURLConnection c = open(url); int len = c.getContentLength();
        try (InputStream in = c.getInputStream(); FileOutputStream out = new FileOutputStream(f)) {
          byte[] buf = new byte[16384]; int n; long got = 0;
          while ((n = in.read(buf)) > 0) { out.write(buf, 0, n); got += n; if (len > 0) { final int p = (int) (got * 100 / len); a.runOnUiThread(() -> pd.setProgress(p)); } }
        }
        a.runOnUiThread(() -> { pd.dismiss(); install(f); });
      } catch (Exception e) { a.runOnUiThread(() -> { pd.dismiss(); Toast.makeText(a, "Download fehlgeschlagen", Toast.LENGTH_LONG).show(); }); }
    }).start();
  }

  /** Nach Rückkehr aus den Einstellungen den Download fortsetzen. */
  void resume() { if (pendingUrl != null && (Build.VERSION.SDK_INT < 26 || a.getPackageManager().canRequestPackageInstalls())) { String u = pendingUrl; pendingUrl = null; download(u, pendingBuild); } }

  private void install(File f) {
    Uri uri = FileProvider.getUriForFile(a, a.getPackageName() + ".updates", f);
    Intent i = new Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive")
      .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
    a.startActivity(i);
  }

  private static HttpURLConnection open(String url) throws Exception {
    for (int hop = 0; hop < 6; hop++) {
      HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
      c.setInstanceFollowRedirects(false); c.setConnectTimeout(10000); c.setReadTimeout(20000);
      c.setRequestProperty("User-Agent", "Leitstelle-App"); c.setRequestProperty("Accept", "application/vnd.github+json, */*");
      int code = c.getResponseCode();
      if (code >= 300 && code < 400) { url = c.getHeaderField("Location"); c.disconnect(); continue; }
      return c;
    }
    throw new Exception("Zu viele Weiterleitungen");
  }
  private static String get(String url) throws Exception {
    HttpURLConnection c = open(url);
    try (InputStream in = c.getInputStream()) { ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n; while ((n = in.read(b)) > 0) o.write(b, 0, n); return o.toString("UTF-8"); }
  }
}
