# Nova Edge

Mustafa'nın, yani Nova Edge'in ve Asteroid Destroyer'ın kişisel tasarım sistemi. Amaç basit: bir projeye bakan herkes "bunu kesinlikle Nova Edge yapmış" desin.

> Dışarıdan sessiz ve zarif, içeride bir tetik. Sayfanın %95'i mürekkep ve kâğıt, kalan %5'i turuncu bir patlama.

## Üç cümlede kimlik

- **Mürekkep:** Krem kâğıt ya da mürekkep siyahı zemin, gravür ve fırça hissi, keskin köşeler.
- **Kıvılcım:** Turuncu (`kivilcim`) az kullanılır, sadece patlama anlarında ortaya çıkar.
- **Mizah:** Bir şey söylemeden güldürmek. Eğik duran butonlar, patlatılabilen asteroidler, espritüel hata sayfaları.

## Kurallar

1. **Turuncu kuralı:** Ekranda aynı anda en fazla bir turuncu şey olur. Bu logodaki kılıç, hover anındaki buton ya da tek bir vurgulu kelime olabilir. İki turuncu öğe yan yana gelirse biri mürekkebe döner.
2. **Köşe yok:** Butonlar, kartlar ve inputlar `radius-0` kullanır. Yuvarlaklık sadece kraterler, parçacıklar ve avatar kırpması için (`radius-krater`).
3. **Gölge yok:** Derinlik `zemin-2` yüzeyiyle ve 1.5px mürekkep kenarlarla verilir. Gradyan ve neon parlama da yok.
4. **Hafif yamukluk:** Butonlar ve etiketler `egim-durgun` (-1.5°) ile durur. Üzerine gelince `egim-hover` (+1.5°) ile ters tarafa yatıp %5 büyür. Başlıklar ve gövde metni düz durur; yamukluk sadece küçük, oyuncu öğelerde olur.
5. **Fırça, cetvel değil:** Alt çizgiler ve ayırıcılar el çizimi bir SVG path ile çizilir (bkz. Fırça çizgisi). İnce, düzgün çerçeve kullanma.
6. **Her projede bir asteroid:** Her projenin bir köşesinde Asteroid easter egg'i bulunur.

## Renkler

| Token | Açık (Kâğıt) | Koyu (Mürekkep) | Ne için |
|---|---|---|---|
| `zemin` | #f3eee3 | #141210 | Sayfa |
| `zemin-2` | #eae3d4 | #1e1b18 | Kartlar |
| `murekkep` | #141210 | #f3eee3 | Metin, kenarlar |
| `kul` | #6b655c | #9a948a | İkincil metin |
| `cizgi` | #cfc7b7 | #3a3530 | Ayırıcılar |
| `kivilcim` | #e8590c | #e8590c | Tek turuncu |
| `kivilcim-metin` | #b8430a | #f07a35 | Turuncu metin |
| `kivilcim-uzeri` | #141210 | #141210 | Turuncu üstü metin |

Turuncunun üstüne krem değil **mürekkep** yazılır (5.2:1). `kivilcim` krem zeminde metin olarak okunmaz (3.1:1); turuncu bir kelime gerekiyorsa `kivilcim-metin` kullan.

## Tipografi

Üç aile kullanılır, üçü de Google Fonts'tan yüklenir:

```html
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
```

- **Cormorant Garamond** (`display`): Başlıklar. Gravür ve kitap havası verir. Başlıkta tek bir kelime italik olur (`vurgu`) ve altına fırça çizgisi gelir.
- **Inter** (`sans`): Gövde metni. Sade ve okunaklı, dikkat çekmez.
- **JetBrains Mono** (`mono`): Butonlar, etiketler, yollar (`~/proje_01`), sayaçlar. Terminal ve ricing tarafını taşır. Logo altındaki isim `wordmark` stilinde, geniş harf aralığıyla yazılır: `NOVA EDGE`.

Başlık ile gövde arasındaki zıtlık kasıtlıdır: logo sert ve geometrik, başlıklar zarif, etiketler teknik.

