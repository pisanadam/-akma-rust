# YABAN — Mobil Hayatta Kalma Oyunu

Issız bir adada çıplak elle başla: kaynak topla, alet üret, üs inşa et, hayatta kal.
Telefonda (Android APK) ve herhangi bir tarayıcıda (tek dosya HTML) oynanır, internet gerektirmez.

## İndirme

- **Android APK:** GitHub'da bu deponun **Releases** bölümünden en son `YABAN.apk` dosyasını indir ve kur
  (telefon "bilinmeyen kaynak" izni isteyebilir). APK her push'ta GitHub Actions tarafından otomatik derlenir.
- **HTML sürümü:** `dist/index.html` (veya Releases'taki `YABAN.html`) dosyasını telefonda/bilgisayarda tarayıcıyla aç.

## Aşama 1 — Temel (bu sürüm)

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

## Sonraki aşamalar (plan)

- **Aşama 2:** Hayvanlar (domuz, geyik, kurt), yay/ok ve mızrak, çiğ/pişmiş et, fırın ile metal parçası, kıyafetler ve soğuk
- **Aşama 3:** Varil/sandık yağmalama, bileşenler, çalışma tezgâhı, metal aletler, metal yapı sınıfı, kilitler
- **Aşama 4:** Silahlar, düşman NPC'ler, terk edilmiş yapı bölgeleri, harita ve pusula

## Geliştirme

```bash
npm install
npm run build        # dist/index.html ve android/app/src/main/assets/index.html üretir
gradle -p android assembleRelease   # Android SDK gerekir (CI'da otomatik)
```

Kaynak kodu `src/` altındadır (three.js ile yazılmıştır).
