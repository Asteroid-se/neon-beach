# handoff.md — Oturum devri

> Her iş bitiminde güncellenir. Yeni bir oturum (ya da sohbet özetlendiğinde) önce bu
> dosyayı, sonra `docs/yol-haritasi.md` ve `README.md`'yi okumalı.
> Son güncelleme: 2026-12-22 (Aşama 8A bitti: aura defteri, kazanma, sıralama)

## 01 HEDEF
Arkadaş grubunun 80'ler neon, izometrik 2.5D şehir PWA'sı "Neon Sahil"i yol haritasındaki
aşamalarla (`docs/yol-haritasi.md`, Aşama 3 → 10) tamamlamak. Her seferinde tek aşama:
önce plan → kullanıcı onayı → kod → deploy → security advisor temiz → README rehberi →
test listesi → bu dosyayı güncelle.

Sıra: Optimizasyon → Aşama 6 → Nova Edge → Aşama 7 (hepsi bitti) → **Aşama 8 (plan onaylandı 2026-12-22; 8A bitti, sırada 8B)**. Aşama 7 sırası:
7A tasarımcı (bitti) → 7B bahçe (bitti) → 7C iç mekân, kupa rafı, Haftanın Evi (bitti) → teslim (bitti).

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

Onaylı Aşama 8 planı (özet, değiştirme). Sıra 8A → 8B → 8C → teslim, her parça ayrı deploy:
- **8A defter:** `aura_events` (üye, miktar ±, sebep, referans, zaman; `unique(sebep, referans, üye)`; üyeler okur, sadece private fonksiyonlar yazar),
  `aura_balances` görünümü (`security_invoker`, toplam + bu hafta kazanılan). Kazanma (`src/config/economy.js` + sunucuda aynı):
  yarış birinciliği 300, katılım (≥1 geçerli tur) 50 (yarış bitince, yaris-tick), haftanın drift birincisi 200 (Pazartesi 12:00),
  Haftanın Evi 250 (house_of_week_pick), kovalamaca yakalama 150 / kaçma 200 (8C), kaset (Aşama 9, sebep adı ayrılır).
  Haftalık sıralama = bu hafta kazanılan. Menüde "Aura" sayfası (bakiye, haftalık tablo, son 20 hareket). HUD'a buton yok:
  haftanın birincisiysen bölge adının yanında ♛, şehirde birincinin etiketinde taç.
  Kararlar: drift sayacı "aura" değil **"puan"** olur; geçmiş başarılara **tek seferlik geriye dönük aura**; görev aurası **Aşama 10'a ertelendi**.
- **8B harcama:** `private.shop_items` (asıl fiyat; economy.js kopya, test eşitliği kontrol eder), `unlocks(üye, parça)`;
  safehouse_save + garaj kaydı kilitli parçayı sunucuda reddeder. Kilitliler: penthouse stili, heli çatı, cam cephe, gökkuşağı neon,
  havuz, dev poster, atari makinesi, neon yazı, GT spoiler, tel jant, disko + vapur(gemi) kornası. Şu an kullanılanlar bedava açılır.
  Billboard öne çıkma 400 (1 hafta, aynı anda en çok 2). Sokağa ad 800 (9 yoldan biri, 1 hafta, ≤24 harf, küfür filtresi, dolu alınmaz,
  harita + minimap). Başkasının tabelası 300 (24 saat, 16 harf, küfür filtresi, aynı eve haftada 1, evde aynı anda tek, sahibine push, yönetici kaldırır).
- **8C kovalamaca:** 3+ yıldızlı üye şehre girince `chase_start` (sunucu yıldız sayar, kişi başı 2 saatte 1), push (ayrı anahtar).
  `chase_ping(x,z)` ~3/sn sadece kovalamacada; hız kontrolü (ışınlanma yakalama hakkını sıfırlar), kovalayıcı ≥15 sn kovalamış olmalı.
  Yakalama: sunucu kaçağın konumunu hızla ileri hesaplar, 1 sn boyunca 3 m (+~1,5 m tolerans) → bu haftanın suçları "cezası çekildi",
  yakalayana 150, sohbete sistem mesajı. Kaçma: 10 dk + en az 60 sn kovalanmış → 200. Kaçak 20 sn ping göndermezse ödülsüz biter.
  Ekran kenarı kırmızı-mavi ışık, siren (Web Audio), tepe lambası, geri sayım, minimapte kaçak; Düşük'te sabit çerçeve.
