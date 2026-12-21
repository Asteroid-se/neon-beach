# 🌴 Neon Sahil

Arkadaş grubumuzun 80'ler gün batımı temalı, telefonda uygulama gibi çalışan şehri.
Davetle girilir; davetsiz kimse hiçbir şey göremez.

- **Canlı site:** https://neon-sahil-eight.vercel.app
- **Kod:** bu repo (`main` dalına her gönderim siteyi otomatik günceller)
- **Veritabanı:** Supabase projesi `neon-sahil` (Frankfurt)

---

## Arkadaş ekleme

1. Uygulamada sağ üstteki **☰ Menü → Yönetim**'i aç.
2. **Arkadaş ekle** kutusuna arkadaşının adını yaz, **Davet linki oluştur**'a bas.
3. Çıkan linki **WhatsApp** düğmesiyle gönder ya da **Kopyala**.
   - Link **tek kullanımlık** ve **7 gün** geçerli.
   - Link bir daha gösterilmez. Kaybedersen **Bekleyen davetler**'den iptal et, yenisini oluştur.
4. Arkadaşın linke tıklar, adını, e-postasını ve şifresini girer. Otomatik olarak gruba katılır.

**Üyeler** listesinden birini yönetici yapabilir ya da gruptan çıkarabilirsin. Çıkarılan kişinin hesabı silinir;
geri gelmesi için yeni bir davet gerekir. Son yöneticiyi üyeliğe düşüremezsin.

> Şifresini unutan arkadaşın için: onu gruptan çıkar ve yeniden davet et. (Ücretsiz Supabase'in e-posta
> gönderimi çok kısıtlı olduğu için "şifremi unuttum" e-postası yok.)

## Açılış ekranına görsel yükleme

1. **Menü → Yönetim → Açılış ekranı görselleri → Görsel ekle**.
2. Telefonundan görseli seç. Görsel yüklenmeden önce telefonunda küçültülür ve WebP'ye çevrilir.
3. Görselin üstüne dokunarak **odak noktasını** seç (genelde yüz). Dikey telefonda kırpma bu noktaya göre yapılır.
   Altındaki "Telefon / Yatay" önizlemeleri sonucu gösterir.
4. **Kimin?** listesinden kişiyi seç, istersen kısa bir alt yazı yaz, **Kaydet**.

Görseller private (gizli) depoda durur; sadece grup üyeleri, kısa süreli imzalı linklerle görebilir.
Var olan bir görsele dokunarak düzenleyebilir ya da silebilirsin.

Açılış ekranı her seferinde rastgele bir görsel seçer (bir öncekinin aynısı gelmez). Son birkaç görsel telefonda
saklanır, böylece açılış anında görünür. Hiç görsel yoksa neon gün batımı çizimi gösterilir.

## Şehirde neler var? (Aşama 2)

Uygulama her açılışta önce **yükleme ekranını** gösterir (arkadaş görseli + ipucu), sonra "Devam etmek için dokun".

- **Sürüş:** sol alttaki joystick direksiyon, sağda **GAZ** ve **FREN** (dururken frene basılı tutunca geri gider).
  Bilgisayarda WASD / ok tuşları, boşluk = fren. Yarış için telefonu yan çevirmek daha rahat ama şart değil.
- **Safehouse:** herkese otomatik bir ev verilir. **Menü → Safehouse'um** ile en fazla 6 fotoğraf ekle,
  **tasarla →** ile evin dışını, bahçesini ve içini tasarla (aşağıda "Safehouse tasarımcısı").
- **Aranıyor listesi** (karakoldaki 🚨 işareti ya da menü): bir arkadaşın "suçunu" yıldızla öner, diğerleri oylasın.
  Sanık hariç herkesin yarısından fazlası "suçlu" derse yıldızlar evinin üstünde yanar. Her pazartesi sıfırlanır.
