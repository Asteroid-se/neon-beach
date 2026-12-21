# handoff.md — Oturum devri

> Her iş bitiminde güncellenir. Yeni bir oturum (ya da sohbet özetlendiğinde) önce bu
> dosyayı, sonra `docs/yol-haritasi.md` ve `README.md`'yi okumalı.
> Son güncelleme: 2026-12-21 (Nova Edge tasarımı bitti)

## 01 HEDEF
Arkadaş grubunun 80'ler neon, izometrik 2.5D şehir PWA'sı "Neon Sahil"i yol haritasındaki
aşamalarla (`docs/yol-haritasi.md`, Aşama 3 → 10) tamamlamak. Her seferinde tek aşama:
önce plan → kullanıcı onayı → kod → deploy → security advisor temiz → README rehberi →
test listesi → bu dosyayı güncelle.

Sıra: Optimizasyon (bitti) → Aşama 6 (bitti) → Nova Edge imza tasarımı (bitti, 2026-12-21)
→ **SIRADA: yol haritasında Aşama 7** (plan yaz, onay bekle).

## 02 ŞU ANKİ DURUM
- Aşama 1–6 + Nova Edge tasarımı canlıda: https://neon-sahil-eight.vercel.app
  - Son kod deploy'u `dpl_FWnVX3spbsLor9PhdqVytvmJo1bo` READY (commit `e8a8c6e`, N4). README/handoff commit'i ayrıca deploy olur.
- Nova Edge dört parça, her biri ayrı commit + deploy: N1 `6b73781`, N2 `089d60a`, N3 `3d2a1c1`, N4 `e8a8c6e`.
- Kullanıcı kararları (değiştirme, sorulmadan):
  - Vurgu = neon pembe `#ff3cac`; **pembe kuralı**: ekranda en fazla bir pembe şey (ana buton). Diğer butonlar `.btn-cyan` (beyaz çizgi) ya da `.btn-ghost` (altı çizili).
  - Parıltı sadece başlıklarda ve ana butonda. Şehir üstündeki yazılar düz zemin kutusunda.
  - Menü/başlık/buton emojileri kalktı (→ ◉ ✕ ▶ ↩ kullan). Şehirdeki işaret emojileri, çağrı cihazı ve PUSH_TEXTS emojileri kalıyor.
  - Pedallar ve joystick yuvarlak; diğer her şey köşeli.
  - Monoton sadece şehir adı; VT323 sadece çağrı cihazı ekranı; Righteous/Chakra Petch sadece 3D tuval (tabela, billboard, plaka, harita).
- Testler (geliştirme ortamı, swiftshader):
  - 390×844 ve 844×390, gece (`?saat=21`) ve gündüz (`?saat=12`): HUD, menü, yarış, aranıyor, görev, bildirim, radyo, garaj, kamera, profil, ses, giriş, hata ekranı. Konsol hatası yok.
  - Asteroid: sayaç artıyor, yenilemede korunuyor (`ns_asteroid`), giriş kartıyla çakışmıyor.
  - Hata ekranı: giriş sonrası REST istekleri kesilince çıkıyor, "tekrar dene →" var.
- Canlı duman testi geçti: fontlar (Monoton, Cormorant, Inter, JetBrains) yükleniyor, giriş asteroidi çalışıyor, HUD'da eski çağrı cihazı butonu yok, menüde asteroid var, Yarışlar panelinde pembe buton sayısı doğru, konsol hatası yok.
- Supabase güvenlik raporu değişmedi: bilinen 4 INFO (private tablolar, bilerek politikasız) + sızdırılmış şifre WARN'ı (Pro özelliği). DB değişikliği yok.
- Test üyesi "Test Bir" ve davet satırı **silindi**. Tek üye `mustafa`. `private.invites`'ta kalan 2 satır önceden vardı, dokunulmadı.
- Geliştirme sunucusu kapatıldı.
- Kullanıcının elle yapacakları hâlâ açık:
  - Telefonda bildirimleri yeniden açmak.
  - GitHub reposunu private yapmak.
  - Aşama 6'yı ve yeni tasarımı gerçek telefonda denemek.

