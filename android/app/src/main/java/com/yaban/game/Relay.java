package com.yaban.game;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Oyun içi sunucu: telefonda bir port açar, oyuncuların bağlantılarını dünyayı çalıştıran sayfaya aktarır.
 * Kurallar server/sunucu.mjs ile aynıdır. Android'e bağlı değildir (bilgisayarda da denenebilir).
 */
public class Relay {
    /** Tarayıcıdan bağlananlara verilecek oyun sayfası (yoksa null). */
    public interface Page { InputStream open() throws IOException; }

    static final int MAX_MSG = 8 * 1024 * 1024, MAX_CLIENTS = 32, MAX_CONNS = 96;
    static final long MAX_QUEUE = 24L * 1024 * 1024;

    private final int port;
    private final String key;
    private final Page page;
    private final Map<Integer, Conn> clients = new ConcurrentHashMap<>();
    private final AtomicInteger conns = new AtomicInteger(), ids = new AtomicInteger(1);
    private volatile ServerSocket server;
    private volatile Conn host;
    private volatile String info;
    private volatile boolean stopped;

    public Relay(int port, String key, Page page) { this.port = port; this.key = key; this.page = page; }

    public String info() { return host == null ? null : info; }
    public int port() { ServerSocket s = server; return s == null ? port : s.getLocalPort(); }

    public void start() throws IOException {
        ServerSocket s = new ServerSocket();
        s.setReuseAddress(true);
        try { s.bind(new InetSocketAddress(port), 50); } catch (IOException e) { s.close(); throw e; }
        server = s;
        daemon("yaban-kabul", () -> {
            while (!stopped) {
                Socket c;
                try { c = s.accept(); } catch (IOException e) { if (stopped || s.isClosed()) return; continue; }
                if (conns.incrementAndGet() > MAX_CONNS) { conns.decrementAndGet(); quiet(c); continue; }
                daemon("yaban-baglanti", () -> { try { serve(c); } catch (Exception e) { /* bağlantı koptu */ } finally { conns.decrementAndGet(); quiet(c); } });
            }
        });
        daemon("yaban-nabiz", () -> {
            while (!stopped) {
                try { Thread.sleep(15000); } catch (InterruptedException e) { return; }
                long now = System.currentTimeMillis();
                Conn h = host;
                if (h != null) beat(h, now);
                for (Conn c : clients.values()) beat(c, now);
            }
        });
    }

    private static void beat(Conn c, long now) { if (now - c.alive > 60000) c.end(); else c.raw(frame(9, new byte[0], 0, 0)); }

    public void stop() {
        stopped = true;
        ServerSocket s = server;
        if (s != null) try { s.close(); } catch (IOException e) { /* */ }
        for (Conn c : clients.values()) c.close(4001, "sunucu kapandı");
        Conn h = host;
        if (h != null) h.end();
    }

    private static Thread daemon(String name, Runnable r) { Thread t = new Thread(r, name); t.setDaemon(true); t.start(); return t; }
    private static void quiet(Socket s) { try { s.close(); } catch (IOException e) { /* */ } }
    private static byte[] utf(String s) { return s.getBytes(StandardCharsets.UTF_8); }

    // ---------- HTTP ----------
    private static String line(InputStream in, int[] budget) throws IOException {
        StringBuilder b = new StringBuilder();
        for (;;) {
            int c = in.read();
            if (c < 0) throw new EOFException();
            if (--budget[0] < 0) throw new IOException("başlık çok uzun");
            if (c == '\n') return b.toString();
            if (c != '\r') b.append((char) c);
        }
    }

    private static void reply(OutputStream out, String status, String type, byte[] body, boolean head) throws IOException {
        out.write(utf("HTTP/1.1 " + status + "\r\nAccess-Control-Allow-Origin: *\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n"
            + (type == null ? "" : "Content-Type: " + type + "; charset=utf-8\r\n") + "Content-Length: " + body.length + "\r\n\r\n"));
        if (!head) out.write(body);
        out.flush();
    }