- Risk notları: hile tamamen engellenemez (konum telefondan), yük kovalamaca başına son konum, 3 m toleransı testte ayarlanır.

## 02 ŞU ANKİ DURUM
- **Aşama 8A canlıda** (commit `1a585c4`). Migration `asama8a_aura` (`supabase/migrations/20261224100000_asama8a_aura.sql`):
  - `private.aura_rates` (sebep → miktar), `public.aura_events` (select üyelere; insert/update/delete kimseye yok), `public.aura_balances` görünümü (security_invoker).
  - `private.aura_award(üye, sebep, ref, hafta)` → miktar ya da 0 (çift yazmaz). `private.race_awards(yarış)` race_tick'ten çağrılır.
  - `private.drift_week_award(hafta)` (rank()=1, eşitlikte hepsi), `private.monday_tick()` = house_of_week_pick + drift ödülü.
    Cron `haftanin-evi` silindi, yerine **`pazartesi` `0 9 * * 1`** (`select private.monday_tick()`). house_of_week_pick kazanana `haftanin_evi` yazar.
  - Geriye dönük çalıştı: mustafa'ya geçen haftanın drift birinciliği için 200 aura (week_start 2026-12-21). Bitmiş yarış yoktu.
  - aura_events realtime yayınında. Haftalık sıralama = bu hafta kazanılan (amount > 0, week_start = bu hafta). Ödüller kazanıldıkları haftaya değil, verildikleri pazartesiye yazılır (drift/ev: hafta+7).
  - Testler: `sec8a.mjs` 13/13 (anon okuyamaz, üye yazamaz/değiştiremez/silemez, private fonksiyonlar PGRST202). Geri alınan DO bloğu:
    yarış t1=350 t2=50, tekrar çağrı çift yazmadı, pazartesi ev 250 + drift 200, ikinci çağrı "zaten"/0.
  - UI: `s8a.mjs` (390×844 canlı: SQL ile aura eklenince "+300 aura" bildirimi, tablo ve geçmiş anında güncellendi, HUD tacı), yatay 844×390 (`SKIPLIVE=1 BAL=… W=844 H=390`). Konsol hatası yok.
- **Test üyeleri yeniden oluşturuldu** (Aşama 8 sonunda silinecek): Test Bir / Test Iki, davetler `tok16`/`tok17` (scratchpad, `inv8.sql`, `signup7.mjs`). Şifre `passD`.
- Geliştirme sunucusu açık (`pkill -f "vite --port 5173"`).
- Aşama 1–6 + Nova Edge + **Aşama 7A + 7B + 7C** canlıda: https://neon-sahil-eight.vercel.app
  - 7C commit `7d11a57`, deploy `dpl_Gxco3KRFFqZTUJEPQEF9bUjvfKcb`. `push-gonder` v4 deploy edildi (verify_jwt false, "ev" olayı).
  - 7A commit `4a3331d`, deploy `dpl_44k6XzhrvGteoxTDxJUAiJQHyQk7` READY.
  - 7B commit `30d5241`, deploy `dpl_GfceLUnDepfmhf56CiTGS11ci65r` READY; canlıda bahçe akışı (s7blive.mjs) geçti.