## 03 İLGİLİ DOSYALAR
- Yol haritası: `docs/yol-haritasi.md` (kaynak bu). Kullanım rehberi: `README.md` ("Yeni tasarım (Nova Edge) ve sade ekran", "Ses, garaj ve kişisel korna — Aşama 6").
- Kullanıcının imza tasarım sistemi: `docs/tasarim/nova-edge/` (README + tokens.css). Asteroid ve "YokEdilenSayfa" bileşenleri oradan uyarlandı.
- Claude izinleri: `.claude/settings.json` (Supabase MCP öneki `mcp__Supabase__`).
- Nova Edge:
  - `src/styles/tokens.css`: tüm tasarım değerleri (`--zemin`, `--murekkep`, `--kul`, `--cizgi`, `--kivilcim`, eğimler, `--firca`). Eski adlar (`--pink`, `--cyan`, `--font-head` …) burada takma ad olarak duruyor.
  - `src/main.js`: @fontsource importları (Cormorant 500 + italik, Inter 400/500, JetBrains Mono 400) ve `renderError` ("yok edildi" ekranı).
  - `src/styles/base.css`: `.btn` (pembe, eğik, küçük harf), `.btn-cyan`, `.btn-ghost`, `.card`, `.etiket`, `.firca`.
  - `src/styles/ui.css`: panel, liste, menü, asteroid ve hata ekranı stilleri.
  - `src/styles/city.css`: sade HUD, paneller, garaj, fotoğraf modu, açılış ekranı.
  - `src/styles/race.css`: yarış göstergesi, geri sayım, drift, sonuç ve yarış paneli.
  - `src/styles/pager.css`: çağrı cihazı (hafif dokunuş: köşeler 4–6 px, marka yazısı mono) ve bildirim paneli.
  - `src/ui/hud.js`: 6 öğeli HUD, Menü (→ ikonları, okunmamış sayısı, "Kimler şehirde", "Kamera"), kamera sayfası.
  - `src/ui/sheet.js`: `openSheet` baştaki emojiyi siler.
  - `src/ui/asteroid.js`: `asteroidEgg({ className })` → `ast-kose` (giriş), `ast-menu` (menü), `ast-damga` (hata ekranı).
  - Metinler: `src/content.js` → `ASTEROID_UI`, `ERROR_SCREEN` (+ emojisiz `RACE_UI`, `PHOTO_UI`, `NOTIFY`, `AUDIO_UI`, `GARAGE_UI`, `HORN_UI`).
- Aşama 6 dosyaları: `src/audio/*`, `src/garage/*`, `src/config/audio.js`, `src/config/garage.js`, `src/city/car-model.js`, `src/ui/panels/garage.js`, `src/ui/panels/sound.js`, migration `20261219100000_asama6_garaj_korna.sql`.
- Test betikleri (repoda değil, scratchpad): `n1city.mjs` (env W, H, PFX, SAAT, PANELS="Etiket:dosya,..."), `n1login.mjs`, `n4.mjs` (asteroid + hata ekranı), `n4live.mjs` (canlı), `s6.mjs`, `sec6.mjs`.
  Yeni test kullanıcısı için davet: `private.invites`'a `private.hash_token(token)` ile satır eklenip `davet-kabul` çağrılır. İş bitince kullanıcı, davet satırı ve storage silinir.

## 04 NELER DEĞİŞTİ
Nova Edge (2026-12-21):
- **N1 Temel:** yeni renk/çizgi/eğim değişkenleri, yerel yazı tipleri, eğik butonlar (basınca +1,5° ve %105, pembe dolgu), fırça çizgili başlıklar, köşesiz kart/panel/girdi. Yatay ekranda giriş kartının üstü kesilmesin diye `.screen` üstten hizalanıyor.
- **N2 Sade HUD:** ekranda 13 yerine 6 öğe. Çağrı cihazı, kamera ve çevrimiçi listesi menüye taşındı; menü butonunda okunmamış sayısı. Hız göstergesi dururken gizli; 55 km/s üstünde üst köşeler soluklaşıyor. Radyo tek dokunuşluk şerit. Kare mini harita.
- **N3 Ekranlar:** paneller, sekmeler (alt çizgili mono), çipler, yarış kartları (sol kenarda pist rengi), garaj (kare renk kutuları, Kaydet ana buton), fotoğraf modu, açılış ekranı, bildirim anahtarları köşeli. Başlık ve butonlardan emojiler kalktı. Liste içi butonlar ikincil.
- **N4:** asteroid easter egg (giriş sağ üst, menüde isim kartı), "Bu bağlantı bir asteroid tarafından *yok edildi.*" hata ekranı, tüm butonlar küçük harf, çağrı cihazına hafif dokunuş. Hareketi azalt açıksa ya da Grafik: Düşük'te asteroid süzülmez.
- DB değişikliği yok.