- **Görev panosu** (diner'daki 📋 işareti): buluşma planı ekle, "Görevi kabul et" ile katıl. Yer seçersen haritada ⭐ çıkar.
- **Billboardlar:** **Menü → Billboardlar**'dan foto/meme yükle; şehirdeki panolarda sırayla döner.
  Sarı çerçeveli pano son yarış kazananına ayrıldı (yarışlar Aşama 5'te).
- **Radyo:** sol üstteki şerit. Kendi istasyonunu kur: ad + Spotify/YouTube linki + DJ anonsları.
  Uygulama müzik çalmaz, "Dinle" linki Spotify/YouTube'da açar.
- **Harita:** sağ üstteki yuvarlak haritaya dokun. Bir yer seç → **Oraya git** → sarı ok yol gösterir.
- **Çevrimiçi arkadaşlar:** aynı anda şehirde olanların arabaları isimleriyle görünür (çarpışma yok).
- **Gün/gece:** Türkiye saatine göre gündüz pastel, akşam gün batımı, gece neon. Denemek için adresin sonuna
  `?saat=22` ekleyebilirsin.
- **Grafik ayarı:** **Menü → Grafik ayarı** → Otomatik / Düşük / Yüksek. Otomatikte telefon takılırsa kendiliğinden düşüğe iner.

## Çağrı cihazı (sohbet) — Aşama 3

Sağ üstteki **📟** butonu (ya da **Menü → Çağrı cihazı**). Okunmamış mesaj sayısı butonun köşesinde yazar.

- **📡 Grup frekansı:** herkesin gördüğü grup sohbeti. Altında her arkadaşınla **birebir kanal** var;
  birebir mesajları sadece siz ikiniz görebilirsiniz (veritabanı kuralıyla, yönetici bile göremez).
- **Mesaja dokun:** tepki ver (😂🔥💀🫡❤️👀), **↩ Yanıtla**, kendi mesajınsa **💥 Sil**.
  Silinen mesajın yerinde "Bu mesaj imha edildi" yazar; fotoğrafı depodan da silinir.
- **📷 Fotoğraf:** telefonunda küçültülüp gönderilir. Birebir fotoğrafları sadece o sohbetteki iki kişi açabilir.
- **Okundu bilgisi:** son mesajının altında birebirde "✓✓ okundu", grupta "👁 3 kişi gördü".
- **"Yazıyor…"** satırı karşı taraf yazarken görünür.
- Telefonda sohbet tam ekran açılır ve bu sırada şehir durur (pil için). Bilgisayarda sağda yan panel olarak açılır,
  şehir arkada akmaya devam eder.
- Sohbet kapalıyken mesaj gelirse ekranın üstünde kısa bir bildirim çıkar ve telefon titrer.
  Uygulama kapalıyken gelen bildirimler için aşağıdaki **Bildirimler** bölümüne bak.
- Spam sınırı: kişi başı dakikada 30 mesaj.
- **Sistem mesajları** (📰 sarı çerçeveli): yarış sonuçları, gazete gibi otomatik duyurular için ayrıldı.
  Bunları sadece sunucu yazabilir, kimse taklit edemez.

Ayarlar (sayfa başına mesaj sayısı, foto boyutu, tepki emojileri): [`src/config/chat.js`](src/config/chat.js).
Metinler (yazıyor şakaları, boş ekran yazıları): `src/content.js` içinde `PAGER`, `PAGER_PLACEHOLDERS`, `TYPING_LINES`.

## Bildirimler (push) — Aşama 4

Uygulama kapalıyken bile telefona bildirim gelir: yeni mesaj, yeni görev, hakkında suç önerisi.

**Açmak için:** **Menü → 🔔 Bildirimler → "📟 Çağrı cihazını aç"**. Telefon izin sorar, "İzin ver" de.
İzin sadece bu butona basınca istenir, uygulama kendiliğinden sormaz.

- **iPhone:** bildirim sadece **ana ekrana eklenmiş** uygulamada çalışır (iOS 16.4 ve üstü).
  Safari'de açtıysan önce Paylaş → Ana Ekrana Ekle, sonra ana ekrandaki ikondan aç.
- **Ne zaman gelir:**
  - Grup mesajında gönderen hariç herkese, özel mesajda sadece alıcıya.
  - Yeni görevde görevi açan hariç herkese.
  - Hakkında suç önerildiğinde sadece sana. Kimin önerdiği yazmaz.
- **Spam koruması:** Aynı sohbetten 20 saniyede en fazla 1 bildirim gelir; telefonda aynı sohbetin bildirimleri üst üste binmez.
- **Düğmeler:** Mesaj / görev / suç bildirimlerini ayrı ayrı açıp kapatabilirsin.
- **Test bildirimi gönder:** Sadece sana gelir, dakikada bir kullanılabilir.
- **Cihazlar:** Bildirim alan cihazların listelenir, istemediğini "Kaldır" ile çıkarırsın (en fazla 5 cihaz).
  Kapanmış ya da silinmiş cihazlar kendiliğinden listeden düşer.
- **Bildirime dokununca** uygulama ilgili ekranda açılır (sohbet, görevler, aranıyor listesi).
- **Uygulama ikonundaki sayı** okunmamış mesajları gösterir; okuyunca sıfırlanır.

**Nasıl çalışır (merak edene):** Veritabanında bir olay olunca bildirim kuyruğa yazılır ve `push-gonder`
fonksiyonu dürtülür. Fonksiyon bildirimi şifreleyip Apple/Google push servisine yollar.
İmza anahtarının gizli yarısı (`VAPID_PRIVATE_KEY`) sadece Supabase'de fonksiyonun gizli ayarındadır;
kodda ve GitHub'da yoktur. Açık yarısı `src/config/push.js` içinde, gizli değildir.

**Bildirim metinleri:** `src/content.js` → `PUSH_TEXTS` (panel yazıları `NOTIFY`). Değiştirdikten sonra
`npm run push-metinleri` çalıştırılıp fonksiyon yeniden yüklenmeli. Claude'a "bildirim metinlerini güncelle" demen yeterli.

## Kamera ve fotoğraf modu — Aşama 5A

Sağ üstteki **kamera düğmesine** (🏙️ / 🚗) bas, üç mod çıkar. Seçtiğin mod o cihazda hatırlanır.

- **🏙️ Şehir (izometrik):**
  - Mini haritanın altındaki **↺ ↻** ile görünümü 90° döndür. İki parmakla yatay kaydırmak da döndürür.
  - Mini harita da döner. Kenardaki **K** harfi kuzeyi gösterir.
  - İki parmakla **sıkıştır**: yakınlaş / uzaklaş (sınırlı). **Çift dokun**: varsayılan görünüme dön.
  - Araba binanın arkasında kalırsa önündeki bina noktalı şekilde **saydamlaşır**.
  - Bilgisayarda: tekerlek yakınlaştırır, **Q / E** döndürür.
- **🚗 Takip:** Kamera arabanın arkasına geçer, hızlandıkça geri çekilir. Grafik "Düşük"te sis daha yakın, uzak binalar çizilmez.
- **📸 Fotoğraf:** Oyun durur, HUD gizlenir.
  - Tek parmakla kamerayı arabanın etrafında çevir, iki parmakla kaydır ve yakınlaş.
  - Altta filtreler: **Doğal, VHS, Gün batımı, Neon, S/B**. Ekranda gördüğün = kaydedilen.
  - **🖼️ Çerçeve:** Fotoğrafa şehir adı ve tarih yazar.
  - Pembe düğmeyle çek. Sonra **Kaydet**, **Paylaş** ya da altına yazı yazıp **Billboard'a as** (tek dokunuş).
  - **✕ Çık** ile oyuna dönersin. Fotoğraf modunda görüntü daha keskin çizilir, oyun durduğu için kasmaz.
- Joystick her zaman **arabaya göre** çalışır: görünümü döndürsen de sola it = araba sola döner.
- Tabelalar ve billboard'lar görünüm dönünce kameraya döner, arkadan da okunur.

**Ayarlar:** `src/config/car.js` → `CAMERA_MODES` (dönüş süresi, yakınlaşma sınırı, saydamlık yarıçapı),
`CHASE` (takip mesafesi, yükseklik, görüş açısı), `PHOTO` (fotoğraf kamerası sınırları, en büyük çıktı boyutu).
Metinler: `src/content.js` → `CAMERA_UI`, `PHOTO_UI`.

## Yarış ve drift — Aşama 5B

**Menü → 🏁 Yarışlar** ya da şehirdeki **🏁 işaretlerinden** birine gidip dokun.
Üç pist var: **🌴 Palmiye Turu** (530 m), **🏖️ Sahil Sprinti** (680 m), **🌊 Kanal Kıvrımı** (1040 m).

- **Sür ▶:** Pistin başına ışınlanırsın, **3-2-1-BAS!** sonra süre başlar.
  - Parlayan **neon kapılardan** sırayla geç (mini haritada beyaz halka sıradaki kapı).
  - Kapı atlarsan tur **geçersiz** olur; başlangıç kapısına dönünce yeni tur başlar.
  - Yoldan çıkarsan **PİST DIŞI**: dışarıda geçen süre kadar ceza eklenir.
  - Tur bitince yenisi kendiliğinden başlar. **🏁 Bitir** ile sonuç ekranını görürsün.
- **👻 Hayalet:** Kendi rekorun ya da grubun rekoru yarı saydam araba olarak yanında gider (ya da kapalı).
- **Rekorlar:** Her pistte kendi rekorun ve grubun en iyi 5'i panelde görünür.
- **Bahisli yarış:** "Bahisli" sekmesinde **+ Yeni bahisli yarış aç** → pist ve bitiş zamanı seç (1 saat, 3 saat, 1 gün ya da başka zaman).
  - Katılmak için **dileğini** yaz (1-60 harf; küfürler *** olur) → **Yarışa gir** → **Yarışta sür**.
  - Bitişe kadar attığın **en iyi tur** sayılır. Bitince kazananın dileği kumsaldaki **sarı billboard'a** çıkar ve grup sohbetine duyuru düşer.
  - Bildirimler: yarış açılınca, son 1 saat kala ve bitince (Bildirimler panelinden kapatılabilir).
- **Drift:** Hızlıyken direksiyonu sonuna kadar kır ve frene dokun. Araba kayınca **DRIFT … aura** sayacı çıkar.
  - Kesintisiz drift **×2, ×3 … ×5** çarpanı açar. Kısa aralar zinciri bozmaz; sert çarpışma zinciri sıfırlar.
  - Zincir bitince puan kaydedilir. **Haftanın drift rekoru** grup sohbetine yazılır (saatte en fazla bir kez).

**Hile koruması (merak edene):** Tur süresini telefon değil sunucu hesaplar. Telefon turun saniyede 10 noktalık
izini (hayalet) yollar. Sunucu kapı sırasını, iki nokta arası hızı, pist dışı cezasını, pistin en kısa süresini,
gerçekte geçen zamanı ve yarışın bitiş saatini kendisi kontrol eder. Drift puanı da süreye oranla sınırlıdır.

**Ayarlar:** `src/config/race.js` → `TRACKS` (pist köşe noktaları, ad, renk), `RACE` (kapı genişliği, ceza, süre sınırları),
`DRIFT` (çarpan, zincir arası süre, puan katsayısı). Pist şeklini değiştirirsen sunucunun da bilmesi gerekir:
`npm run pistler` çıktısı veritabanına uygulanır. Claude'a "pistleri güncelle" demen yeter.
Metinler: `src/content.js` → `RACE_UI`, `DRIFT_UI`, `RACE_RESULT_LINES`, `RACE_EMPTY_LINES`, `DRIFT_RECORD_LINES`,
bildirimler `PUSH_TEXTS.yaris`.

## Ses, garaj ve kişisel korna — Aşama 6

**Ses:** Bütün sesler kodla üretilir, ses dosyası yoktur. Motorun sesi hızlandıkça incelir ve vites atınca düşer.
Drift'te lastik cayırdar, duvara çarpınca tok bir ses gelir. Gece neon vızıltısı duyulur, sahile yaklaşınca dalga sesi çıkar.
- Ses, açılış ekranındaki **"dokun"** ile başlar. iPhone ancak bir dokunuşla ses açılmasına izin verir.
- **Menü → 🔊 Ses:** ses seviyesi, **Sessiz** ve **Ortam sesleri** (neon, dalga) seçenekleri, bir de **Kornamı dene** butonu var.
- Uygulama arka plana geçince ses kendiliğinden durur, geri dönünce devam eder.
- **iPhone notu:** Yandaki **sessiz anahtarı** açıksa oyunun sesi gelmez; bu bilerek böyle. Spotify'da müzik çalıyorsa oyun sesi
  müziğin üstüne karışır, müziği durdurmaz.

**Garaj (Menü → 🔧 Garaj):** Garaj açılınca şehir durur ve kamera arabanın etrafında yavaşça döner.
Parmağınla çevirebilirsin. Seçtiğin her şey arabada anında görünür.
- **Renk:** 12 hazır renk ya da **Özel renk**. Araba rengi, haritadaki ve sohbetteki rengin olur.
- **Alt neon:** arabanın altındaki ışık. ∅ seçersen ışık kapanır.
- **Jant:** Klasik, Yıldız, Tel jant, Disk. **Spoiler:** Yok, Dudak, Kanat, GT.
- **Plaka:** en fazla 9 karakter: harf, rakam, boşluk ve tire. Küfür filtresine takılan plaka kaydedilmez.
- **💾 Kaydet** tasarımı kaydeder. Çevrimiçi arkadaşların yeni arabanı birkaç saniye içinde görür.
  **Vazgeç** ya da ✕ ile çıkarsan değişiklikler geri alınır.

**Kişisel korna (Garaj → Korna sekmesi):**
1. **🎙️ Kaydet** butonuna bas ve kornanı söyle. Kayıt 2,5 saniyede kendiliğinden durur; istersen erken durdurabilirsin.
   İlk seferde telefon mikrofon izni ister.
2. Kayıt bir kez kendiliğinden çalar. **▶ Dinle** ile tekrar dinleyebilir, **↩ Yeniden** ile baştan kaydedebilirsin.
3. **✅ Bunu kullan** dediğinde kayıt yüklenir ve kornan "Kendi sesim" olur.
- Kaydın yoksa ya da başka bir korna seçersen 5 hazır korna var: Klasik, Kamyon, Kaz, Disko, Vapur.
  Her birinin yanındaki ▶ ile dinleyebilirsin.
- Şehirde sağ alttaki **📯** butonuna bas. Korna kendi telefonunda ve **40 metre içindeki** çevrimiçi arkadaşlarının
  telefonunda çalar, arabanın alt neonu bir an parlar.
- Kornaya 1,5 saniyede en fazla bir kez basılabilir. Spam yapan arkadaşın kornasını da telefonun 1,4 saniyede birden sık çalmaz.
- Arkadaşların kornaları şehir açılınca önceden indirilir ve telefonda saklanır, böylece korna gecikmeden çalar.
  Bir telefon bir kaydı açamazsa (ör. eski bir iPhone, Android'de yapılmış bir kaydı açamayabilir) o telefonda yerine Klasik korna çalar.

**Güvenlik (merak edene):**
- Tasarımı telefon değil sunucu doğrular: seçenek listeleri, renk biçimi, plaka karakterleri ve küfür filtresi sunucuda bakılır.
- Ses kayıtları **gizli** `kornalar` klasöründe durur. Herkes sadece kendi klasörüne yükleyebilir; dosya en fazla 200 KB olabilir
  ve sadece ses türünde kabul edilir.
- Sunucu, kaydedilen yolun gerçekten senin klasörün olduğunu, dosyanın gerçekten var olduğunu ve sürenin 2,6 saniyeyi geçmediğini kontrol eder.
- Siteye yalnızca kendi sayfasında mikrofon izni verilir (`Permissions-Policy: microphone=(self)`).

**Ayarlar:**
- `src/config/audio.js`
  - `AUDIO`: ses katmanlarının seviyesi, motor frekansları.
  - `HORN`: duyulma yarıçapı (40 m), spam sınırı, kayıt süresi.
- `src/config/garage.js`: renk listeleri ve parçalar. Her parçanın `unlock` alanı Aşama 9'daki ekonomi için hazır.
  Yeni jant, spoiler ya da korna kimliği eklersen sunucunun da öğrenmesi gerekir; Claude'a "garaja parça ekle" demen yeter.
- Metinler: `src/content.js` içinde `AUDIO_UI`, `GARAGE_UI`, `HORN_UI`.

## Yeni tasarım (Nova Edge) ve sade ekran

Arayüz senin imza tasarımın **Nova Edge**'in yapısına geçti; renkler Vice City'de kaldı.
Keskin köşeler, 1,5 px çizgiler, hafif eğik butonlar ve başlıkların altında fırça çizgisi var.
Başlıklar Cormorant Garamond, yazılar Inter, butonlar ve etiketler JetBrains Mono ile yazılıyor.

**Ekranda artık 6 şey var** (önceden 13):
- Sol üst: bölge adı · saat, altında radyo şeridi. Radyoya dokununca radyo paneli açılır.
- Sağ üst: menü (☰). Okunmamış mesaj varsa üstünde pembe sayı çıkar.
- Sağ üst: kare mini harita. Altındaki "● n" kaç kişinin şehirde olduğunu söyler.
- Altta: joystick, korna, fren ve gaz. Hız göstergesi sadece giderken görünür.
  55 km/s'in üstünde üst köşeler biraz soluklaşır, yol görünsün diye.

**Ekrandan kalkan butonlar nereye taşındı?**
- Çağrı cihazı: Menü → Çağrı cihazı. Okunmamış sayısı hem menü butonunda hem orada.
- Kamera (Şehir / Takip / Fotoğraf modu) ve ↺ ↻ döndürme: Menü → Kamera.
- Şehirde kimler var: Menü → Kimler şehirde ya da mini haritanın altındaki "● n".

**Pembe kuralı:** Bir ekranda en fazla bir pembe şey olur: o ekranın ana butonu.
Diğer butonlar beyaz çizgili ya da altı çizili yazıdır. Parıltı sadece başlıklarda ve ana butonda kaldı.

**Emojiler:** Menü, başlık ve butonlardaki emojiler kalktı; yerlerinde kısa, küçük harfli yazılar ve
→ ◉ ✕ gibi sade işaretler var. Şehirdeki işaretlerin, çağrı cihazının ve bildirimlerin emojileri duruyor.

**Asteroid:** Giriş ekranının sağ üst köşesinde ve Menü'de adının yanında küçük bir asteroid süzülür.
Dokununca pembe bir kılıç onu ikiye biçer. `yok edilen asteroid: n` sayacı o cihazda saklanır.
Telefonda "hareketi azalt" açıksa ya da Grafik: Düşük seçiliyse asteroid süzülmez.

**Hata ekranı:** Bağlantı koparsa "Bu bağlantı bir asteroid tarafından *yok edildi.*" ekranı çıkar.
Altında asıl sorun yazar. "tekrar dene →" butonu yeniden bağlanır.

**Değiştirmek istersen:**
- Renkler, çizgi kalınlığı, eğim açıları ve yazı tipleri: `src/styles/tokens.css`.
  Pembe (`--kivilcim`), zemin (`--zemin`), yazı rengi (`--murekkep`).
- Asteroid ve hata ekranı yazıları: `src/content.js` içinde `ASTEROID_UI` ve `ERROR_SCREEN`.
- Logo (Monoton) sadece şehir adında, VT323 sadece çağrı cihazı ekranında kullanılıyor.
  Şehirdeki tabelalar ve billboard'lar kendi 3D yazı tiplerini kullanmaya devam ediyor.

## Safehouse tasarımcısı — Aşama 7

**Menü → Safehouse'um → tasarla →** ile tasarımcı açılır. Şehir durur, kamera evine döner.
Beş sekme var: **Stil, Yapı, Renk & Neon, Bahçe, İç mekân.** Her değişiklik evde anında görünür.
- **geri al / ileri al** son 50 adımı geri getirir. **rastgele** baştan sona yeni bir ev çizer.
- **kaydet** tasarımı kaydeder (değişiklik yoksa soluk durur). Arkadaşların yeni evini birkaç saniyede görür.
  **vazgeç** ya da ✕ ile çıkarsan her şey kaydettiğin hâline döner.
- Yarışın ortasında tasarımcı açılmaz.

**Dış görünüş (Stil, Yapı, Renk & Neon):**
- 6 stil: Art Deco villa, Motel bungalovu, Penthouse kulesi, Sahil kulübesi, Garaj-loft, Karavan.
- **Yapı:** 1–4 kat; kat düzeni düz, basamaklı ya da kayık; 5 çatı (düz teras, çatı havuzu, kubbe, eğik çatı,
  helikopter pisti); 4 pencere tipi; ekler (balkon, sütunlar, garaj kapısı, dış merdiven, tente).
- **Renk & Neon:** 8 hazır palet ya da tek tek renk (ana, ikinci, vurgu, neon, tabela), istersen **Özel renk**.
  Neon yerleri (çatı kenarı, pencere çizgisi, köşe şeritleri, kapı) ve efekti (sabit, nabız, yanıp sön, gökkuşağı).
  **Tabela yazısı** en fazla 16 harf; küfür filtresinden geçer.

**Bahçe:** Evin önünden yola kadar uzanan bir ızgara. Üstteki **Ekle** listesinden obje seç:
palmiye, havuz, flamingo, şezlong, çit, posta kutusu, park yeri, bayrak ve **dev poster**.
- Haritada objeye dokun, parmağınla sürükle. Obje ızgaraya oturur; sığmayan yere gitmez.
  Oklarla da kaydırabilirsin. **döndür** ve **kaldır** seçili objeye uygulanır.
- En fazla 24 obje, 1 poster. Poster safehouse fotoğraflarından birini gösterir, o yüzden önce fotoğraf ekle.
- Stili değiştirince ev büyürse, evin içinde kalan bahçe objeleri kalkar.

**İç mekân:** Kamera odaya geçer. Oda 8×6 kare. Haritanın üst şeridi **arka duvar**, sol şeridi **yan duvar**.
- Yere konanlar: kanepe, atari makinesi, tüplü TV, kaset rafı, bitki, halı. Halı yerde ayrı durur, eşyalar üstüne konabilir.
- Duvara asılanlar: **neon yazı** (tabela yazını taşır, en fazla 2) ve **duvar fotoğrafı** (safehouse fotoğraflarından, en fazla 6).
  Duvar eşyası sadece kendi duvarında kayar; **Duvarı değiştir** onu öbür duvara taşır.
- En fazla 20 eşya. Kamerayı parmağınla çevirebilirsin.

**Başkasının evine girmek:** Arabayla bir arkadaşının evinin önüne git, çıkan **"… →"** butonuna bas.
Panelde **içeri gir →** var.
- İçeride odayı tek parmakla döndür, iki parmakla yakınlaş. **dışarı çık** seni şehre geri götürür.
- **beğen:** her eve haftada bir beğeni. Fikrini değiştirirsen **beğeniyi geri al**. Kendi evini beğenemezsin;
  kendi evinde bu haftaki beğeni sayını görürsün.

**Haftanın Evi:** Her **pazartesi 12:00**'de geçen haftanın en çok beğenilen evi seçilir.
- En az 1 beğeni gerekir; hiç beğeni yoksa o hafta kimse seçilmez.
- Eşitlikte o beğeni sayısına önce ulaşan ev kazanır.
- Kazanan ev bir hafta boyunca tepesinde dönen bir **taç** ve gökyüzüne uzanan altın bir ışık taşır.
- Çağrı cihazına bir sistem mesajı düşer, herkese bildirim gider (kazanana ayrı bir metin).
  Bildirimi istemeyen **Menü → Bildirimler**'de **Haftanın Evi**'ni kapatabilir.

**Kupa rafı:** Odanın arka duvarının üstünde durur, kimse düzenleyemez, sunucu sayar.
Pembe kupa Haftanın Evi, sarı kupa bahisli yarış zaferi, cyan kupa haftalık drift rekoru. Sayılar ziyaret panelinde de yazar.

**Grafik: Düşük** seçiliyse: neon efektleri sabit durur, bahçede sadece büyük objeler görünür, havuz dalgalanmaz,
odada ışık efekti olmaz ve taçtaki altın ışık kapanır. Taç yine görünür.

**Güvenlik (merak edene):**
- Tasarımı, bahçeyi ve odayı sunucu doğrular: sınır dışı ya da üst üste binen obje, fazla eşya, başkasının fotoğrafı reddedilir.
- Beğeniyi sunucu sayar: haftada ev başına bir tane, kendi evine yok. Haftanın Evi'ni yalnızca sunucudaki zamanlayıcı seçer;
  uygulamadan çağrılamaz.

**Ayarlar:**
- `src/config/safehouse.js`
  - `HOUSE_STYLES`, `HOUSE_ROOFS`, `HOUSE_WINDOWS`, `HOUSE_EXTRAS`, `HOUSE_PALETTES`, `HOUSE_COLORS`: dış görünüş parçaları.
  - `GARDEN_ITEMS` ve `GARDEN`: bahçe objeleri ve sınırlar. `ROOM_ITEMS` ve `ROOM`: oda eşyaları, oda boyu, kamera.
  - Her parçanın `unlock` alanı şimdilik boş; Aşama 8'de aura ile açılacak.
  - Sınırlar (24 obje, 20 eşya, kaç neon, kaç fotoğraf) sunucuda da yazılı. Değiştirmek için Claude'a "bahçe sınırını 30 yap" demen yeter.
- Metinler: `src/content.js` içinde `SAFEHOUSE_UI` (tasarımcı, bahçe, oda), `INTERIOR_UI` (ziyaret, beğeni, kupa rafı),
  `HOUSE_WEEK_LINES` (sohbetteki Haftanın Evi mesajı) ve `PUSH_TEXTS.ev` (bildirim). Bildirim metnini değiştirince
  Claude'a "push metinlerini güncelle" de; sunucudaki kopyanın da yenilenmesi gerekiyor.

## Performans ve grafik ayarı

Menü → ⚙️ Grafik ile dört seçenek var:

| Seçenek | Ne yapar |
|---|---|
| **Otomatik** (önerilen) | Telefonlar **Orta**, bilgisayarlar **Yüksek**, zayıf cihazlar **Düşük** başlar. Takılırsa önce çözünürlüğü adım adım kısar; yine yetmezse bir alt kademeye iner. |
| **Yüksek** | En keskin görüntü, kenar yumuşatma, butonlarda cam bulanıklığı, en çok palmiye ve trafik. |
| **Orta** | Çoğu telefon için dengeli; bulanıklık yok, biraz daha az detay. |
| **Düşük** | Pil dostu: tek kat çözünürlük, yarı palmiye, ışık havuzları yok, küçük zemin dokusu. |

Arka planda kendiliğinden olanlar:
- **Dinamik çözünürlük:** FPS 50'nin altına düşünce görüntü biraz yumuşar, akıcılık geri gelir; iyileşince yeniden keskinleşir.
- **Pil tasarrufu:** Araba duruyorsa ve ekrana dokunmuyorsan şehir saniyede 30 kare çizilir; bir panel açıkken 20. Sürmeye başlayınca hemen normale döner. Fotoğraf modunda sınır yoktur.
- **Hızlı açılış:** Giriş ekranındayken şehir kodu arka planda iner.

**Telefonunda ölçmek için:** Siteyi tarayıcıda `https://neon-sahil-eight.vercel.app/?perf=1` adresiyle bir kez aç.
Sağda yeşil bir kutu çıkar: FPS, (varsa) kare sınırı, grafik kademesi, çözünürlük, çizim
sayısı. Ayar cihazda hatırlanır; ana ekrandaki uygulamada da görünür. Kapatmak için `?perf=0`.
Boştayken "30 FPS (sınır 30)" görmen normaldir, pil tasarrufudur.

## Metinleri değiştirme (`src/content.js`)

Şehrin adı, ipuçları, DJ anonsları, boş ekran mesajları, yarış cümleleri ve suç örnekleri
tek dosyada: [`src/content.js`](src/content.js).

1. GitHub'da dosyayı aç → sağ üstteki ✏️ (kalem) simgesi.
2. Tırnak içindeki yazıları değiştir. Listeye yeni satır eklerken sonuna virgül koymayı unutma:
   ```js
   export const LOADING_TIPS = [
     "Mert'e saat sorma.",
     'Yeni ipucun buraya.',
   ];
   ```
   Metnin içinde `'` (kesme işareti) varsa dışını çift tırnakla yaz: `"Mert'e"`.
3. **Commit changes** → birkaç dakika içinde site güncellenir.

## Deploy nasıl işliyor?

```
sen / Claude → GitHub (main) → Vercel otomatik build alır → https://neon-sahil-eight.vercel.app
```

- Vercel her gönderimde `npm run build` çalıştırır, çıkan `dist/` klasörünü yayınlar.
- Build hata verirse eski sürüm yayında kalır. Vercel panelinde **Deployments** sekmesinden logları görebilirsin.
- Ortam değişkenleri (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) Vercel'de kayıtlı. İkisi de
  tarayıcıya gitmesi güvenli olan değerler; veriyi veritabanındaki RLS kuralları korur.
- Telefona kurulu uygulama, yeni sürümü bir sonraki açılışta kendiliğinden alır.

## Supabase projesi uykuya geçerse

Ücretsiz planda proje **7 gün hiç kullanılmazsa duraklatılır**. Belirtisi: uygulama "Bağlantı yok" der, giriş olmaz.

1. https://supabase.com/dashboard → **neon-sahil** projesine tıkla.
2. **Restore project** düğmesine bas. Birkaç dakika sürer; veriler kaybolmaz.

## iPhone'da ana ekrana ekleme

1. Linki **Safari**'de aç. Instagram veya WhatsApp içinde açıldıysa sağ üstten "Safari'de aç" de.
2. Alttaki **Paylaş** düğmesine dokun (kare ve yukarı ok).
3. Listeyi kaydır, **Ana Ekrana Ekle**'yi seç, sağ üstte **Ekle**'ye dokun.
4. Ana ekrandaki **Neon Sahil** ikonundan aç ve bir kez daha giriş yap.
   (iPhone, Safari ile ana ekran uygulamasının oturumlarını ayrı tutar.)

Android'de Chrome'da açınca uygulama **Uygulamayı kur** düğmesi gösterir.
Görünmezse ⋮ menüsünden **Uygulamayı yükle**'yi seç.

## Bildirimleri açma

Uygulamayı kurduktan sonra **Menü → 🔔 Bildirimler → Çağrı cihazını aç**. Ayrıntılar yukarıdaki *Bildirimler (push)* bölümünde.
iPhone'da bildirimler **sadece ana ekrana eklenmiş** uygulamada çalışır (iOS 16.4+).

---

## Kodlamayı öğrenenler için: proje yapısı

```
index.html              Tek sayfa; her şey JavaScript ile çiziliyor
src/main.js             Açılış akışı: davet linki mi? giriş var mı? üye mi? → doğru ekran
src/content.js          Bütün metinler
src/lib/                Yardımcılar
  supabase.js           Supabase bağlantısı
  dom.js                el() → güvenli HTML öğesi üretir (kullanıcı metni asla HTML olarak basılmaz)
  api.js                Veritabanı çağrıları
  image.js              Görseli tarayıcıda küçültüp WebP'ye çevirir
  storage.js            Gizli dosyalar için imzalı linkler
src/ui/                 Ekranlar ve paneller (giriş, kurulum, açılış ekranı, HUD, mini harita)
  panels/               Görev, suç, safehouse, billboard, radyo, harita, grafik panelleri
src/city/               3D şehir (Three.js): harita yerleşimi, binalar, trafik, safehouse'lar, işaretler
src/game/               Motor, araba fiziği, dokunmatik kontroller, çevrimiçi senkron
  camera.js             Kamera modları: şehir (döner izometrik), takip, fotoğraf
  gestures.js           İki parmak döndürme, sıkıştırma, çift dokunma; fotoğrafta kamera çevirme
  seethrough.js         Arabanın önündeki binaları saydamlaştıran shader eki
  postfx.js             Fotoğraf filtreleri (VHS, gün batımı, neon, S/B)
src/city/facing.js      Tabela ve billboard'ları kameraya döndürür
src/ui/photo.js         Fotoğraf modu ekranı (çek, kaydet, paylaş, billboard'a as)
src/config/race.js      Pistler, yarış ve drift ayarları
src/race/               Yarış motoru: kapılar, tur zamanlama, hayalet araba, drift puanı, veritabanı çağrıları
src/ui/race-hud.js      Yarış göstergesi, geri sayım, drift sayacı, sonuç ekranı
src/ui/panels/races.js  Yarışlar paneli (pistler, bahisli yarışlar, drift tablosu)
src/config/graphics.js  Grafik kademeleri (Düşük/Orta/Yüksek), dinamik çözünürlük eşikleri
src/ui/perf-meter.js    ?perf=1 performans göstergesi
src/ui/asteroid.js      Asteroid easter egg'i (giriş, menü, hata ekranı)
src/audio/              Sesler (Web Audio, hepsi sentez): motor/lastik/çarpma/ortam, hazır kornalar, korna kaydı ve korna bankası
src/config/audio.js     Ses seviyeleri, korna yarıçapı, spam sınırı, kayıt süresi
src/config/garage.js    Garaj renkleri ve parçaları (jant, spoiler, korna)
src/garage/             Tasarım doğrulama ve kaydetme
src/ui/panels/garage.js Garaj ekranı (canlı önizleme + korna kaydı)
src/ui/panels/sound.js  Ses ayarı paneli
docs/yol-haritasi.md    Aşama 3–10 yol haritası (planların kaynağı)
docs/tasarim/nova-edge/ Nova Edge imza tasarım sistemi (ileride arayüze uygulanacak)
handoff.md              Oturum devri: hedef, durum, dosyalar, değişenler, başarısızlar, sıradaki adım
src/config/car.js       Araba ve kamera ayarları (hız, drift, tutuş…) — oynayıp deneyebilirsin
src/config/chat.js      Çağrı cihazı ayarları
src/config/push.js      Bildirim ayarları (VAPID açık anahtarı, olay listesi)
src/push/client.js      Bildirim izni, abonelik, cihazlar, ikon rozeti
supabase/functions/push-gonder/  Bildirimleri şifreleyip gönderen sunucu fonksiyonu
src/chat/data.js        Sohbet verisi: mesajlar, tepkiler, okundu, "yazıyor…" (Realtime)
src/ui/pager/           Çağrı cihazı ekranı (liste, sohbet, yazma kutusu)
public/splash/          iPhone açılış görselleri (npm run icons ile üretilir)
src/sw.js               Service worker: çevrimdışı açılış + bildirimler
src/styles/             CSS (mobil öncelikli)
src/styles/tokens.css   Nova Edge tasarım değerleri: renk, yazı tipi, çizgi, eğim
public/icons/           Uygulama ikonları (scripts/make-icons.mjs ile koddan üretildi)
supabase/migrations/    Veritabanı tabloları ve güvenlik kuralları (SQL)
supabase/functions/     Sunucu kodu (Edge Functions)
```

### Güvenlik nasıl çalışıyor?

- Bir kişi `profiles` tablosunda satırı varsa **üyedir**. Bu satır sadece geçerli bir davetle oluşur.
- Her tabloda **RLS** (satır güvenliği) açık: "sadece üyeler okuyabilir" kuralı veritabanının içinde.
  Uygulamada hata olsa bile veritabanı yabancıya veri vermez.
- Davet token'ının kendisi saklanmaz, sadece **SHA-256 özeti** saklanır. Veritabanı sızsa bile linkler çalınamaz.
- Yetkili işlemler (davet oluşturma, üye çıkarma) API'ye kapalı `private` şemasındaki fonksiyonlarda;
  her biri önce "yönetici misin?" diye bakar.
- Gizli anahtarlar (service_role / secret) **hiçbir zaman** bu repoda ya da tarayıcıda değil;
  sadece Supabase Edge Function ortamında.

### Bilgisayarda çalıştırma

```bash
npm install
cp .env.example .env   # içine Supabase adresini ve publishable anahtarı yaz
npm run dev
```