    private void serve(Socket s) throws Exception {
        s.setTcpNoDelay(true);
        s.setSoTimeout(10000);
        InputStream in = new BufferedInputStream(s.getInputStream(), 16384);
        OutputStream out = s.getOutputStream();
        int[] budget = {16384};
        String[] rq = line(in, budget).split(" ");
        Map<String, String> h = new HashMap<>();
        for (String l; !(l = line(in, budget)).isEmpty(); ) {
            int i = l.indexOf(':');
            if (i > 0) h.put(l.substring(0, i).trim().toLowerCase(Locale.ROOT), l.substring(i + 1).trim());
        }
        if (rq.length < 2) { reply(out, "400 Bad Request", null, new byte[0], false); return; }
        int q = rq[1].indexOf('?');
        String path = q < 0 ? rq[1] : rq[1].substring(0, q), query = q < 0 ? "" : rq[1].substring(q + 1);
        boolean head = rq[0].equals("HEAD");
        if (!rq[0].equals("GET") && !head) { reply(out, "405 Method Not Allowed", null, new byte[0], false); return; }
        if ("websocket".equalsIgnoreCase(h.get("upgrade"))) { upgrade(s, in, out, path, query, h.get("sec-websocket-key")); return; }
        if (path.equals("/info")) {
            String j = info();
            reply(out, j == null ? "503 Service Unavailable" : "200 OK", "application/json", utf(j == null ? "{}" : j), head);
        } else if (path.equals("/") || path.equals("/index.html")) {
            byte[] b = html();
            if (b == null) reply(out, "404 Not Found", null, new byte[0], head); else { s.setSoTimeout(60000); reply(out, "200 OK", "text/html", b, head); }
        } else reply(out, "404 Not Found", null, new byte[0], head);
    }

    private byte[] html() {
        if (page == null) return null;
        try (InputStream in = page.open()) {
            ByteArrayOutputStream o = new ByteArrayOutputStream(1 << 20);
            byte[] b = new byte[65536];
            for (int n; (n = in.read(b)) > 0; ) o.write(b, 0, n);
            return o.toByteArray();
        } catch (IOException e) { return null; }
    }

    // ---------- WebSocket ----------
    private void upgrade(Socket s, InputStream in, OutputStream out, String path, String query, String wsKey) throws Exception {
        if (wsKey == null) { reply(out, "400 Bad Request", null, new byte[0], false); return; }
        InetAddress ra = s.getInetAddress();
        String ip = ra == null ? "?" : ra.getHostAddress();
        if (ip != null && ip.startsWith("::ffff:")) ip = ip.substring(7);
        boolean isHost = path.equals("/host");
        Conn c = new Conn(s, out, ip);
        if (isHost) {
            // Dünyayı yalnızca bu cihazdaki oyun (anahtarı bilen) sunabilir
            if (ra == null || !ra.isLoopbackAddress() || key.isEmpty() || !same(query, "key=" + key)) { reply(out, "403 Forbidden", null, new byte[0], false); return; }
            synchronized (this) { if (host != null) { reply(out, "409 Conflict", null, new byte[0], false); return; } host = c; }
        } else if (!path.equals("/")) { reply(out, "404 Not Found", null, new byte[0], false); return; }
        else if (clients.size() >= MAX_CLIENTS) { reply(out, "503 Full", null, new byte[0], false); return; }
        // Oyuncu, el sıkışma yanıtından önce kaydedilir: numaralar katılma sırasına uyar (iletiler yazıcı başlayana dek sırada bekler)
        int id = isHost ? 0 : ids.getAndIncrement();
        try {
            if (!isHost && host != null) { clients.put(id, c); Conn t = host; if (t != null) t.send(utf("C" + id + "\n" + ip)); }
            shake(s, out, wsKey);
            c.startWriter();
            if (isHost) {
                for (Map.Entry<Integer, Conn> e : clients.entrySet()) c.send(utf("C" + e.getKey() + "\n" + e.getValue().ip));
                c.read(in, (b, n) -> fromHost(b, n));
            } else if (!clients.containsKey(id)) { c.close(4004, "dünya açık değil"); c.drain(in); }
            else fromClient(c, id, in);
        } finally {
            c.end();
            if (isHost) {
                host = null; info = null;
                for (Conn k : clients.values()) k.close(4001, "sunucu kapandı");
            } else if (clients.remove(id) != null) { Conn t = host; if (t != null) t.send(utf("D" + id)); }
        }
    }

