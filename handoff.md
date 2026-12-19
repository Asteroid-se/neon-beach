# handoff.md — Oturum devri

> Her iş bitiminde güncellenir. Yeni bir oturum (ya da sohbet özetlendiğinde) önce bu
> dosyayı, sonra `docs/yol-haritasi.md` ve `README.md`'yi okumalı.
> Son güncelleme: 2026-12-19 (Aşama 6 bitti)

## 01 HEDEF
Arkadaş grubunun 80'ler neon, izometrik 2.5D şehir PWA'sı "Neon Sahil"i yol haritasındaki
aşamalarla (`docs/yol-haritasi.md`, Aşama 3 → 10) tamamlamak. Her seferinde tek aşama:
önce plan → kullanıcı onayı → kod → deploy → security advisor temiz → README rehberi →
test listesi → bu dosyayı güncelle.

Sıra (kullanıcı onayladı, 2026-12-19): Optimizasyon (bitti) → Aşama 6 (bitti) →
**SONRA: Nova Edge imza tasarımı** (ayrı plan + onay; yapı Nova Edge'e benzer, renkler Vice City kalır)
→ yol haritasında Aşama 7.

## 02 ŞU ANKİ DURUM
- Aşama 1–6 canlıda: https://neon-sahil-eight.vercel.app
  - Aşama 6 deploy'u `dpl_8B7dqrAsnS2UE3KcDiWmSavuQtqZ` READY (commit `2c93ba1`). README/handoff commit'i de ayrıca deploy olur.
- Canlı duman testi geçti: `Permissions-Policy: microphone=(self)`, dokunuşla ses `running`,
  korna butonu 52×52, Menü'de Garaj ve Ses var, garajın korna sekmesi açılıyor, konsol hatası yok.
- Geliştirme ortamındaki 2 kullanıcılı test (`s6.mjs`) 390×844 ve 844×390'da tamamen geçti.
  Kapsadığı adımlar:
  - Dokunuşla ses açılıyor.
  - A kornaya basınca B duyuyor (12 m), 80 m'de duymuyor.
  - Spam sınırı çalışıyor: art arda 3 basış → `[true,false,false]`.
  - Ses ayarı localStorage'a yazılıyor.
  - Garaj: renk, neon, jant, spoiler ve plaka seçimi; kaydet → B, A'nın yeni tasarımını canlı görüyor.
  - Küfürlü plaka reddediliyor.
  - Sahte mikrofonla kayıt, "Bunu kullan" → B, A'nın 2,38 sn'lik kaydını çalıyor.
- Sunucu kuralları testi (`sec6.mjs`) 23/23 geçti. Kapsadığı kurallar:
  - Tasarım doğrulaması, plaka uzunluğu, HTML ve küfür, doğrudan insert reddi.
  - Bucket: başka klasör, 200 KB üstü ve yanlış tür reddediliyor.
  - `horn_save`: olmayan dosya, uzun süre ve başkasının yolu reddediliyor.
- Supabase güvenlik raporu: değişmedi; yalnız bilinen 4 INFO (private tablolar) ve sızdırılmış şifre WARN'ı (Pro özelliği) var.
  Performans: 2 kullanılmayan index INFO.
- Test üyeleri **silindi**: "Test Bir", "Test İki", davet satırları, kornalar klasöründeki dosya.
  Veritabanında tek üye `mustafa` var; car_designs/horns/kornalar boş.
- Kullanıcının elle yapacakları hâlâ açık:
  - Telefonda bildirimleri yeniden açmak.
  - GitHub reposunu private yapmak.
  - Aşama 6'yı gerçek telefonda denemek (özellikle iPhone mikrofon ve ses).

## 03 İLGİLİ DOSYALAR
- Yol haritası: `docs/yol-haritasi.md` (kaynak bu). Kullanım rehberi: `README.md` ("Ses, garaj ve kişisel korna — Aşama 6").
- Claude izinleri: `.claude/settings.json` (Supabase MCP öneki bu oturumda `mcp__Supabase__`).
- Aşama 6:
  - DB: `supabase/migrations/20261219100000_asama6_garaj_korna.sql`
    - `car_designs`, `horns`, bucket `kornalar`.
    - `private.garage_save`, `horn_save`, `horn_delete` ve public sarmalayıcıları.
  - Ses: `src/audio/core.js` (bağlam, kilit açma, ayarlar `ns_audio`, arka planda durdurma)
    - `src/audio/city-sounds.js`: motor, lastik, çarpma, neon, dalga, `setRain()` (Aşama 10 için hazır).
    - `src/audio/horns.js`: 5 hazır korna.
    - `src/audio/horn-bank.js`: önceden yükleme, Cache Storage `ns-horns-v1`, çözülemezse hazır kornaya düşer.
    - `src/audio/recorder.js`: MediaRecorder.
  - Garaj:
    - `src/config/garage.js`: listeler SQL ile aynı olmalı.
    - `src/garage/design.js`, `src/garage/data.js`.
    - `src/city/car-model.js`: `makeCar(design)`, `applyDesign`, `setShowroom`, `disposeCar`.
    - `src/ui/panels/garage.js`.
    - `src/game/camera.js`: `showroom()`.
  - Şehir: `src/city/index.js` (`designFor`, `syncDesigns`, `hearHorn`, `honk`, `previewDesign`), `src/city/data.js` (`car_designs`, `horns` yükleyicileri).
  - `src/game/multiplayer.js`: `korna` yayını, `sendHorn`, `retrack`.
  - Arayüz:
    - `src/ui/hud.js`: 📯 butonu, Menü → Garaj/Ses.
    - `src/ui/panels/sound.js`.
    - `src/styles/city.css`: `.hud-horn`, `.garage`, `.snd-*`.
  - Metinler: `src/content.js` → `AUDIO_UI`, `GARAGE_UI`, `HORN_UI`, yeni `ERRORS`. Ayar: `src/config/audio.js`.
- Kullanıcının imza tasarım sistemi: `docs/tasarim/nova-edge/` (README + tokens.css).
- Test betikleri (repoda değil, scratchpad): `s6.mjs` (2 kullanıcı, DEV), `s6live.mjs` (canlı DOM), `sec6.mjs` (RPC/bucket),
  `signup2.mjs`, `cleanup6.mjs`. Yeni test kullanıcısı için davet: `private.invites`'a `private.hash_token(token)` ile satır
  eklenip `davet-kabul` fonksiyonu çağrılır. İş bitince kullanıcı, davet satırı ve storage silinir.

## 04 NELER DEĞİŞTİ
Aşama 6 (commit `afeb5f7` … `2c93ba1` + README/handoff):
- **DB** `asama6_garaj_korna` uygulandı:
  - Tasarım ≤2 KB, anahtar listesi sabit, tipler kontrol ediliyor.
  - Plaka 1–9 karakter, `clean_text` ile süzülüyor.
  - Kaydedince `profiles.color` = gövde rengi.
  - Korna yolu `<uid>/<zaman>.(m4a|aac|webm|ogg)`, dosya var olmalı, ≤200 KB, 200–2600 ms.
  - Realtime yayınına iki tablo eklendi.
- **Ses:** Web Audio sentezi, ses dosyası yok.
  - Açılış dokunuşunda `pointerup/touchend/click` ile kilit açılıyor (iOS dokunuşun bitişini ister).
  - `navigator.audioSession.type='ambient'`: Spotify'la karışır, sessiz anahtarına uyar.
  - Sekme gizlenince `suspend` oluyor; şehir durursa (tam ekran sohbet) 400 ms sonra sesler kısılıyor.
  - Parametreler ~20/sn güncelleniyor.
- **Garaj:** ikinci 3D bağlam yok; şehir donuyor ve kamera `showroom` yörüngesine geçiyor.
  - `setViewOffset` arabayı panelin dışında kalan alana kaydırıyor.
  - 30 FPS sınırı ('garaj').
  - Arabada emissive (gece rengi okunsun: normal 0,16, garajda 0,42; ışık eklemek tüm shader'ları yeniden derletirdi).
  - Jant/spoiler birleşik geometri olarak (bileşim başına) önbellekte; plaka araba başına canvas dokusu.
  - Uzak arabalar yeniden kurulmadan `applyDesign` ile güncelleniyor; ayrılan arabanın kaynakları `disposeCar` ile bırakılıyor.
- **Korna:** gönderende 1,5 sn sınır, alıcıda gönderen başına 1,4 sn.
  - Yalnız presence'taki göndericiden kabul ediliyor.
  - Mesafe alıcının gördüğü konumdan hesaplanıyor; ses 40 m'de kısılıyor.
  - Kayıt sonrası "Bunu kullan" korna seçimini de kalıcı olarak "kendi" yapıyor.
- `vercel.json` `microphone=(self)`. Yarış hayaletinde plaka yok.
- Paket boyutu (gzip): index 72,5 KB, city 181,6 KB (+7), hud 31,3 KB (+4).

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

## 06 SIRADAKİ ADIM
1. Kullanıcı Aşama 6'yı telefonda dener (test listesi sohbette).
   - iPhone'da sorun çıkarsa önce sessiz anahtarı, Ayarlar → Safari → Mikrofon iznine bakılır.
   - Bir kayıt başka telefonda çözülemiyorsa (iPhone ↔ Android) o kişide hazır korna çalar; bu beklenen davranış.
2. **Nova Edge tasarımı:** önce plan yaz ve onay bekle. Plan şunları kapsamalı:
   - Yazı tipleri `@fontsource`'tan yerel olacak (CSP Google'ı engeller).
   - Turuncu kuralı, radius 0, 1,5 px çizgiler, eğik butonlar.
   - Renkler Vice City paleti olarak kalacak.
   - Panellerin, HUD'un ve garajın yeniden giydirilmesi.
3. Sonra yol haritasında Aşama 7 (planı `docs/yol-haritasi.md`'den al, onay bekle).