## 05 BAŞARISIZ + NEDENİ
*Yanlış varsayım: elendi* — aynı hataya tekrar düşmemek için.
- **"Yol haritası sohbet kaydında kalır"** → yanlış. Uzun sohbet özetlenince metin kayboldu. Çözüm: `docs/yol-haritasi.md` + bu dosya.
- **"Supabase araçları `mcp__claude_ai_Supabase__` adıyla görünür"** → yanlış; gerçek önek `mcp__Supabase__`.
- **"`execute_sql` içinde `begin … rollback` geri alır"** → yanlış; her ifade kalıcı. Test verisini gerçek tablolara yazma; yazarsan hemen sil.
- **"GitHub reposunu proxy üzerinden private yapabilirim"** → yanlış; kullanıcı elle yapmalı.
- **"Headless Chromium push aboneliği alır"** → yanlış; sahte FCM uç noktasıyla test edilir.
- **"swiftshader FPS'i gerçek telefonu gösterir"** → yanlış; gerçek FPS için telefonda `?perf=1`.
- **"`hardwareConcurrency ≤ 4` zayıf telefonu ayırır"** → yanlış; dokunmatik cihaz → Orta.
- **"Kare sınırı panel açılıp kapanınca bir kez ayarlanır"** → yanlış; her karede hesaplanıyor.
- **"Yüksek'e özel CSS kuralı sadece blur ekler"** → özgüllük durum kurallarını eziyordu; yüksek kurallarında yalnız blur var.
- **"Canlı sitede `window.__city` ile test edilir"** → yanlış; sadece geliştirmede var. Canlıda DOM testi.
- **"apply_migration ilk denemede uygulanır"** → ilk deneme "Migration was declined" döndü.
  Tekrar denenmedi, kullanıcıya soruldu; onaydan sonra uygulandı. Reddedilirse sor, tekrar etme.
- **"Kaydet butonu her seçimde render ile güncellenir"** → plaka yazarken render çağrılmadığı için buton pasif kalıyordu;
  artık her önizlemede (`preview()`) güncelleniyor.
- **"Kayıt yapan kişi Kaydet'e de basar"** → basmayıp ✕ ile çıkınca korna seçimi eski hazır kornada kalıyordu;
  "Bunu kullan" seçimi de kaydediyor.
- **"Gece arabanın rengi görünür"** → Lambert + gece ışığında gövde koyu lacivertti; garajda renk seçimi anlamsızdı. Emissive eklendi.
- **"Testte aynı tasarımı tekrar kaydetmek"** → değişiklik yoksa Kaydet bilerek pasif; test her koşuda farklı renk seçiyor.
- **"pointerdown iOS'ta sesi açar"** → yanlış; iOS yalnız touchend/click'i kullanıcı izni sayar. Kilit `pointerup/touchend/click/keydown`'da.
- **"Playwright dönen asteroide normal tıklar"** → yanlış; sürekli dönen öğe hiç "sabit" olmadığı için tıklama bekleyip zaman aşımına düşer. Testte `click({ force: true })`.
- **"Mobil test bağlamı doğrudan giriş ekranını açar"** → yanlış; dokunmatik cihazda önce kurulum ekranı gelir. Testte `localStorage ns_install_seen=1`.
- **"Sahte oturum belirteciyle hata ekranı çıkar"** → yanlış; bozuk belirteç oturumsuz sayılıp girişe döner. Hata ekranı için gerçek giriş + `**/rest/v1/**` isteklerini kesmek gerekiyor.
- **"Buton yazılarını tek tek küçük harfe çevirmek gerekir"** → gerek yok; `.btn { text-transform: lowercase }` ve `<html lang="tr">` ile I/İ doğru küçülür. Metinler content.js'de okunur hâlde kalır.
- **"Emojiyi sadece content.js'den silmek yeter"** → panel başlıklarının çoğu JS dosyalarında yazılıydı; ayrıca `openSheet` baştaki emojiyi güvenlik ağı olarak siliyor.


## 06 SIRADAKİ ADIM
1. Kullanıcı yeni tasarımı ve Aşama 6'yı telefonda dener (test listesi sohbette).
   - Ekranda bir şey sıkışık ya da okunmuyorsa ekran görüntüsü ister; düzeltme `tokens.css` ya da ilgili CSS'te.
2. **Aşama 7:** planı `docs/yol-haritasi.md`'den al. Kısa plan (tablolar, RLS, dosyalar, riskler) yaz ve **onay bekle**.
   - Yeni arayüz parçaları Nova Edge kurallarına uymalı: köşesiz, 1,5 px çizgi, tek pembe ana buton, emojisiz buton/başlık, metinler `content.js`'de.
3. Aşama sonunda: deploy, advisor, README rehberi, test listesi, bu dosya.