    private static void shake(Socket s, OutputStream out, String wsKey) throws Exception {
        byte[] sha = MessageDigest.getInstance("SHA-1").digest(utf(wsKey + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"));
        out.write(utf("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: " + b64(sha) + "\r\n\r\n"));
        out.flush();
        s.setSoTimeout(0);
    }

    private void fromClient(Conn c, int id, InputStream in) throws IOException {
        byte[] pre = utf("M" + id + "\n");
        long[] rate = {0, 0, 0};
        c.read(in, (b, n) -> {
            long now = System.currentTimeMillis();
            if (now - rate[0] > 1000) { rate[0] = now; rate[1] = 0; rate[2] = 0; }
            if (++rate[1] > 200 || (rate[2] += n) > 4L * 1024 * 1024) { c.close(1008, "çok hızlı"); return; }
            Conn t = host;
            if (t == null) return;
            byte[] m = new byte[pre.length + n];
            System.arraycopy(pre, 0, m, 0, pre.length);
            System.arraycopy(b, 0, m, pre.length, n);
            t.send(m);
        });
    }

    private static boolean same(String a, String b) { return MessageDigest.isEqual(utf(a), utf(b)); }

    private void fromHost(byte[] b, int n) {
        int i = 0;
        while (i < n && b[i] != '\n') i++;
        if (i == 0) return;
        String h = new String(b, 1, i - 1, StandardCharsets.UTF_8);
        int o = Math.min(n, i + 1);
        try {
            switch (b[0]) {
                case 'S': { Conn c = clients.get(Integer.parseInt(h)); if (c != null) c.raw(frame(1, b, o, n - o)); break; }
                case 'A': { byte[] f = frame(1, b, o, n - o); for (String x : h.split(",")) if (!x.isEmpty()) { Conn c = clients.get(Integer.parseInt(x)); if (c != null) c.raw(f); } break; }
                case 'K': { Conn c = clients.get(Integer.parseInt(h)); if (c != null) c.close(4003, "çıkarıldın"); break; }
                case 'I': info = new String(b, o, n - o, StandardCharsets.UTF_8); break;
                default: break;
            }
        } catch (NumberFormatException e) { /* bozuk başlık */ }
    }

    private static String b64(byte[] d) {
        final String T = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
        StringBuilder r = new StringBuilder();
        for (int i = 0; i < d.length; i += 3) {
            int v = (d[i] & 255) << 16 | (i + 1 < d.length ? (d[i + 1] & 255) << 8 : 0) | (i + 2 < d.length ? d[i + 2] & 255 : 0);
            r.append(T.charAt(v >> 18)).append(T.charAt(v >> 12 & 63)).append(i + 1 < d.length ? T.charAt(v >> 6 & 63) : '=').append(i + 2 < d.length ? T.charAt(v & 63) : '=');
        }
        return r.toString();
    }

    static byte[] frame(int op, byte[] b, int off, int n) {
        int h = n < 126 ? 2 : n < 65536 ? 4 : 10;
        byte[] f = new byte[h + n];
        f[0] = (byte) (0x80 | op);
        if (h == 2) f[1] = (byte) n;
        else if (h == 4) { f[1] = 126; f[2] = (byte) (n >> 8); f[3] = (byte) n; }
        else { f[1] = 127; for (int i = 0; i < 4; i++) f[6 + i] = (byte) (n >> (24 - 8 * i)); }
        System.arraycopy(b, off, f, h, n);
        return f;
    }

    private interface Sink { void on(byte[] b, int n) throws IOException; }

    /** Tek bağlantı: okuma kendi iş parçacığında, yazma sıradan. */
    private static final class Conn {
        final Socket s; final OutputStream out; final String ip;
        volatile long alive = System.currentTimeMillis();
        private final ArrayDeque<byte[]> q = new ArrayDeque<>();
        private long queued; private boolean dead, closing;

        Conn(Socket s, OutputStream out, String ip) { this.s = s; this.out = out; this.ip = ip; }

        void startWriter() {
            daemon("yaban-yazici", () -> {
                try {
                    for (;;) {
                        byte[] f;
                        synchronized (q) {
                            while (q.isEmpty() && !dead && !closing) q.wait();
                            if (q.isEmpty() || dead) break;
                            f = q.poll(); queued -= f.length;
                        }
                        out.write(f); out.flush();
                    }
                    // Kapanış nedeni karşıya ulaşsın: yazmayı bitir, karşı taraf da kapatsın diye kısa süre bekle
                    long until = System.currentTimeMillis() + 2000;
                    synchronized (q) { if (!dead) s.shutdownOutput(); for (long w; !dead && (w = until - System.currentTimeMillis()) > 0; ) q.wait(w); }
                } catch (IOException | InterruptedException e) { /* koptu */ }
                end();
            });
        }
        void send(byte[] text) { raw(frame(1, text, 0, text.length)); }
        void raw(byte[] f) {
            boolean over = false;
            synchronized (q) {
                if (dead || closing) return;
                if (queued + f.length > MAX_QUEUE) over = true; else { q.add(f); queued += f.length; q.notify(); }
            }
            if (over) end();
        }
        void close(int code, String why) {
            byte[] w = utf(why), b = new byte[2 + Math.min(120, w.length)];
            b[0] = (byte) (code >> 8); b[1] = (byte) code; System.arraycopy(w, 0, b, 2, b.length - 2);
            raw(frame(8, b, 0, b.length));
            synchronized (q) { closing = true; q.notify(); }
        }
        void end() { synchronized (q) { if (dead) return; dead = true; q.clear(); q.notifyAll(); } quiet(s); }
        boolean gone() { synchronized (q) { return dead || closing; } }

        private static void full(InputStream in, byte[] b, int o, int n) throws IOException { while (n > 0) { int r = in.read(b, o, n); if (r < 0) throw new EOFException(); o += r; n -= r; } }

        /** Kapanış iletisi okunmamış veri yüzünden kaybolmasın: karşı taraf kapatana dek geleni yut. */
        void drain(InputStream in) {
            long until = System.currentTimeMillis() + 1500;
            try {
                s.setSoTimeout(500);
                byte[] b = new byte[16384];
                while (System.currentTimeMillis() < until && in.read(b) >= 0) { /* at */ }
            } catch (IOException e) { /* kapandı */ }
        }

        void read(InputStream in, Sink sink) throws IOException { loop(in, sink); drain(in); }

        private void loop(InputStream in, Sink sink) throws IOException {
            byte[] head = new byte[14], msg = new byte[8192];
            int len = 0, op = 0;
            while (!gone()) {
                full(in, head, 0, 2);
                alive = System.currentTimeMillis();
                int b0 = head[0] & 255, b1 = head[1] & 255, code = b0 & 15;
                if ((b0 & 0x70) != 0 || (b1 & 0x80) == 0) { close(1002, "protokol"); return; }
                long n = b1 & 127;
                if (n == 126) { full(in, head, 0, 2); n = (head[0] & 255) << 8 | (head[1] & 255); }
                else if (n == 127) { full(in, head, 0, 8); n = 0; for (int i = 0; i < 8; i++) n = n << 8 | (head[i] & 255); }
                boolean ctl = code >= 8;
                if (n < 0 || n > MAX_MSG || (!ctl && len + n > MAX_MSG) || (ctl && n > 125)) { close(1009, "çok büyük"); return; }
                full(in, head, 0, 4);
                int m0 = head[0], m1 = head[1], m2 = head[2], m3 = head[3], k = (int) n, at = ctl ? 0 : len;
                byte[] d = msg;
                if (ctl) d = new byte[k];
                else if (len + k > msg.length) { d = new byte[Math.max(len + k, Math.min(MAX_MSG, msg.length * 2))]; System.arraycopy(msg, 0, d, 0, len); msg = d; }
                full(in, d, at, k);
                for (int i = 0; i < k; i++) { int x = i & 3; d[at + i] ^= (byte) (x == 0 ? m0 : x == 1 ? m1 : x == 2 ? m2 : m3); }
                if (code == 8) { close(k >= 2 ? (d[0] & 255) << 8 | (d[1] & 255) : 1000, ""); return; }
                if (code == 9) { raw(frame(10, d, 0, k)); continue; }
                if (code == 10) continue;
                if (code != 0) op = code;
                len += k;
                if ((b0 & 0x80) != 0) {
                    int t = len; len = 0;
                    if (op == 1) sink.on(msg, t);
                    if (msg.length > 1 << 20) msg = new byte[8192];
                }
            }
        }
    }
}
