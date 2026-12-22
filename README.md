# YABAN — Mobil Hayatta Kalma Oyunu

Issız bir adada çıplak elle başla: kaynak topla, alet üret, üs inşa et, hayatta kal.
Telefonda (Android APK) ve herhangi bir tarayıcıda (tek dosya HTML) oynanır, internet gerektirmez.
Tek başına ya da **çok oyunculu** oynanabilir (aynı Wi-Fi'de ya da internetten).

## İndirme

- **Android APK:** GitHub'da bu deponun **Releases** bölümünden en son `YABAN.apk` dosyasını indir ve kur
  (telefon "bilinmeyen kaynak" izni isteyebilir). APK her push'ta GitHub Actions tarafından otomatik derlenir.
- **HTML sürümü:** `dist/index.html` (veya Releases'taki `YABAN.html`) dosyasını telefonda/bilgisayarda tarayıcıyla aç.

## Çok oyunculu

**Aynı Wi-Fi / hotspot (Android):** Bir kişi *Çok Oyunculu → Sunucu Aç / Oda Kur* der (oyundayken: Duraklat → *Dünyayı Ağa Aç*).
Diğerleri sunucuyu *Yerel Ağ* listesinde kendiliğinden görür, *Katıl* der; dünya sahibi gelen isteği kabul eder.

**İnternet:** Sunucular ad, IP ve port ile listeye eklenir (düzenle, sil, doğrudan bağlan). Sunucuyu açan kişinin
modeminde **port yönlendirme** gerekir:

1. Modem arayüzüne gir (genelde `192.168.1.1`), *Port Yönlendirme / NAT / Sanal Sunucu* bölümünü aç.
2. Protokol **TCP**, dış ve iç port **7777** (ya da seçtiğin port), hedef IP: sunucuyu açan cihazın yerel adresi.
3. Arkadaşına dış IP adresini ve portu ver.

Mobil veride ve CGNAT kullanan bağlantılarda port açılamaz; gerçek/statik IP iste ya da Tailscale, ZeroTier gibi bir sanal ağ kullan.
Bağlantı şifrelenmez; portu yalnız oynarken açık tut ve *istekle* ya da *şifreli* katılımı seç.

**Bilgisayardan sunucu:** Node 18+ ile `node server/sunucu.mjs [--port 7777]` çalıştır, `http://localhost:7777` adresini aç ve
*Sunucu Aç* de. Aynı ağdaki herkes tarayıcıdan `http://bilgisayarın-IP'si:7777` ile de oynayabilir.
(Releases'tan indirdiysen `YABAN-sunucu.mjs` ile `YABAN.html` aynı klasörde olmalı.)

- Dünya, sunucuyu açan cihazda çalışır ve kaydedilir; o kişi oyundan çıkınca sunucu kapanır. Telefonda oyun ekranda açık kalmalıdır.
- Her oyuncunun envanteri, yeri ve tarifleri dünyada saklanır; aynı cihazla dönünce kaldığı yerden sürer.
- Katılım: istekle, herkese açık ya da şifreli. Oyuncu çıkarma / yasaklama, sohbet, dost ya da savaş modu.
- Sürümler aynı olmalıdır.

## Yenilikler (v0.17)

- Çok oyunculu (yukarıda)
- Kafa vuruşu, daha doğru isabet; delici, yangın, patlayıcı ve tek kurşun mermiler
- Sis ve flaş bombası, el dürbünü, gece görüş gözlüğü
- Tamir tezgâhı, çekiçle yapı onarımı, silah / alet / giysi kaplamaları
- Yüksek Kaliteli Metal, zırhlı yapı kademesi ve kapı, en iyi zırhlar
- Metro istasyonları ve yeraltı tünelleri
- Başlangıç görevleri, 25 başarım, istatistikler
- Kayıt yedeği: dosya ya da metin olarak dışa / içe aktarma
- Adım, ortam, araç sesleri ve müzik

## Aşama 1 — Temel

- Tohumdan prosedürel ada (küçük / orta / büyük), kaynak yoğunluğu ve zorluk seçimi
- Birden fazla dünya kaydı (yuvalar): devam et, oyna, sil — otomatik kayıt
- Ağaç (çam, meşe), taş / metal / sülfür kayaları, kenevir, mantar, yerdeki taş-odun-cevher yığınları
- Aletler: Kaya, Meşale, Taş Balta, Taş Kazma, Çekiç, İnşa Planı (dayanıklılık sistemi)
- Üretim kuyruğu (süreli üretim, iptal = iade)
- İnşa: Temel, Duvar, Kapı Çerçevesi, Tavan/Zemin, Merdiven + Ahşap Kapı; Dal → Ahşap → Taş yükseltme, yıkma
- Kamp ateşi (odun yakar, kömür üretir, ışık verir), Küçük Sandık, Uyku Tulumu (doğma noktası)
- Can / açlık / susuzluk, düşme hasarı, ölüm çantası, sahilde veya tulumda yeniden doğma
- Gün / gece döngüsü, meşale ve ateş ışığı, sis, gölgeler (Yüksek/Ultra)
- Ayarlar: grafik kalitesi, çözünürlük, görüş mesafesi, FOV, gölge, FPS, ses, hassasiyet, Y ters,
  tuş boyutu / opaklığı ve **tuş düzeni editörü** (tuşları sürükle, tek tek boyutlandır)
- Bilgisayar kontrolleri: WASD, fare, E, Boşluk, C, Tab, Q, R, 1-6, Esc

## Eklenen özellikler (v0.6)

- Hayvanlar (tavuk, geyik, domuz, kurt, ayı), yay/ok, mızrak, et pişirme
- Fırın, çalışma tezgâhı, metal aletler, ateşli silahlar, giysiler ve soğuk, harita
- Yapı bölgeleri (kamp, radar, benzinlik, depo), haydutlar, geri dönüştürücü, ganimet
- Hava durumu (yağmur, fırtına, sis), yardım kargosu
- Tarım (saksı, tohumlar), yağmur toplayıcı, alet dolabı ve bina çürümesi
- Patlayıcılar ve haydut baskınları, şifreli kilit
- Pencereli duvar, yarım duvar, çatı
- Kayık ve balık tutma
- Performans: Çok Düşük kalite, Hafif Mod, FPS sınırı, otomatik çözünürlük
