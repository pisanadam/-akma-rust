package com.yaban.game;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import org.json.JSONObject;

import java.io.OutputStream;
import java.net.DatagramSocket;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final int REQ_PICK = 41, REQ_SAVE = 42;

    private volatile WebView web;
    private Updater updater;
    private ValueCallback<Uri[]> picker;
    private String saveText;

    // Oyun içi sunucu
    private final Object netLock = new Object();
    private volatile Relay relay;
    private DatagramSocket lanSocket;
    private WifiManager.WifiLock wifiLock;
    private WifiManager.MulticastLock castLock;
    private volatile boolean scanning;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        if (Build.VERSION.SDK_INT >= 28) {
            getWindow().getAttributes().layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
        }

        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportZoom(false);
        web.setWebChromeClient(new Chrome());
        web.setWebViewClient(new WebViewClient());
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);
        hideSystemUi();
        web.loadUrl("file:///android_asset/index.html");
        updater = new Updater(this);
        web.postDelayed(() -> updater.check(), 2500);
    }

    private void hideSystemUi() {
        getWindow().getDecorView().setSystemUiVisibility(
            View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
            | View.SYSTEM_UI_FLAG_FULLSCREEN
            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideSystemUi();
    }

    @Override
    protected void onPause() {
        if (web != null) {
            web.evaluateJavascript("window.onAppPause && window.onAppPause()", null);
            // Sunucu açıkken dünya arka planda da işlemeye devam etsin
            if (relay == null) web.onPause();
        }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) {
            web.onResume();
            web.evaluateJavascript("window.onAppResume && window.onAppResume()", null);
        }
        if (updater != null) updater.onResume();
        hideSystemUi();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (web != null) web.evaluateJavascript("window.onAppBack && window.onAppBack()", null);
    }

    @Override
    protected void onDestroy() {
        if (updater != null) updater.onDestroy();
        closeServer();
        WebView w = web;
        web = null;
        if (w != null) w.destroy();
        super.onDestroy();
    }

    // ---------- Oyun içi sunucu ----------
    /** Başarılıysa "" döner, değilse hata metni. */
    private String openServer(int port, String key) {
        synchronized (netLock) {
            closeServer();
            if (port < 1024 || port > 65535) return "Geçersiz port";
            Relay r = new Relay(port, key, () -> getAssets().open("index.html"));
            try { r.start(); } catch (Exception e) { return String.valueOf(e.getMessage()); }
            relay = r;
            try { lanSocket = Lan.answer(r::info); } catch (Exception e) { lanSocket = null; /* adresle katılım yine çalışır */ }
            try {
                WifiManager wm = (WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE);
                castLock = wm.createMulticastLock("yaban");
                castLock.setReferenceCounted(false);
                castLock.acquire();
                wifiLock = wm.createWifiLock(Build.VERSION.SDK_INT >= 29 ? WifiManager.WIFI_MODE_FULL_LOW_LATENCY : WifiManager.WIFI_MODE_FULL_HIGH_PERF, "yaban");
                wifiLock.setReferenceCounted(false);
                wifiLock.acquire();
            } catch (Exception e) { /* kilit alınamadı: yalnızca gecikme artabilir */ }
            return "";
        }
    }

    private void closeServer() {
        synchronized (netLock) {
            if (lanSocket != null) { lanSocket.close(); lanSocket = null; }
            if (relay != null) { relay.stop(); relay = null; }
            try { if (castLock != null) castLock.release(); if (wifiLock != null) wifiLock.release(); } catch (Exception e) { /* */ }
            castLock = null;
            wifiLock = null;
        }
    }

    private void scan() {
        if (scanning) return;
        scanning = true;
        Thread t = new Thread(() -> {
            WifiManager.MulticastLock l = null;
            try {
                l = ((WifiManager) getApplicationContext().getSystemService(Context.WIFI_SERVICE)).createMulticastLock("yaban-tara");
                l.acquire();
            } catch (Exception e) { /* */ }
            try {
                Lan.scan(2200, (ip, json) -> {
                    try {
                        JSONObject o = new JSONObject(json);
                        o.put("ip", ip);
                        js("window.onLan && window.onLan(" + JSONObject.quote(o.toString()) + ")");
                    } catch (Exception e) { /* bozuk yanıt */ }
                });
            } finally {
                scanning = false;
                try { if (l != null) l.release(); } catch (Exception e) { /* */ }
            }
        }, "yaban-tara");
        t.setDaemon(true);
        t.start();
    }

    private void js(String code) {
        runOnUiThread(() -> { WebView w = web; if (w != null) w.evaluateJavascript(code, null); });
    }

    // ---------- Dosya seçme / kaydetme (kayıt yedeği) ----------
    private class Chrome extends WebChromeClient {
        @Override
        public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams params) {
            if (picker != null) picker.onReceiveValue(null);
            picker = cb;
            Intent i = new Intent(Intent.ACTION_GET_CONTENT);
            i.addCategory(Intent.CATEGORY_OPENABLE);
            i.setType("*/*");
            try { startActivityForResult(i, REQ_PICK); } catch (ActivityNotFoundException e) { picker = null; return false; }
            return true;
        }
    }

    private void save(String name, String text) {
        saveText = text;
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/octet-stream");
        i.putExtra(Intent.EXTRA_TITLE, name);
        try { startActivityForResult(i, REQ_SAVE); } catch (ActivityNotFoundException e) { saveText = null; toast("Dosya kaydedilemedi: dosya uygulaması yok"); }
    }

    private void toast(String t) { Toast.makeText(this, t, Toast.LENGTH_LONG).show(); }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        Uri u = res == RESULT_OK && data != null ? data.getData() : null;
        if (req == REQ_PICK && picker != null) {
            picker.onReceiveValue(u == null ? null : new Uri[]{u});
            picker = null;
        } else if (req == REQ_SAVE) {
            String t = saveText;
            saveText = null;
            if (u == null || t == null) return;
            new Thread(() -> {
                boolean ok = false;
                try (OutputStream o = getContentResolver().openOutputStream(u)) {
                    if (o != null) { o.write(t.getBytes(StandardCharsets.UTF_8)); ok = true; }
                } catch (Exception e) { /* aşağıda bildirilir */ }
                final boolean done = ok;
                runOnUiThread(() -> toast(done ? "Yedek kaydedildi" : "Yedek kaydedilemedi"));
            }, "yaban-kaydet").start();
        }
    }

    private class Bridge {
        @JavascriptInterface
        public void exit() {
            runOnUiThread(() -> finishAffinity());
        }

        @JavascriptInterface
        public void checkUpdate() {
            runOnUiThread(() -> { if (updater != null) updater.check(true); });
        }

        @JavascriptInterface
        public String startServer(int port, String key) {
            return openServer(port, key == null ? "" : key);
        }

        @JavascriptInterface
        public void stopServer() {
            closeServer();
        }

        @JavascriptInterface
        public String localIps() {
            return String.join(",", Lan.ips());
        }

        @JavascriptInterface
        public void scanLan() {
            scan();
        }

        @JavascriptInterface
        public void saveFile(String name, String text) {
            runOnUiThread(() -> save(name, text));
        }
    }
}
