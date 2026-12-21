# handoff.md — Oturum devri

> Her iş bitiminde güncellenir. Yeni bir oturum (ya da sohbet özetlendiğinde) önce bu
> dosyayı, sonra `docs/yol-haritasi.md` ve `README.md`'yi okumalı.
> Son güncelleme: 2026-12-21 (Aşama 7B bitti: safehouse bahçesi)

## 01 HEDEF
Arkadaş grubunun 80'ler neon, izometrik 2.5D şehir PWA'sı "Neon Sahil"i yol haritasındaki
aşamalarla (`docs/yol-haritasi.md`, Aşama 3 → 10) tamamlamak. Her seferinde tek aşama:
önce plan → kullanıcı onayı → kod → deploy → security advisor temiz → README rehberi →
test listesi → bu dosyayı güncelle.

Sıra: Optimizasyon → Aşama 6 → Nova Edge (hepsi bitti) → **Aşama 7 (plan onaylandı, sürüyor)**:
7A tasarımcı (bitti) → 7B bahçe (bitti) → **7C iç mekân, kupa rafı, Haftanın Evi (sırada)** → teslim.

Onaylı Aşama 7 planı (özet, değiştirme):
- 7B bahçe: ön bahçe yola kadar (~20×22 m, ev en çok 10×8), ızgara, sürükle-bırak; palmiye, havuz (dalgalı su),
  flamingo, şezlong, çit, posta kutusu, park yeri, bayrak, üyenin kendi fotoğrafından dev poster. En çok 24 obje,
  her tür için InstancedMesh. Grafik Düşük: sadece büyük objeler, havuz dalgalanmaz.
- 7C iç mekân: aynı WebGL bağlamında ayrı sahne, şehir durur; kanepe, arcade, tüplü TV, kaset rafı, neon yazı, halı,
  bitki, duvara photo_paths fotoğrafları; en çok 20 eşya. Kupa rafı mevcut veriden (yarış zaferi, haftalık drift
  rekoru, Haftanın Evi). `house_likes`: haftada ev başına 1 beğeni, kendine yok, RPC ile beğen/geri al.
  `house_of_week`: pg_cron **Pazartesi 12:00 TR (09:00 UTC)**, en az 1 beğeni, eşitlikte o sayıya önce ulaşan;
  sohbete sistem mesajı + push; ev bir hafta taç/ışık alır. Yeni push metni → `npm run push-metinleri` + fonksiyon deploy.
