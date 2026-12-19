# handoff.md — Oturum devri

> Her iş bitiminde güncellenir. Yeni bir oturum (ya da sohbet özetlendiğinde) önce bu
> dosyayı, sonra `docs/yol-haritasi.md` ve `README.md`'yi okumalı.
> Son güncelleme: 2026-12-19 (optimizasyon turu bitti)

## 01 HEDEF
Arkadaş grubunun 80'ler neon, izometrik 2.5D şehir PWA'sı "Neon Sahil"i yol haritasındaki
aşamalarla (`docs/yol-haritasi.md`, Aşama 3 → 10) tamamlamak. Her seferinde tek aşama:
önce plan → kullanıcı onayı → kod → deploy → security advisor temiz → README rehberi →
test listesi → bu dosyayı güncelle.

Sıra (kullanıcı onayladı, 2026-12-19): **Optimizasyon (bitti)** → **Aşama 6 — Ses, garaj ve
kişisel kornalar** (plan onaylı, görevler S6-1…S6-5) → **SONRA: Nova Edge imza tasarımı**
(ayrı plan + onay; yapı Nova Edge'e benzer, renkler Vice City kalır).

## 02 ŞU ANKİ DURUM
- Aşama 1–5 ve optimizasyon turu canlıda: https://neon-sahil-eight.vercel.app
  Son deploy `dpl_BavvL5h1L3X4sDf93rYaQDGJs19L` READY (commit `6c3c936`).
- Optimizasyon sonuçları (swiftshader, 390×844):
  - Yüksek + 2× çözünürlük: 23 FPS → dinamik çözünürlük 1.25×'e inince 54 FPS.
  - Orta: 1.25×'te 52–54 FPS'te sabitlendi (gidip gelme yok).
  - Çizim/sn: sürüşte 60, boşta 30, panel açıkken 20.
  - Canlı: şehir parçası giriş ekranında iniyor; giriş → şehir hazır 2,6 sn; konsol hatası yok.
- Supabase: security advisor yalnız bilinen INFO/WARN; performance yalnız 2 kullanılmayan index INFO.
- **Geçici test üyesi var:** "Test Bir" (`t1.city.test@example.com`, şifre scratchpad `passD`).
  Aşama 6 testleri (korna yakınlığı için 2 kullanıcı) için bırakıldı. Aşama 6 sonunda
  kullanıcıyı ve tüm verisini (storage dahil) **sil**; davet satırı `private.invites` id
  `fd19582a-f12d-47a1-bcae-06f1f36d031f`.
- Kullanıcının elle yapacakları hâlâ açık: telefonda bildirimleri yeniden açmak, GitHub reposunu private yapmak.

## 03 İLGİLİ DOSYALAR
- Yol haritası: `docs/yol-haritasi.md` (kullanıcının belgesi, kaynak bu)
- Kullanım rehberi + proje yapısı: `README.md`
- Claude izinleri: `.claude/settings.json` (Supabase MCP öneki bu oturumda `mcp__Supabase__`)
- Optimizasyon için: `src/config/graphics.js`, `src/game/engine.js`, `src/city/markers.js`,
  `src/ui/race-hud.js`, `src/ui/hud.js`, `src/ui/panels/graphics.js`, `src/main.js`,
  `src/styles/{base,ui,city}.css`, `src/city/textures.js`
- Aşama 6 için: `src/city/car-model.js`, `src/city/index.js` (uzak arabalar),
  `src/game/multiplayer.js` (`sehir:canli` broadcast), `src/ui/splash.js` (ses kilidi),
  `src/ui/hud.js` (menü), `src/content.js`, `vercel.json` (mikrofon izni), yeni migration
- Kullanıcının imza tasarım sistemi: `docs/tasarim/nova-edge/` (README + tokens.css)
- Ölçüm aracı (repoda değil): `/tmp/claude-0/s/497919235703/scratchpad/perfharness/`
  (proje köküne `.perf/` olarak kopyalanıp `vite` ile açılır; girişsiz sahne istatistiği)

## 04 NELER DEĞİŞTİ
Optimizasyon turu (commit `76c6a8e` … `6c3c936`):
- **Opt 1** `src/config/graphics.js`, `src/game/engine.js`, `src/ui/panels/graphics.js`, `src/city/world.js`:
  Düşük/Orta/Yüksek; dinamik çözünürlük (`DYN_RES`), işe yaramıyorsa kilitlenir (`dynLocked`);
  otomatikte dipte de yavaşsa alt kademe. Telefonlar Orta başlar.
- **Opt 2** `engine.limitFps(sebep, fps)`; `src/city/index.js` boşta 30 ('bosta'), `src/ui/hud.js` panel 20 ('panel').
- **Opt 3** `html[data-gfx]` özniteliği; blur sadece Yüksek'te. Neredeyse opak panellerde blur kaldırıldı.
- **Opt 4** `markers.js` 3 malzemenin hepsi dispose; `race-hud.js` sadece değişince yazar.
- **Opt 5** `main.js` `loadCityChunks()/prefetchCity()`; `engine.compile()` artık async (compileAsync);
  Düşük'te zemin dokusu 1024 px.
- **Opt 6** `src/ui/perf-meter.js` (`?perf=1` / `?perf=0`, localStorage `ns_perf`).
- README: "Performans ve grafik ayarı" bölümü + yapı listesine yeni dosyalar.
- Önceki: `.claude/settings.json`, `docs/yol-haritasi.md`, `docs/tasarim/nova-edge/`, bu dosya.

## 05 BAŞARISIZ + NEDENİ
*Yanlış varsayım: elendi* — aynı hataya tekrar düşmemek için.
- **"Yol haritası sohbet kaydında kalır"** → yanlış. Uzun sohbet özetlenince metin kayboldu,
  6. aşamanın içeriği bilinemedi. Çözüm: `docs/yol-haritasi.md` + bu dosya.
- **"Supabase araçları `mcp__claude_ai_Supabase__` adıyla görünür"** → bu oturumda yanlış;
  gerçek önek `mcp__Supabase__`. Kural buna göre yazıldı.
- **"`execute_sql` içinde `begin … rollback` geri alır"** → yanlış; her ifade kalıcı işlendi.
  Bir test yarışı bitip gerçek grup sohbetine "Test Bir kazandı" mesajı düştü (silindi, push
  gitmedi). Kural: test verisini gerçek tablolara yazma; yazarsan hemen elle sil.
- **"GitHub reposunu proxy üzerinden private yapabilirim"** → yanlış; "Repository settings
  writes are not permitted through this proxy". Kullanıcı elle yapmalı.
- **"Headless Chromium push aboneliği alır"** → yanlış (Google push sunucusu izinli değil);
  sahte FCM uç noktasıyla test edilir.
- **"Drift puan oranı yeterli"** → yanlış çıktı (2,6 sn'de 40 aura, hiç kayıt yok);
  `scoreScale 2.5` ve sunucu sınırı 750/sn yapıldı.
- **"swiftshader FPS'i gerçek telefonu gösterir"** → yanlış; yazılımsal GPU. Gerçek FPS için
  telefonda ölçüm gerekir (`?perf=1`).
- **"`hardwareConcurrency ≤ 4` zayıf telefonu ayırır"** → yanlış; neredeyse her telefon 8 çekirdekli,
  hepsi Yüksek + 2× başlıyordu. Artık dokunmatik cihaz → Orta.
- **"Kare sınırı panel açılıp kapanınca bir kez ayarlanır"** → yanlış; panelden fotoğraf moduna
  geçişte `open` değişmiyor, 20 FPS fotoğraf modunda kalıyordu. Sınır her karede hesaplanıyor.
- **"Yüksek'e özel CSS kuralı sadece blur ekler"** → `html[data-gfx] .x { background }` özgüllüğü
  `.ph-chip[aria-pressed]` gibi durum kurallarını eziyordu; yüksek kurallarında yalnız blur var.
- **"Canlı sitede `window.__city` ile test edilir"** → yanlış; sadece geliştirmede var. Canlı test
  DOM üzerinden yapılır (`optlive.mjs`).

## 06 SIRADAKİ ADIM
1. Aşama 6 başlıyor (plan onaylı): S6-1 migration `asama6_garaj_korna` → S6-2 ses →
   S6-3 garaj → S6-4 korna → S6-5 teslim. Plan ayrıntısı: kullanıcıya sunulan plan
   (car_designs ≤2 KB + RPC doğrulama; horns + private `kornalar` bucket ≤200 KB;
   korna 40 m, 1,5 sn spam sınırı, `sehir:canli` broadcast; vercel.json mikrofon=self).
2. Aşama 6 sonunda test üyesini sil, deploy, advisor, README, test listesi, bu dosya.
3. Sonra Nova Edge tasarımı için plan yaz ve onay bekle.
