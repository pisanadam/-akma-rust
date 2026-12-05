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