- Her parçada `unlock: null` (Aşama 8'de aura ile açılacak). Nova Edge kuralları geçerli. Düşük grafikte iç mekânda ışık efekti yok.
- Sonda: 390×844 / 844×390 iki kullanıcılı test, advisor, README "Safehouse tasarımcısı", handoff, test listesi, test üyelerini sil.

## 02 ŞU ANKİ DURUM
- Aşama 1–6 + Nova Edge + **Aşama 7A + 7B** canlıda: https://neon-sahil-eight.vercel.app
  - 7A commit `4a3331d`, deploy `dpl_44k6XzhrvGteoxTDxJUAiJQHyQk7` READY.
  - 7B commit `30d5241`, deploy `dpl_GfceLUnDepfmhf56CiTGS11ci65r` READY; canlıda bahçe akışı (s7blive.mjs) geçti.
- 7B migration `asama7b_safehouse_bahce` uygulandı (`supabase/migrations/20261222100000_asama7b_safehouse_bahce.sql`):
  - `private.safehouse_garden(bahce, stil, photo_paths)` → normalize liste ya da null. `safehouse_save` bunu çağırır, null ise `bahce_gecersiz`.
  - Izgara: x ∈ [-10,10), z ∈ [-4,16) (yerel, +z yola doğru), obje köşeden; r 0..3. Ev bloğu: x ∈ (-w/2-1, w/2+1,5), z < d/2+2.
  - En fazla 24 obje, 1 poster (`foto` sahibinin photo_paths'inde olmalı). `ic` hâlâ boş olmak zorunda (7C açacak).
  - Testler: `sec7b.mjs` 23/23 (sınır dışı, evin içi/önü, çakışma, ondalık, r=4, fazla/eksik anahtar, iki poster, başkasının fotoğrafı, 25 obje...). Son satırı bahçeyi 9 objelik bilinen hâle döndürür → UI testlerinden önce çalıştır.
  - `s7b.mjs` (dikey iki kullanıcı, B yeni bahçeyi görüyor), yatay 844×390, `s7blow.mjs` (Grafik Düşük) geçti. Gündüz/gece yakın çekim `s7g.mjs`.
- 7A migration `asama7a_safehouse_tasarim` uygulandı (dosya `supabase/migrations/20261221100000_asama7a_safehouse_tasarim.sql`):
  - `safehouses.design jsonb` (≤16 KB), eski evler varsayılan tasarıma taşındı; yeni evler `assign_safehouse` ile tasarımla gelir.
  - `safehouse_save(p_design, p_sign_text, p_sign_color)` tek yazma yolu. `authenticated` yalnızca `photo_paths` sütununu doğrudan güncelleyebilir (kontrol edildi: tablo düzeyinde UPDATE yetkisi yok, sadece sütun düzeyinde photo_paths).
  - 7A'da `bahce` ve `ic` boş dizi olmak zorunda; 7B/7C migration'ları `safehouse_save`'i değiştirip bunları doğrulayacak.
- Testler geçti:
  - `sec7.mjs` 29/29: kötü stil/kat/ondalık/metin kat/fazla-eksik anahtar/tekrarlı ek/kötü hex/neon/dolu bahçe-iç/dev JSON reddedilir; 16+ tabela `tabela_gecersiz`; küfür maskelenir; design/bina rengi/tabela doğrudan güncellenemez (42501); girişsiz çağrı engelli.
  - `s7a.mjs` (geliştirme): 390×844 gece iki kullanıcı (B, A'nın yeni evini görüyor), 390×844 gündüz, 844×390 gece, Grafik Düşük. Menü → Safehouse → tasarla, 6 stil, yapı, geri/ileri al, palet, neon, tabela, rastgele, kaydet, vazgeç önizlemeyi geri alıyor, HUD geri geliyor. Dokunma alanları ≥48 px. Konsol hatası yok.
  - Canlıda `s7a.mjs` (BASE=canlı, ONE=1) geçti; son adım `window.__city` gerektirdiği için canlıda çalışmaz (beklenen).
- **Test üyeleri duruyor** (Aşama 7 sonuna kadar). Test Bir'in safehouse'unda 1 deneme fotoğrafı var (storage `safehouse/<uid>/…jpg`, posterde kullanılıyor; temizlikte silinecek). "Test Bir" t1.city.test@example.com (davet `ddb9731e-…`), "Test Iki" t2.city.test@example.com (davet `3ea460dd-…`). Şifre scratchpad `passD`. Aşama sonunda storage + davet + auth.users silinecek.
- Geliştirme sunucusu açık olabilir (`pkill -f "vite --port 5173"` ile kapat).
- Kullanıcının elle yapacakları hâlâ açık: telefonda bildirimleri yeniden açmak, GitHub reposunu private yapmak, Aşama 6 + tasarımı telefonda denemek.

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
- Aşama 7A dosyaları:
  - `src/config/safehouse.js`: stiller (boyut + başlangıç), çatılar, pencereler, ekler, neon yerleri/efektleri, 8 palet, 16 renk, `HOUSE` (kat yüksekliği, geçmiş 50, editör 30 FPS, `view` kamera ayarları). Her parçada `unlock: null`.
  - `src/safehouse/design.js`: varsayılan tasarım (SQL ile aynı), doğrulama, stil/palet uygulama, rastgele, `shapeKey`.
  - `src/safehouse/data.js`: `saveHouse()` → RPC, sonra yerel satırı günceller.
  - `src/city/house-model.js`: evi tek geometride üretir (vertex color, pencere atlası 4 çeyrek), neon ayrı geometri, refcount önbellek, `neonColor` efektleri.
  - `src/city/safehouses.js`: şehirdeki evler, tabela, yıldızlar; `preview`, `setShowroom`, `setQuality`, `info`.
  - `src/ui/panels/house-editor.js`: tasarımcı (garaj kalıbı). `src/ui/panels/safehouse.js`: sahibine özet + "tasarla →".
  - `src/game/camera.js` → `houseView({x,z,facing,height,keepAngle,garden})`.
- Aşama 7B dosyaları: `GARDEN_ITEMS` + `GARDEN` (config/safehouse.js), `footprint/houseBlock/fits/cleanGarden/findSpot` (safehouse/design.js),
  `src/city/garden-model.js` (tür başına InstancedMesh, su katmanı, poster mesh + signed URL dokusu), safehouses.js bahçeyi `gardens.setPlot` ile besler
  (ev anahtarında bahçe yok → bahçe değişince ev yeniden kurulmaz), tasarımcıda `renderGarden()` (harita, sürükle, oklar, ekle, poster fotoğraf seçici). CSS: `city.css` "Safehouse tasarımcısı". Metinler: `SAFEHOUSE_UI`.
- Aşama 6 dosyaları: `src/audio/*`, `src/garage/*`, `src/config/audio.js`, `src/config/garage.js`, `src/city/car-model.js`, `src/ui/panels/garage.js`, `src/ui/panels/sound.js`, migration `20261219100000_asama6_garaj_korna.sql`.
- Test betikleri (repoda değil, scratchpad): `s7a.mjs` (env W, H, SAAT, PFX, ONE=1 tek kullanıcı, BASE), `s7low.mjs` (Grafik Düşük), `sec7.mjs`, `signup7.mjs`, `n1city.mjs` (env W, H, PFX, SAAT, PANELS="Etiket:dosya,..."), `n1login.mjs`, `n4.mjs` (asteroid + hata ekranı), `n4live.mjs` (canlı), `s6.mjs`, `sec6.mjs`.
  Yeni test kullanıcısı için davet: `private.invites`'a `private.hash_token(token)` ile satır eklenip `davet-kabul` çağrılır. İş bitince kullanıcı, davet satırı ve storage silinir.

## 04 NELER DEĞİŞTİ
Aşama 7B (2026-12-21):
- Bahçe: evin önünden yola kadar 20×20 m ızgara. Palmiye, havuz (dalgalı su), flamingo, şezlong, çit, posta kutusu,
  park yeri, bayrak, kendi safehouse fotoğrafından dev poster. En çok 24 obje.
- Tasarımcıda Bahçe sekmesi: kamera bahçeye yukarıdan bakar (dönmez); haritada dokun-seç, sürükle (hücreye oturur,
  sığmayan yere gitmez), oklar, döndür, kaldır, geri al. Stil değişince yeni eve giren objeler kalkar.
- Grafik Düşük: sadece büyük objeler (palmiye, havuz, çit, park, poster), su kıpırdamaz.
- Arabalar bahçe objelerinin içinden geçer (çarpışma yok, bilerek: parsel çarpışma kutusu aynı kaldı).

Aşama 7A (2026-12-21):
- Safehouse artık tasarlanabiliyor: 6 stil (Art Deco villa, motel, penthouse, sahil kulübesi, garaj-loft, karavan),
  1–4 kat, düz/basamaklı/kayık katlar, 5 çatı, 4 pencere tipi, 5 ek parça, 8 hazır palet + 16 renk + özel renk,
  neon yerleri (çatı, pencere, köşe, kapı) ve efekti (sabit, nabız, yanıp sön, gökkuşağı), tabela yazısı ve rengi.
- Tasarımcı garaj gibi: şehir durur, kamera eve döner (ev boyu değişince mesafe kendini ayarlar), 3 sn dokunulmazsa yavaşça döner.
  Geri al/ileri al (50 adım), rastgele, vazgeç (önizleme geri döner), kaydet (değişiklik yoksa pasif). Yarışta açılmaz.
- Eski safehouse panelindeki renk/tabela formu kalktı (artık sunucu doğrudan yazmayı reddediyor); yerine özet + "tasarla →". Fotoğraflar aynı.
- Grafik Düşük'te neon efektleri sabit, tasarımcıda bunu söyleyen not var.

Nova Edge (2026-12-21, özet): yeni renk/yazı/eğik butonlar, 6 öğeli sade HUD, emojisiz başlık/butonlar, asteroid, "yok edildi" hata ekranı.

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
- **"Davet token'ı herhangi bir rastgele metin olabilir"** → yanlış; `davet-kabul` yalnız 64 haneli küçük hex kabul eder (`randomBytes(32).toString('hex')`), yoksa `gecersiz_davet`.
- **"execute_sql birden çok ifadenin sonucunu döndürür"** → yanlış; yalnız son ifadenin sonucu gelir. Kontrol sorgusunu tek başına çalıştır.
- **"Sütun düzeyinde REVOKE her zaman yeter"** → tablo düzeyinde UPDATE izni varsa sütun REVOKE'u etkisizdir. Burada tablo izni zaten yoktu (sadece photo_paths sütun izni), kontrol edildi; yeni tablolarda aynı şeyi `information_schema.column_privileges` ile doğrula.
- **"Ev kamerası sabit mesafeyle yeter"** → 4 katlı evin tepesi kadrajdan taşıyordu; mesafe artık `HOUSE.view` ile ev yüksekliğine göre ve stil/kat değişince yeniden ayarlanıyor.
- **"Testte `getByRole('button', {name:'vazgeç'})`"** → ✕ ile alt buton aynı adı taşıyor (strict mode hatası); `.gr-foot .btn-ghost` kullan.
- **"Bahçe haritası her ekranda 16 px hücreyle sığar"** → yatayda panel alçak, harita alt butonların arkasına giriyordu ve haritada kaydırma yok (sürüklemeye ayrılmış). Hücre artık panel yüksekliğine göre de küçülüyor (en az 10 px).
- **"UI testleri art arda koşabilir"** → bahçe testleri önceki koşunun kaydettiği hâle bağlı (obje sayısı, havuzun yeri). Her UI testinden önce `sec7b.mjs` ile sıfırla.
- **"Aynı uyarıyı her basışta göstermek"** → 12 kez ok basınca 9 uyarı üst üste yığıldı; aynı uyarı 2,5 sn içinde tekrar çıkmıyor.
- **"Emojiyi sadece content.js'den silmek yeter"** → panel başlıklarının çoğu JS dosyalarında yazılıydı; ayrıca `openSheet` baştaki emojiyi güvenlik ağı olarak siliyor.


## 06 SIRADAKİ ADIM
1. **7C** (onaylı plan, 01'de):
   - Migration: `safehouse_save`'i değiştirip `ic` dizisini doğrula (en çok 20 eşya; kanepe, arcade, tüplü TV, kaset rafı,
     neon yazı, halı, bitki, duvar fotoğrafı (photo_paths'ten)). `house_likes` tablosu (hafta, ev, beğenen; kendine yok;
     haftada ev başına 1) + `house_like`/`house_unlike` RPC. `house_of_week` tablosu + pg_cron Pazartesi 09:00 UTC
     (12:00 TR): en az 1 beğeni, eşitlikte o sayıya önce ulaşan; sohbete sistem mesajı + push_outbox. RLS her tabloda.
   - İstemci: iç mekân (aynı WebGL, ayrı sahne, şehir durur), kupa rafı (yarış zaferi, haftalık drift rekoru, Haftanın Evi),
     beğen düğmesi safehouse panelinde, kazanan eve bir hafta taç/ışık. Düşük grafikte iç mekânda ışık efekti yok.
   - Yeni push metni → `npm run push-metinleri` + `push-gonder` fonksiyonunu yeniden deploy.
2. Aşama 7 teslimi: advisor, README "Safehouse tasarımcısı", test listesi, test üyelerini + deneme fotoğrafını sil, dev sunucuyu kapat.