## Logo

Logo Mustafa'nın kendi tasarımıdır. N'nin sağ ayağı ile E'nin sırtı tek bir kılıçtan oluşur; "Edge" bir bıçak ağzıdır. Asteroid versiyonunda harfler asteroid şeklinde bir taşın üstüne oturur ve kılıç turuncudur.

| Dosya | Ne zaman |
|---|---|
| `ne-asteroid-acik.svg` | Krem/açık zemin, 48px ve üstü |
| `ne-asteroid-koyu.svg` | Siyah/koyu zemin, 48px ve üstü (taş kremleşir) |
| `ne-asteroid-kucuk.svg` | 48px altı: favicon, sekme ikonu. Kraterler yok, kılıç kalın |
| `ne-orijinal-acik.png`, `ne-orijinal-koyu.png` | Orijinal kare logo, referans |

- Kılıç **her zaman** turuncudur. Logodaki turuncu, o ekranın tek turuncusu sayılır.
- Logoyu döndürme, gölge ekleme, renklerini değiştirme. Taşı daireye ya da kareye kırpma; GitHub avatarı gibi daire kırpmalarda taş zaten dairenin içine sığar.
- İsim gerekiyorsa logonun altına `wordmark` stilinde `NOVA EDGE` yaz.
- Not: Asteroid versiyonundaki harfler orijinal PNG'den yaklaşık olarak çizildi. Orijinal SVG gelince bu dosyalar güncellenecek.

## Fırça çizgisi

Vurgulu kelimenin ve bölüm başlıklarının altında kullanılır:

```html
<svg width="120" height="10" viewBox="0 0 120 10" aria-hidden="true">
  <path d="M2 6 C 30 2, 60 9, 118 3" stroke="var(--murekkep)" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>
```

Genişliği kelimeye göre değiştir ama eğriyi koru; düz bir çizgi çekme.

## Ses tonu ve mizah

Nova Edge konuşmadan güldürür. Metinler kısa, kuru ve hafif absürt olur; ünlem işareti ve emoji kullanılmaz.

| Yerine | Şunu yaz |
|---|---|
| "Sayfa bulunamadı" | "Bu sayfa bir asteroid tarafından yok edildi." |
| "Yükleniyor..." | "Asteroid yörüngeye giriyor…" |
| "Bir hata oluştu" | "Bir şeyler patladı. Bu sefer biz yapmadık." |
| "Gönder" | "Ateşle →" |
| "Başarıyla kaydedildi!" | "Kaydedildi. Asteroidler güvende." |

Espri, işin önüne geçmez: hata mesajı ne olduğunu ve ne yapılacağını yine söyler.

## Easter egg'ler

- **Asteroid:** Her projede bir köşede süzülen küçük bir asteroid. Tıklayınca turuncu kılıç onu ikiye biçer ve turuncu parçacıklar saçılır. Alt köşede `yok edilen asteroid: n` sayacı tutulur. Bkz. `Asteroid` bileşeni.
- **404:** Asteroid tarafından yok edilmiş sayfa. Bkz. `YokEdilenSayfa`.
- **Yükleme:** Dönen bir asteroid ve "Asteroid yörüngeye giriyor…".

## Hareket

- Hover geçişleri 200ms, ease-out.
- Kılıç vuruşu 120ms, parçalanma ve parçacıklar 600ms.
- Asteroid süzülmesi 6s, sonsuz, doğrusal.
- `prefers-reduced-motion` açıksa süzülme ve parçacıklar kapanır; kılıç vuruşu anlık olur.

## Claude Code ile kullanmak

Yeni bir projeye başlarken Claude Code'a şunu söyle:

> Nova Edge tasarım sistemini kullan: README'yi oku, tokens.json'daki renkleri ve fontları CSS değişkeni olarak tanımla. Turuncu kuralına uy, köşe ve gölge kullanma, butonlar eğik dursun, projenin bir köşesine Asteroid easter egg'ini ekle ve 404 sayfasını YokEdilenSayfa'ya göre yap.