- 7C migration'ları uygulandı: `asama7c_ic_mekan_haftanin_evi` (`20261223100000_…sql`) ve `asama7c_canli` (`20261223110000_…sql`, house_of_week realtime yayınında).
  - `private.safehouse_interior(ic, photo_paths)`: oda 8×6, zemin eşyası (kanepe 3×1, arcade/tv/bitki 1×1, kaset 2×1, halı 3×2 ayrı katman),
    duvar eşyası (neon uzunluk 3 en çok 2; foto uzunluk 2 en çok 6, photo_paths'te olmalı); r=0 arka duvar (z=0), r=1 sol duvar (x=0). En çok 20. Geçersizse `ic_gecersiz`.
  - `house_likes` (PK hafta+ev sahibi+beğenen, kendine yok), `house_like_status(owner)`, `house_like(owner, on)` (hatalar: yetkisiz, safehouse_yok, kendi_evin).
  - `house_of_week` + `private.house_of_week_pick()` (zaten / begeni_yok / secildi) + cron `haftanin-evi` `0 9 * * 1`. Sohbete `haftanin_evi` sistem mesajı (push_on_message bunu atlar), herkese push olayı `ev` (`tur: sen|herkes`).
  - `house_trophies(member)` → `{yaris, drift, ev}`. `push_toggle_events` 'ev' içeriyor.
  - Testler: `sec7c.mjs` 35/35 (iç mekân doğrulama 19, beğeni/RLS/anon/kupa/pick çağrılamaz 16). Son satırları Test Bir'in odasını 8 eşyalık bilinen hâle döndürür → `s7c.mjs`'den önce çalıştır.
    `house_of_week_pick` geri alınan DO bloğunda denendi (beğeni yok → begeni_yok; eşitlik → önce ulaşan; ikinci çağrı → zaten). Canlı tabloda deneme taç satırı silindi.
  - UI: `s7c.mjs` 390×844 iki kullanıcı, `s7c2.mjs` 844×390, `s7crown.mjs` (taç + ışın; `LOW=1` ile Düşük'te ışın ve oda lambaları kapalı) geçti. Konsol hatası yok.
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
- **Aşama 7 teslimi yapıldı:** README'de "Safehouse tasarımcısı — Aşama 7" bölümü; security advisor sadece bilinen maddeler
  (private şemadaki politikasız tablolar INFO — bilerek; sızmış şifre koruması WARN — ücretli plan gerekiyor).
- **Test üyeleri silindi:** Test Bir / Test Iki (auth.users + 2 davet satırı + Test Bir'in safehouse fotoğrafı; diğer kayıtlar cascade).
  Kontrol: 1 kullanıcı (mustafa), 0 beğeni, 0 Haftanın Evi satırı, safehouse bucket'ında sadece mustafa'nın dosyası. Cron'lar: `yaris-tick`, `haftanin-evi`.
  Yeni test gerekirse `signup7.mjs` + `inv7.sql` kalıbıyla yeniden oluştur, iş bitince `cleanup6.mjs` + davet/auth silme.
- Geliştirme sunucusu kapalı.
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
- Aşama 8A dosyaları: `src/config/economy.js` (AURA_RATES, AURA_SHOWN, AURA), `src/city/data.js` (`aura_events` yükleyici → `city.aura` aura_balances'tan; `onAuraRow`, `auraOf`, `auraBoard`, `auraLeader`),
  `src/ui/panels/aura.js` (`openAura`, `reasonText`), `hud.js` (menüde "Aura" + bakiye, `.hud-crown`, "+N aura" bildirimi), `city/index.js` (`syncLeader`, uzak araba etiketinde ♛).
  Metinler: `AURA_UI` (reasons, gained, emptyHistory, emptyWeek). Drift birimi `DRIFT_UI.unit = 'puan'`. CSS: city.css "Aura (Aşama 8)".
- Aşama 7C dosyaları: `ROOM_ITEMS` + `ROOM` (config/safehouse.js), `roomItem/roomFootprint/roomFits/cleanRoom/roomSpot` (safehouse/design.js),
  `src/city/interior.js` (ayrı sahne + kamera; `engine.setView` ile çizilir, `limitFps('ic',30)`; kupa rafı, neon yazı, foto dokuları),
  `src/ui/panels/interior-view.js` (ziyaret: beğen, taç kutusu, kupalar), editörde "İç mekân" sekmesi (`renderRoom()`), `engine.js` `setView`, `gestures.js` `override`,
  `city/data.js` `houseOfWeek` + `crownedMember()`, `safehouses.js` taç + altın ışın (`setCrown`), `pager/format.js` `haftanin_evi` mesajı.
  Metinler: `SAFEHOUSE_UI.room`, `INTERIOR_UI`, `HOUSE_WEEK_LINES`, `PUSH_TEXTS.ev`, `NOTIFY.events.ev`, `ERRORS.ic_gecersiz/kendi_evin`.
- Aşama 6 dosyaları: `src/audio/*`, `src/garage/*`, `src/config/audio.js`, `src/config/garage.js`, `src/city/car-model.js`, `src/ui/panels/garage.js`, `src/ui/panels/sound.js`, migration `20261219100000_asama6_garaj_korna.sql`.
- Test betikleri (repoda değil, scratchpad): `s7a.mjs` (env W, H, SAAT, PFX, ONE=1 tek kullanıcı, BASE), `s7low.mjs` (Grafik Düşük), `sec7.mjs`, `signup7.mjs`, `n1city.mjs` (env W, H, PFX, SAAT, PANELS="Etiket:dosya,..."), `n1login.mjs`, `n4.mjs` (asteroid + hata ekranı), `n4live.mjs` (canlı), `s6.mjs`, `sec6.mjs`.
  Yeni test kullanıcısı için davet: `private.invites`'a `private.hash_token(token)` ile satır eklenip `davet-kabul` çağrılır. İş bitince kullanıcı, davet satırı ve storage silinir.

## 04 NELER DEĞİŞTİ
Aşama 8A (2026-12-22):
- Aura artık gerçek bir para birimi: bahisli yarış birinciliği 300, katılım 50, haftanın drift birincisi 200, Haftanın Evi 250.
  Ödülleri sadece sunucu yazar; aynı ödül iki kez yazılamaz. Geçmiş başarılar için tek seferlik aura verildi.
- Menüde "Aura" sayfası: bakiye, bu haftanın sıralaması (kazanılana göre), son 20 hareket, nasıl kazanılır.
- Aura gelince "+300 aura: Bahisli yarış birinciliği…" bildirimi. Haftanın birincisinin HUD'unda ve araba etiketinde ♛.
- Drift sayacı artık "puan" diyor (eskiden "aura").

Aşama 7C (2026-12-21):
- Safehouse'un içi: şehir durur, aynı WebGL'de ayrı oda sahnesi. Kanepe, arcade, tüplü TV, kaset rafı, bitki, halı, duvara neon yazı (tabela metni) ve kendi fotoğrafların. En çok 20 eşya.
- Tasarımcıda "İç mekân" sekmesi: üstten harita, arka duvar / yan duvar şeritleri, sürükle, oklar, döndür, "Duvarı değiştir", kaldır.
- Başkasının evinde "içeri gir →": odayı parmakla döndür, iki parmakla yakınlaş, "beğen" (haftada ev başına 1, geri alınabilir, kendi evine yok).
- Haftanın Evi: Pazartesi 12:00 en çok beğeni alan ev (en az 1; eşitlikte o sayıya önce ulaşan). Sohbete sistem mesajı, herkese bildirim (kazanana ayrı metin), ev bir hafta taç + altın ışık alır.
- Kupa rafı (odanın arka duvarı): yarış zaferleri, haftalık drift rekorları, Haftanın Evi sayısı.
- Grafik Düşük: odada nokta ışık yok (daha parlak ortam ışığı), neon titremez, taç ışını kapalı.
- Bildirim ayarlarına "Haftanın Evi" anahtarı eklendi (kullanıcı telefonda açmalı).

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
- **"Ziyaretçi paneli için ayrı sabit konumlu CSS yazmak"** → headless ekran görüntüsünde odanın üst kısmı zemin rengiyle örtülü çıktı (kare doğruydu, örten öğe yoktu). Panel editörün `.garage` iskeletine (gr-head/gr-body/gr-foot) geçirilince düzeldi. Yeni paneller bu iskeleti kullansın.
- **"`public.push_outbox`"** → yok; tablo `private.push_outbox`.
- **"Yan etkili fonksiyonu execute_sql'de denemek"** → kalıcı yazar. `DO` bloğunda çalıştırıp sonunda `raise exception 'SONUC …'` ile her şeyi geri al; sonuç hata metninde gelir.
- **"Beğeni testi temiz başlar"** → `sec7c` bir beğeni bırakabiliyor; buton "beğeniyi geri al" olabilir. Test `.iu-like .btn`'i duruma bakmadan değiştiriyor.

## 06 SIRADAKİ ADIM
0. **8B harcama** (onaylı plan, 01'de): `private.shop_items`, `unlocks`, safehouse_save + garaj kaydında kilit kontrolü (kullanılanları bedava aç),
   billboard öne çıkma, sokak adı (map.js `ROADS` 9 yol, indeks ile), 24 saatlik tabela + push (yeni olay), tasarımcı/garajda "kilitli · N aura" görünümü.
   Harcama satırları `aura_events`'e eksi miktar (sebep `harcama_*` gibi, ref benzersiz). Bakiye kontrolü kilitli satırda (`for update` ile yarış durumunu önle).
1. Kullanıcının elle yapacakları (açık): telefonda bildirimleri yeniden açıp "Haftanın Evi" anahtarını kontrol etmek,
   GitHub reposunu private yapmak, Aşama 6–7'yi telefonda denemek (test listesi sohbette verildi).
2. **Aşama 8** (`docs/yol-haritasi.md`): aura ile `unlock` alanlarını açma. Önce kısa plan (tablolar, RLS, dosyalar, riskler) yaz, onay bekle.
   Her parçada `unlock: null` duruyor: `src/config/garage.js`, `src/config/safehouse.js` (stil, çatı, pencere, ek, bahçe, oda eşyaları).
