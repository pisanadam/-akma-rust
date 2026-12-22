package com.yaban.game;

import java.net.DatagramPacket;
import java.net.DatagramSocket;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.InterfaceAddress;
import java.net.NetworkInterface;
import java.net.SocketTimeoutException;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

/** Yerel ağda sunucu bulma: "YABAN?" sorusu yayınlanır, açık sunucular bilgileriyle yanıtlar (UDP 47777). */
public final class Lan {
    public static final int PORT = 47777;
    public interface Info { String get(); }
    public interface Found { void on(String ip, String json); }
    private Lan() { }

    /** Bu cihazın yerel IPv4 adresleri (Wi-Fi ve hotspot önce). */
    public static List<String> ips() {
        List<String> a = new ArrayList<>(), b = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback()) continue;
                String nm = n.getName();
                for (InetAddress i : Collections.list(n.getInetAddresses())) {
                    if (!(i instanceof Inet4Address) || i.isLoopbackAddress() || i.isLinkLocalAddress()) continue;
                    if (nm.startsWith("rmnet") || nm.startsWith("ccmni") || nm.startsWith("pdp")) continue; // mobil veri: yerel ağ değil
                    (nm.startsWith("wlan") || nm.startsWith("ap") || nm.startsWith("swlan") || nm.startsWith("eth") ? a : b).add(i.getHostAddress());
                }
            }
        } catch (Exception e) { /* ağ yok */ }
        a.addAll(b);
        return a;
    }

    /** Sunucu tarafı: sorulara yanıt verir. Durdurmak için soketi kapat. */
    public static DatagramSocket answer(Info info) throws Exception {
        DatagramSocket s = new DatagramSocket(null);
        s.setReuseAddress(true);
        s.bind(new InetSocketAddress(PORT));
        Thread t = new Thread(() -> {
            byte[] b = new byte[256];
            while (!s.isClosed()) {
                try {
                    DatagramPacket p = new DatagramPacket(b, b.length);
                    s.receive(p);
                    if (!new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8).startsWith("YABAN?")) continue;
                    String j = info.get();
                    if (j == null) continue;
                    byte[] r = j.getBytes(StandardCharsets.UTF_8);
                    s.send(new DatagramPacket(r, r.length, p.getSocketAddress()));
                } catch (Exception e) { if (s.isClosed()) return; }
            }
        }, "yaban-lan");
        t.setDaemon(true);
        t.start();
        return s;
    }

    /** İstemci tarafı: soruyu bütün ağ arayüzlerine yayınlar, ms boyunca yanıt toplar (bloklar). */
    public static void scan(int ms, Found found) {
        try (DatagramSocket s = new DatagramSocket()) {
            s.setBroadcast(true);
            Set<InetAddress> to = new LinkedHashSet<>();
            to.add(InetAddress.getByName("255.255.255.255"));
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp()) continue;
                for (InterfaceAddress a : n.getInterfaceAddresses()) if (a.getBroadcast() != null) to.add(a.getBroadcast());
            }
            byte[] q = "YABAN?".getBytes(StandardCharsets.UTF_8), b = new byte[2048];
            Set<String> seen = new HashSet<>(), mine = new HashSet<>(ips());
            long end = System.currentTimeMillis() + ms, again = 0;
            while (System.currentTimeMillis() < end) {
                if (System.currentTimeMillis() >= again) {
                    again = System.currentTimeMillis() + 700;
                    for (InetAddress a : to) try { s.send(new DatagramPacket(q, q.length, a, PORT)); } catch (Exception e) { /* bu arayüzden çıkmıyor */ }
                }
                s.setSoTimeout(200);
                try {
                    DatagramPacket p = new DatagramPacket(b, b.length);
                    s.receive(p);
                    String ip = p.getAddress().getHostAddress();
                    if (p.getAddress().isLoopbackAddress() || mine.contains(ip) || !seen.add(ip)) continue; // kendi sunucumuz
                    found.on(ip, new String(p.getData(), 0, p.getLength(), StandardCharsets.UTF_8));
                } catch (SocketTimeoutException e) { /* bekle */ }
            }
        } catch (Exception e) { /* ağ yok */ }
    }
}
