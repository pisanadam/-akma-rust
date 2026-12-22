import com.yaban.game.Lan;
import com.yaban.game.Relay;
import java.io.BufferedReader;
import java.io.FileInputStream;
import java.io.InputStreamReader;

/** Telefondaki sunucu kodunu (Relay, Lan) bilgisayarda çalıştırır: java Main port anahtar oyun.html */
public class Main {
    public static void main(String[] a) throws Exception {
        Relay r = new Relay(Integer.parseInt(a[0]), a[1], () -> new FileInputStream(a[2]));
        try { r.start(); } catch (Exception e) { System.out.println("HATA " + e.getMessage()); return; }
        Lan.answer(r::info);
        System.out.println("PORT " + r.port());
        BufferedReader in = new BufferedReader(new InputStreamReader(System.in));
        for (String l; (l = in.readLine()) != null; ) {
            if (l.equals("tara")) { Lan.scan(1000, (ip, j) -> System.out.println("BULUNDU " + ip + " " + j)); System.out.println("TARANDI"); }
            if (l.equals("dur")) break;
        }
        r.stop();
        Thread.sleep(400);
        System.exit(0);
    }
}
