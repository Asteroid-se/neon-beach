# Neon Sahil — Yol haritası: Aşama 3'ten 10'a

Bu repo arkadaş grubumuzun 2.5D neon şehir uygulaması. Aşama 1 (üyelik, davet,
yönetim) ve Aşama 2 (açılış ekranı, şehir, safehouse, suç, görev, billboard, radyo,
gün döngüsü, çevrimiçi arabalar) bitti ve yayında: https://neon-sahil-eight.vercel.app

Şimdi aşağıdaki aşamaları sırayla yapacağız. Kodu yazmak, Supabase migration'larını
uygulamak (MCP: asteroid-se hesabı, `neon-sahil` projesi; başka projelere dokunma),
GitHub'a göndermek ve Vercel deploy'unu kontrol etmek dahil her şeyi sen yap.

## Çalışma şekli
- Başlamadan önce README'yi ve mevcut yapıyı oku; aynı kalıpları kullan:
  - DOM için `src/lib/dom.js` → `el()` (kullanıcı metni asla HTML olarak basılmaz)
  - Tüm metinler `src/content.js`'de; mizahımız brainrot, meme ve hafif kara mizah.
    Her yeni listeye 4-5 örnek yaz, gerisini ben dolduracağım.
  - Ayar sayıları config dosyalarında (`src/config/`). Yeni ekonomi/fiyatlar için
    `src/config/economy.js` aç.
  - Yetkili işlemler `private` şemasında security definer fonksiyonlarda,
    sabit `search_path`. Her tabloda RLS açık. Migration adları mevcut düzende.
- **Her seferinde tek aşama.** Aşamaya başlarken kısa bir plan (tablolar, RLS,
  dosyalar, riskler) yaz ve onayımı bekle. Aşama sonunda: deploy, Supabase security
  advisor temiz, README'ye o aşamanın Türkçe kullanım rehberi, bana test listesi.
- Her büyük adımda neyi neden yaptığını 2-3 cümleyle Türkçe açıkla; öğreniyorum.
- Mobil öncelikli: 390px dikey ve 844px yatayda test et, dokunma alanları ≥ 48px,
  orta seviye Android'de akıcı. Ağır görsel efektler "Grafik: Düşük"te kapanır.
- Telif: kodla GTA'ya ait varlık üretme (logo, karakter, müzik, harita). Kullanıcı
  yüklemeleri bu kuralın dışında.
- Güvenlik kuralları aynen geçerli: secret anahtar sadece Edge Function ortamında,
  private bucket + signed URL, istemciye güvenme (puan, süre, aura sunucuda doğrulanır).

---

## AŞAMA 3 — Çağrı cihazı (mesajlaşma)
- 80'ler çağrı cihazı temalı sohbet: mobilde tam ekran, masaüstünde yan panel.
- Grup sohbeti + birebir mesajlar; Supabase Realtime ile canlı.
- Okunmamış rozeti, "yazıyor..." göstergesi, okundu bilgisi.
- Fotoğraf gönderme (private storage, tarayıcıda küçült), tepki, yanıtlama,
  kendi mesajını silme. Sistem mesajları için alan bırak (yarış sonucu, gazete vb.).

## AŞAMA 4 — Push bildirimleri (iPhone dahil)
- iOS'ta sadece ana ekrana eklenmiş PWA'da çalışır; mevcut kurulum ekranıyla uyumlu.
- İzin sadece butona basınca ("Çağrı cihazını aç"). VAPID private key sadece secret.
- `push_subscriptions` (kullanıcı, endpoint, anahtarlar, cihaz adı); herkes kendi kaydını görür.
- Gönderimi Edge Function yapsın; tetikleyiciler: yeni mesaj (gönderene gitmesin),
  yeni görev, hakkında suç önerisi. Sonraki aşamalar yeni olay türleri ekleyecek;
  olay türlerini genişletilebilir tasarla.
- Geçersiz abonelikleri (404/410) sil. Ayarlarda olay türüne göre aç/kapa,
  "Test bildirimi gönder". Bildirime dokununca ilgili ekran açılsın. İkon rozeti.

## AŞAMA 5 — Yarış, drift ve kamera sistemi

### Hayalet yarışı
- Şehirde 2-3 pist; kontrol noktaları neon kapılar. Pist dışı ceza süresi,
  atlanan kontrol noktası turu geçersiz kılar.
- Serbest mod (kişisel ve grup rekorları) + Bahis yarışı: bir üye yarış açar
  (pist + bitiş saati), katılanlar kısa bir "istek" yazar, en iyi tur sayılır.
- Diğerlerinin en iyi turları yarı saydam hayalet araba (konum/açı örnekleri
  sıkıştırılmış JSON).
- Bitişte sonuç ekranı; kazananın isteği billboard'a (sarı çerçeveli pano hazır)
  ve grup sohbetine sistem mesajı. Push: yarış açıldı / 1 saat kaldı / bitti.
- Hile koruması: pist minimum süresi altı ve bitiş sonrası gönderim reddedilir.

