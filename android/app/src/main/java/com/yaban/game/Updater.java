package com.yaban.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.DownloadManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** Açılışta GitHub'daki son sürümü sorar; yeniyse APK'yı indirip kurulumu başlatır. */
public class Updater {
    private static final String API = "https://api.github.com/repos/pisanadam/-akma-rust/releases/latest";
    private final Activity act;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private Uri pendingApk;
    private boolean busy;

    public Updater(Activity a) { this.act = a; }

    private long myVersion() {
        try {
            PackageInfo pi = act.getPackageManager().getPackageInfo(act.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) { return 0; }
    }

    public void check() {
        if (busy) return;
        busy = true;
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(API).openConnection();
                c.setConnectTimeout(7000);
                c.setReadTimeout(7000);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setRequestProperty("User-Agent", "YABAN-app");
                if (c.getResponseCode() != 200) { busy = false; return; }
                StringBuilder sb = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line; while ((line = r.readLine()) != null) sb.append(line);
                }
                JSONObject j = new JSONObject(sb.toString());
                String tag = j.optString("tag_name", "");
                long latest = 0;
                try { latest = Long.parseLong(tag.replaceAll("[^0-9]", "")); } catch (Exception ignored) { }
                String apkUrl = null;
                JSONArray assets = j.optJSONArray("assets");
                if (assets != null) for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    if (a.optString("name").toLowerCase().endsWith(".apk")) { apkUrl = a.optString("browser_download_url"); break; }
                }
                final long cur = myVersion();
                final long lv = latest;
                final String url = apkUrl;
                if (url != null && lv > cur) ui.post(() -> ask(lv, cur, url));
                else busy = false;
            } catch (Exception e) {
                busy = false; // internet yoksa sessizce geç
            }
        }).start();
    }

    private void ask(long latest, long cur, String url) {
        if (act.isFinishing()) { busy = false; return; }
        new AlertDialog.Builder(act)
            .setTitle("Güncelleme var!")
            .setMessage("YABAN'ın yeni sürümü hazır (derleme " + latest + ", sendeki " + cur + ").\n\nŞimdi indirip kurmak ister misin? Kayıtlı dünyaların silinmez.")
            .setPositiveButton("İndir ve Kur", (d, w) -> download(url, latest))
            .setNegativeButton("Sonra", (d, w) -> busy = false)
            .setCancelable(true)
            .setOnCancelListener(d -> busy = false)
            .show();
    }

    private void download(String url, long ver) {
        try {
            DownloadManager dm = (DownloadManager) act.getSystemService(Context.DOWNLOAD_SERVICE);
            DownloadManager.Request rq = new DownloadManager.Request(Uri.parse(url));
            rq.setTitle("YABAN güncellemesi");
            rq.setDescription("Derleme " + ver);
            rq.setMimeType("application/vnd.android.package-archive");
            rq.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
            rq.setDestinationInExternalFilesDir(act, Environment.DIRECTORY_DOWNLOADS, "YABAN-" + ver + ".apk");
            final long id = dm.enqueue(rq);
            final AlertDialog prog = new AlertDialog.Builder(act)
                .setTitle("İndiriliyor…")
                .setMessage("%0")
                .setCancelable(false)
                .setNegativeButton("İptal", (d, w) -> { dm.remove(id); busy = false; })
                .show();
            poll(dm, id, prog);
        } catch (Exception e) {
            busy = false;
            openInBrowser(url);
        }
    }

    private void poll(DownloadManager dm, long id, AlertDialog prog) {
        ui.postDelayed(() -> {
            if (!prog.isShowing()) return; // iptal edildi
            try (Cursor c = dm.query(new DownloadManager.Query().setFilterById(id))) {
                if (c == null || !c.moveToFirst()) { prog.dismiss(); busy = false; return; }
                int st = c.getInt(c.getColumnIndexOrThrow(DownloadManager.COLUMN_STATUS));
                long done = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_BYTES_DOWNLOADED_SO_FAR));
                long tot = c.getLong(c.getColumnIndexOrThrow(DownloadManager.COLUMN_TOTAL_SIZE_BYTES));
                if (st == DownloadManager.STATUS_SUCCESSFUL) {
                    prog.dismiss();
                    pendingApk = dm.getUriForDownloadedFile(id);
                    install();
                    return;
                }
                if (st == DownloadManager.STATUS_FAILED) {
                    prog.dismiss(); busy = false;
                    msg("İndirme başarısız", "İnternet bağlantını kontrol edip uygulamayı yeniden aç.");
                    return;
                }
                if (tot > 0) prog.setMessage("%" + (done * 100 / tot) + "  (" + (done / 1048576) + " / " + (tot / 1048576) + " MB)");
            } catch (Exception e) { prog.dismiss(); busy = false; return; }
            poll(dm, id, prog);
        }, 500);
    }

    /** İndirilen APK'yı kurulum ekranına gönder. Gerekirse "bilinmeyen kaynak" izni ister. */
    public void install() {
        if (pendingApk == null) return;
        if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
            new AlertDialog.Builder(act)
                .setTitle("Kurulum izni gerekli")
                .setMessage("Güncellemeyi kurmak için YABAN'a \"bilinmeyen uygulamaları yükleme\" izni ver. Açılan ekranda izni aç ve geri dön.")
                .setPositiveButton("Ayarları Aç", (d, w) -> {
                    try {
                        act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())));
                    } catch (Exception e) { /* */ }
                })
                .setNegativeButton("Vazgeç", (d, w) -> { pendingApk = null; busy = false; })
                .show();
            return; // onResume'da tekrar denenir
        }
        try {
            Intent i = new Intent(Intent.ACTION_VIEW);
            i.setDataAndType(pendingApk, "application/vnd.android.package-archive");
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            act.startActivity(i);
        } catch (Exception e) {
            msg("Kurulum başlatılamadı", "APK İndirilenler bildiriminden elle kurulabilir.");
        }
        pendingApk = null;
        busy = false;
    }

    /** Ayarlardan izin verip dönünce kuruluma devam et. */
    public void onResume() {
        if (pendingApk != null && (Build.VERSION.SDK_INT < 26 || act.getPackageManager().canRequestPackageInstalls())) install();
    }

    private void openInBrowser(String url) {
        try { act.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { /* */ }
    }

    private void msg(String t, String m) {
        if (act.isFinishing()) return;
        new AlertDialog.Builder(act).setTitle(t).setMessage(m).setPositiveButton("Tamam", null).show();
    }
}
