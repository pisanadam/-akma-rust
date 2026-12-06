package com.yaban.game;

import android.app.Activity;
import android.app.AlertDialog;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.BufferedReader;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Arrays;

/**
 * Açılışta GitHub'daki son sürümü sorar; yeniyse APK'yı uygulamanın kendisi indirir
 * (tarayıcı / indirme yöneticisi kullanılmaz) ve PackageInstaller ile kurar.
 */
public class Updater {
    private static final String API = "https://api.github.com/repos/pisanadam/-akma-rust/releases/latest";
    private static final String ACTION_DONE = "com.yaban.game.INSTALL_DONE";
    private static final String PAGE = "https://github.com/pisanadam/-akma-rust/releases/latest";
    private final Activity act;
    private final Handler ui = new Handler(Looper.getMainLooper());
    private File pendingApk;
    private boolean waitingPermission;
    private volatile boolean busy, cancelled;
    private BroadcastReceiver receiver;

    public Updater(Activity a) { this.act = a; }

    private long myVersion() {
        try {
            PackageInfo pi = act.getPackageManager().getPackageInfo(act.getPackageName(), 0);
            return Build.VERSION.SDK_INT >= 28 ? pi.getLongVersionCode() : pi.versionCode;
        } catch (Exception e) { return 0; }
    }

    public void check() { check(false); }