### Drift puanı
- Drift sırasında büyüyen sayaç ("Drift: 1.240 aura"), kesintisiz drift çarpanı,
  çarpınca sıfırlanır. Haftalık drift rekoru; yeni rekor grup sohbetine düşer.
- Makul olmayan puanları sunucuda reddet (süre/puan oranı sınırı).

### Kamera sistemi (`src/game/engine.js` + `src/config/car.js` CAMERA)
Sağ üst köşeye bir kamera butonu: modlar arasında geçiş, seçim cihazda hatırlanır.
1. **Şehir (izometrik, varsayılan):**
   - Açı 90°'lik adımlarla döner: kamera butonundaki ↺ ↻ okları ve iki parmakla
     yatay kaydırma. Geçiş yumuşak (≈0,4 sn). Minimap ve "Oraya git" oku yeni
     açıya göre dönsün; ekranın köşesinde küçük bir pusula/kuzey işareti olsun.
   - İki parmakla yakınlaştırma (sınırlı), çift dokunuşla sıfırla.
   - Kamera ile araba arasında kalan binalar (safehouse'lar dahil) yarı saydam olur.
2. **Takip kamerası:** arabanın arkasından, alçak açı, hıza göre geri çekilen ve
   hafifçe gecikmeli takip. Yarışta varsayılan bu; şehirde de seçilebilir.
3. **Fotoğraf modu:** oyun durur, HUD gizlenir; tek parmak döndürme, iki parmak
   kaydırma/yakınlaştırma ile serbest kamera. Filtreler: VHS, gün batımı, neon
   parlama, siyah-beyaz. İsteğe bağlı çerçeve (şehir adı + tarih). Kaydet, Web Share
   API ile paylaş (WhatsApp), ya da tek dokunuşla billboard'a gönder.
- Joystick arabaya göre çalışmaya devam etsin; kamera açısı direksiyonu bozmasın.

## AŞAMA 6 — Ses, garaj ve kişisel kornalar
- **Ses (Web Audio, dosyasız sentez):** hıza göre tonu değişen motor sesi, drift
  lastik sesi, çarpma, korna, neon vızıltısı, dalga, yağmur (Aşama 10 için hazır).
  Açılış ekranındaki dokunuşla ses başlasın (iOS kuralı). Ayarlarda ses düzeyi ve sessiz.
- **Garaj** (Menü → Garaj): araba rengi, alt neon ışık rengi, jant stili, spoiler,
  **plaka yazısı** (en fazla 9 karakter, filtrelenmiş). Tasarım tablo/JSON'da;
  çevrimiçi arabalar herkeste kendi tasarımıyla görünür.
- **Kişisel korna:** herkes en fazla 2,5 sn kendi korna sesini kaydeder (MediaRecorder,
  iOS'ta mp4/aac), dinler, kaydeder (private storage). Şehirde korna butonu:
  yakındaki (≈40 m) çevrimiçi arkadaşların telefonunda senin sesin çalar
  (Realtime broadcast; sesler önceden yüklenip önbelleğe alınır; spam sınırı 1,5 sn).
  Kaydı olmayan için hazır kornalar.

## AŞAMA 7 — Safehouse tasarımcısı
Mevcut basit seçimin (renk, tabela, 6 foto) yerine Menü → Safehouse'um altında
tam bir tasarım ekranı. Tasarım `safehouses.design` adlı jsonb alanında tutulur;
sunucuda şema ve boyut doğrulaması (izinli parça id'leri, sayı sınırları, ≤ 16 KB).
Eski veriler otomatik yeni şemaya taşınsın.

- **Editör:** canlı 3D önizleme (parmakla döndür/yakınlaştır), geri al/ileri al,
  hazır 80'ler paletleri, "Rastgele" butonu, Kaydet. Mobilde alttan açılan sekmeler:
  Stil · Yapı · Renk & Neon · Bahçe · İç mekân.
- **Stil şablonları:** Art Deco villa, motel bungalovu, penthouse kulesi, sahil
  kulübesi, garaj-loft, karavan. Şablon sadece başlangıç; her parça değiştirilebilir.
- **Yapı:** kat sayısı (1-4) ve kat kaydırma (basamaklı görünüm); çatı (düz teras,
  çatı havuzu, kubbe, eğik, helikopter pisti); pencere stili (şerit, yuvarlak,
  kemerli, cam cephe); ekler (balkon, sütun, garaj kapısı, dış merdiven, tente).
- **Renk & neon:** ana / ikincil / vurgu renkleri; neon yerleri (çatı kenarı,
  pencere çerçevesi, köşe şeritleri, kapı); neon efekti (sabit, nabız, yanıp sönme,
  gökkuşağı); tabela yazısı ve rengi (mevcut alanlar korunur).
- **Bahçe:** parsel üstünde ızgara; sürükle-bırak objeler: palmiye, havuz (dalgalı
  su), flamingo, şezlong, çit, posta kutusu, park yeri, bayrak, kendi fotoğrafından
  dev poster. Obje sayısı sınırlı.
- **İç mekân:** "Safehouse'a gir" artık izometrik bir oda açar (galeri yerine).
  Eşyalar: kanepe, arcade makinesi, tüplü TV, kaset rafı, neon yazı, halı, bitki,
  duvarda kendi fotoğrafları (mevcut photo_paths buraya taşınır). Bir de **kupa rafı**:
  yarış kupaları ve başarılar otomatik dizilir.
- **Performans:** her ev parçalardan üretilip tek birleşik geometri olarak çizilir
  (`MeshBuilder`); bahçe objeleri InstancedMesh. Düşük grafikte detay azalır.
- **Haftanın Evi:** üyeler birbirinin evini beğenir; pazartesi en çok beğenilen ev
  ilan edilir (sohbet sistem mesajı + push), evin üstünde bir hafta taç/ışık.
- Her parçada `unlock` alanı olsun (Aşama 8'de aura ile açılacak); şimdilik hepsi açık.

## AŞAMA 8 — Aura ekonomisi ve kovalamaca
- **Aura defteri:** `aura_events` (üye, miktar, sebep, referans). Satırları sadece
  sunucu fonksiyonları/tetikleyiciler yazar; bakiye görünümden hesaplanır.
  Kazanma: yarış birinciliği/katılım, kabul edilip gelinen görev, drift rekoru,
  Haftanın Evi, kaset bulma, kovalamaca yakalama/kaçma. Miktarlar `economy.js`'de.
- **Harcama (RPC ile, bakiye kontrolüyle):** ev ve garaj parçalarının kilidi;
  billboard'da bir hafta öne çıkma; **bir sokağa bir hafta adını verme** (haritada
  ve minimapte görünür); başkasının tabelasını 24 saatliğine değiştirme hakkı
  (kötüye kullanım için uzunluk ve küfür filtresi, sahibine push).
- Haftalık aura sıralaması (HUD'da küçük taç, menüde tablo).
- **Kovalamaca:** 3+ wanted yıldızlı üye şehre girince diğerlerine push
  ("Kıvırcık şehirde, 3 yıldız"). Çevrimiçi olanlar kovalar; 1 sn boyunca 3 m'den
  yakın kalan yakalar. Yakalanınca yıldızlar sıfırlanır, yakalayan aura alır;
  10 dakika kaçan kaçak aura alır. Olaylar sunucuda doğrulanıp kaydedilir.
  Kovalanırken ekranda polis ışığı efekti ve siren sesi.

## AŞAMA 9 — Kaset avı, graffiti, mahkeme
- **Kaset avı:** bir üye haritada bir nokta seçip "kaset" saklar (içine görsel,
  ses ya da kısa yazı). Diğerleri sıcak/soğuk göstergesiyle arar; 4 m'ye gelince
  bulunur, içerik açılır, ilk bulan aura alır. Aynı anda tek aktif av; saklama
  sırası haftalık döner. Konum istemciye sadece bulunca açılır (göstergeyi sunucu hesaplar).
- **Graffiti:** şehirde 6-8 sabit duvar. Parmakla sprey çizim (sınırlı palet,
  sprey dokusu, 512×256), WebP yüklenir, duvara doku olarak gider, herkes görür.
  Bir duvar 24 saat korunur; sonra üstüne çizilebilir.
- **Mahkeme:** suç oylaması genişler. Sanık 24 saat içinde savunma yazar; oylama
  bitince tokmak animasyonuyla karar. Cezalar otomatik ve kozmetik: bir hafta pembe
  araba ya da tabelada "SUÇLU" damgası. Karar sohbete sistem mesajı olarak düşer.

## AŞAMA 10 — Atmosfer ve gerçek hayat
- **Hava durumu:** tarihe göre tohumlanan (herkeste aynı) olaylar: yağmurlu gece
  (ıslak yolda neon yansımaları, ekranda damlalar, yağmur sesi), sisli sabah.
  Düşük grafikte sade versiyon.
- **Neon Sahil Gazetesi:** her pazartesi otomatik (Supabase zamanlanmış fonksiyon):
  haftanın en arananı, yarış kazananı, Haftanın Evi, en çok yazan, görevlere
  gelmeyenler. Manşetler `content.js`'deki şablonlarla. Gazete görünümlü sayfa + push.
- **Doğum günleri:** profilde gün/ay (yıl yok). O gün şehir süslenir, billboard'larda
  kişinin görselleri döner, gece havai fişek, 00:00'da push.
- **Buluşma onayı:** görev saatinde "Buradayım" butonu konum ister. Sunucu, kabul
  edenlerin birbirine ≤ 150 m yakın olup olmadığını hesaplar; **koordinatlar
  saklanmaz**, sadece "geldi" bilgisi kaydedilir. Gelenler aura alır. Görevi açan
  kişi isterse "gelmeyene 1 yıldız" kuralını açabilir.
- **Kara mizah dokunuşları:** sert çarpınca "Neon Sahil Devlet Hastanesi" çıkış
  ekranı, benzinlikte hiç değişmeyen fiyat tabelası vb. — metinler `content.js`'de.

---

## Teslim (her aşamada)
- Canlı site güncel, build ve deploy temiz, security advisor temiz.
- README'de o aşamanın Türkçe kullanım rehberi.
- Bana: test listesi + elle yapmam gereken şeyler.