    /** manual: menüdeki "Güncellemeyi denetle" düğmesinden; sonuç ne olursa olsun bildirir. */
    public void check(final boolean manual) {
        if (busy) return;
        busy = true;
        new Thread(() -> {
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(API).openConnection();
                c.setConnectTimeout(8000);
                c.setReadTimeout(8000);
                c.setRequestProperty("Accept", "application/vnd.github+json");
                c.setRequestProperty("User-Agent", "YABAN-app");
                if (c.getResponseCode() != 200) throw new Exception("HTTP " + c.getResponseCode());
                StringBuilder sb = new StringBuilder();
                try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream(), "UTF-8"))) {
                    String line; while ((line = r.readLine()) != null) sb.append(line);
                }
                JSONObject j = new JSONObject(sb.toString());
                String tag = j.optString("tag_name", "");
                long latest = 0;
                try { latest = Long.parseLong(tag.replaceAll("[^0-9]", "")); } catch (Exception ignored) { }
                String apkUrl = null;
                long size = 0;
                JSONArray assets = j.optJSONArray("assets");
                if (assets != null) for (int i = 0; i < assets.length(); i++) {
                    JSONObject a = assets.getJSONObject(i);
                    if (a.optString("name").toLowerCase().endsWith(".apk")) {
                        apkUrl = a.optString("browser_download_url");
                        size = a.optLong("size", 0);
                        break;
                    }
                }
                final long cur = myVersion(), lv = latest, sz = size;
                final String url = apkUrl;
                if (url != null && lv > cur) ui.post(() -> ask(lv, cur, url, sz));
                else {
                    busy = false;
                    if (manual) ui.post(() -> msg("Güncelsin", "En son sürümü kullanıyorsun (derleme " + cur + ")."));
                }
            } catch (Exception e) {
                busy = false; // internet yoksa açılışta sessizce geç
                if (manual) ui.post(() -> msg("Denetlenemedi", "İnternet bağlantını kontrol et."));
            }
        }).start();
    }

    private void ask(long latest, long cur, String url, long size) {
        if (act.isFinishing()) { busy = false; return; }
        new AlertDialog.Builder(act)
            .setTitle("Güncelleme var!")
            .setMessage("YABAN'ın yeni sürümü hazır (derleme " + latest + ", sendeki " + cur + ")"
                + (size > 0 ? ", " + (size / 1048576 + 1) + " MB" : "")
                + ".\n\nŞimdi indirip kurmak ister misin? Kayıtlı dünyaların silinmez.")
            .setPositiveButton("İndir ve Kur", (d, w) -> download(url, latest))
            .setNegativeButton("Sonra", (d, w) -> busy = false)
            .setCancelable(true)
            .setOnCancelListener(d -> busy = false)
            .show();
    }

    private void download(final String url, final long ver) {
        cancelled = false;
        final AlertDialog prog = new AlertDialog.Builder(act)
            .setTitle("İndiriliyor…")
            .setMessage("%0")
            .setCancelable(false)
            .setNegativeButton("İptal", (d, w) -> { cancelled = true; busy = false; })
            .show();
        new Thread(() -> {
            File dir = new File(act.getCacheDir(), "update");
            File out = new File(dir, "YABAN-" + ver + ".apk");
            try {
                dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File f : old) f.delete();
                String u = url;
                HttpURLConnection c = null;
                for (int hop = 0; hop < 6; hop++) { // GitHub başka sunucuya yönlendirir
                    c = (HttpURLConnection) new URL(u).openConnection();
                    c.setInstanceFollowRedirects(false);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(20000);
                    c.setRequestProperty("User-Agent", "YABAN-app");
                    int code = c.getResponseCode();
                    if (code >= 300 && code < 400) {
                        String loc = c.getHeaderField("Location");
                        c.disconnect();
                        if (loc == null) throw new Exception("yönlendirme hatası");
                        u = new URL(new URL(u), loc).toString();
                        continue;
                    }
                    if (code != 200) throw new Exception("HTTP " + code);
                    break;
                }
                final long tot = c.getContentLengthLong();
                long done = 0, lastUi = 0;
                byte[] buf = new byte[64 * 1024];
                try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(out)) {
                    int n;
                    while ((n = in.read(buf)) > 0) {
                        if (cancelled) throw new InterruptedException();
                        os.write(buf, 0, n);
                        done += n;
                        long now = System.currentTimeMillis();
                        if (now - lastUi > 250) {
                            lastUi = now;
                            final long dn = done;
                            ui.post(() -> {
                                if (tot > 0) prog.setMessage("%" + (dn * 100 / tot) + "  (" + String.format("%.1f", dn / 1048576.0) + " / " + String.format("%.1f", tot / 1048576.0) + " MB)");
                                else prog.setMessage(String.format("%.1f MB", dn / 1048576.0));
                            });
                        }
                    }
                }
                if (tot > 0 && done != tot) throw new Exception("eksik indirildi");
                ui.post(() -> {
                    prog.dismiss();
                    pendingApk = out;
                    install();
                });
            } catch (InterruptedException e) {
                out.delete();
                ui.post(prog::dismiss);
            } catch (final Exception e) {
                out.delete();
                ui.post(() -> {
                    prog.dismiss();
                    busy = false;
                    failDialog("İndirme başarısız", "Hata: " + e.getMessage() + "\n\nİnternet bağlantını kontrol edip tekrar dene.");
                });
            }
        }).start();
    }

    /** İndirilen APK aynı anahtarla mı imzalı? Değilse üstüne kurulamaz. */
    @SuppressWarnings("deprecation")
    private boolean sameSigner(File apk) {
        try {
            PackageManager pm = act.getPackageManager();
            PackageInfo mine = pm.getPackageInfo(act.getPackageName(), PackageManager.GET_SIGNATURES);
            PackageInfo theirs = pm.getPackageArchiveInfo(apk.getAbsolutePath(), PackageManager.GET_SIGNATURES);
            if (mine == null || theirs == null || mine.signatures == null || theirs.signatures == null) return true; // bilinmiyor → dene
            if (theirs.signatures.length == 0) return true;
            for (Signature a : mine.signatures) for (Signature b : theirs.signatures)
                if (Arrays.equals(a.toByteArray(), b.toByteArray())) return true;
            return false;
        } catch (Exception e) { return true; }
    }

    /** İndirilen APK'yı kur. "Bilinmeyen uygulama" izni yoksa önce onu ister. */
    public void install() {
        if (pendingApk == null || !pendingApk.exists()) { pendingApk = null; busy = false; return; }
        if (!sameSigner(pendingApk)) {
            pendingApk.delete();
            pendingApk = null;
            busy = false;
            new AlertDialog.Builder(act)
                .setTitle("Bir kerelik yeniden kurulum gerekli")
                .setMessage("Telefondaki YABAN eski (geçici) bir imzayla kurulmuş, yeni sürüm kalıcı imzalı. Android bu yüzden üstüne kurmaya izin vermiyor.\n\n"
                    + "1) YABAN'ı telefondan kaldır\n2) Açılan sayfadan YABAN.apk'yı indirip kur\n\n"
                    + "Bundan sonraki güncellemeler otomatik olur. (Not: kaldırınca bu cihazdaki kayıtlar silinir.)")
                .setPositiveButton("İndirme Sayfası", (d, w) -> openInBrowser(PAGE))
                .setNegativeButton("Kapat", null)
                .show();
            return;
        }
        if (Build.VERSION.SDK_INT >= 26 && !act.getPackageManager().canRequestPackageInstalls()) {
            waitingPermission = true;
            new AlertDialog.Builder(act)
                .setTitle("Kurulum izni gerekli")
                .setMessage("Güncelleme indirildi. Kurabilmek için YABAN'a \"Bilinmeyen uygulamaları yükle\" izni vermelisin.\n\n"
                    + "Daha önce \"İzin verme\" dediysen sorun değil: açılan ekranda YABAN'ın yanındaki anahtarı AÇ ve geri dön, kurulum kendiliğinden başlar.\n\n"
                    + "Samsung'da açılmıyorsa: Ayarlar › Güvenlik ve gizlilik › Otomatik Engelleyici'yi kapat.")
                .setPositiveButton("Ayarları Aç", (d, w) -> openInstallSettings())
                .setNegativeButton("Vazgeç", (d, w) -> { waitingPermission = false; pendingApk = null; busy = false; })
                .setCancelable(false)
                .show();
            return;
        }
        waitingPermission = false;
        try {
            sessionInstall(pendingApk);
        } catch (Exception e) {
            failDialog("Kurulum başlatılamadı", "Hata: " + e.getMessage());
            pendingApk = null;
            busy = false;
        }
    }

    private void openInstallSettings() {
        try {
            act.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + act.getPackageName())));
        } catch (Exception e) {
            try { act.startActivity(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:" + act.getPackageName()))); }
            catch (Exception ignored) { }
        }
    }

    private void sessionInstall(File apk) throws Exception {
        registerReceiver();
        PackageInstaller pi = act.getPackageManager().getPackageInstaller();
        PackageInstaller.SessionParams p = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        p.setAppPackageName(act.getPackageName());
        p.setSize(apk.length());
        int sid = pi.createSession(p);
        try (PackageInstaller.Session s = pi.openSession(sid)) {
            try (InputStream in = new FileInputStream(apk); OutputStream os = s.openWrite("yaban.apk", 0, apk.length())) {
                byte[] buf = new byte[64 * 1024];
                int n;
                while ((n = in.read(buf)) > 0) os.write(buf, 0, n);
                s.fsync(os);
            }
            Intent cb = new Intent(ACTION_DONE).setPackage(act.getPackageName());
            int fl = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
            PendingIntent pend = PendingIntent.getBroadcast(act, sid, cb, fl);
            s.commit(pend.getIntentSender());
        }
    }

    private void registerReceiver() {
        if (receiver != null) return;
        receiver = new BroadcastReceiver() {
            @Override
            @SuppressWarnings("deprecation")
            public void onReceive(Context ctx, Intent it) {
                int st = it.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
                if (st == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                    Intent confirm = it.getParcelableExtra(Intent.EXTRA_INTENT);
                    if (confirm != null) {
                        confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        try { act.startActivity(confirm); } catch (Exception e) { failDialog("Kurulum başlatılamadı", e.getMessage()); }
                    }
                    return;
                }
                busy = false;
                if (st == PackageInstaller.STATUS_SUCCESS) {
                    if (pendingApk != null) pendingApk.delete();
                    pendingApk = null;
                    return;
                }
                if (st == PackageInstaller.STATUS_FAILURE_ABORTED) return; // kullanıcı vazgeçti; APK duruyor, sonra tekrar sorulur
                String m = it.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE);
                if (st == PackageInstaller.STATUS_FAILURE_CONFLICT || st == PackageInstaller.STATUS_FAILURE_INCOMPATIBLE) {
                    failDialog("Kurulamadı", "Telefondaki sürümle imza uyuşmuyor. YABAN'ı kaldırıp yeni APK'yı elle kurman gerekiyor (bir kerelik).");
                } else if (st == PackageInstaller.STATUS_FAILURE_BLOCKED) {
                    failDialog("Kurulum engellendi", "Telefon kurulumu engelledi. Samsung'da: Ayarlar › Güvenlik ve gizlilik › Otomatik Engelleyici'yi kapatıp tekrar dene.");
                } else if (st == PackageInstaller.STATUS_FAILURE_STORAGE) {
                    failDialog("Yer yok", "Telefonda yeterli boş alan yok.");
                } else {
                    failDialog("Kurulamadı", "Hata kodu " + st + (m != null ? ": " + m : ""));
                }
            }
        };
        IntentFilter f = new IntentFilter(ACTION_DONE);
        if (Build.VERSION.SDK_INT >= 33) act.registerReceiver(receiver, f, Context.RECEIVER_NOT_EXPORTED);
        else act.registerReceiver(receiver, f);
    }

    /** Ayarlardan izin verip dönünce kuruluma devam et. */
    public void onResume() {
        if (waitingPermission && pendingApk != null
            && (Build.VERSION.SDK_INT < 26 || act.getPackageManager().canRequestPackageInstalls())) {
            ui.postDelayed(this::install, 300);
        }
    }

    public void onDestroy() {
        if (receiver != null) { try { act.unregisterReceiver(receiver); } catch (Exception ignored) { } receiver = null; }
    }

    private void failDialog(String t, String m) {
        if (act.isFinishing()) return;
        new AlertDialog.Builder(act).setTitle(t).setMessage(m)
            .setPositiveButton("Tamam", null)
            .setNeutralButton("Tarayıcıdan İndir", (d, w) -> openInBrowser(PAGE))
            .show();
    }

    private void openInBrowser(String url) {
        try { act.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url))); } catch (Exception e) { /* */ }
    }

    private void msg(String t, String m) {
        if (act.isFinishing()) return;
        new AlertDialog.Builder(act).setTitle(t).setMessage(m).setPositiveButton("Tamam", null).show();
    }
}
