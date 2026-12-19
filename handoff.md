# handoff.md — Oturum devri

> Her iş bitiminde güncellenir. Yeni bir oturum (ya da sohbet özetlendiğinde) önce bu
> dosyayı, sonra `docs/yol-haritasi.md` ve `README.md`'yi okumalı.
> Son güncelleme: 2026-12-19

## 01 HEDEF
Arkadaş grubunun 80'ler neon, izometrik 2.5D şehir PWA'sı "Neon Sahil"i yol haritasındaki
aşamalarla (`docs/yol-haritasi.md`, Aşama 3 → 10) tamamlamak. Her seferinde tek aşama:
önce plan → kullanıcı onayı → kod → deploy → security advisor temiz → README rehberi →
test listesi → bu dosyayı güncelle.

Şu anki ara hedef: 6. aşamadan önce **optimizasyon turu** (görev listesi Opt 1–6),
ardından **Aşama 6 — Ses, garaj ve kişisel kornalar**. İkisi de **onaylandı** (2026-12-19).
En sonda (Aşama 6'dan sonra, ayrı plan + onayla): **Nova Edge imza tasarımı** arayüze
uygulanacak — yapı Nova Edge'e benzer, renkler Vice City kalır.

## 02 ŞU ANKİ DURUM
- Aşama 1–5 (5A kamera, 5B yarış/drift) bitti, canlıda: https://neon-sahil-eight.vercel.app
- Son commit'ler: `4f73574` (.claude/settings.json), `200da91` (README 5B). Son deploy READY.
- Supabase `neon-sahil` (ref `cifqkfomcfkzqfnfhvcf`): security advisor'da yalnız bilinçli
  INFO/WARN'lar var (private tablolarda politika yok; sızdırılmış şifre koruması Pro'ya özel).
  Performance advisor'da yalnız 2 "kullanılmayan index" INFO'su (veri az olduğu için).
- Veritabanında gerçek veri: 1 üye (mustafa, admin), 2 billboard. Test kullanıcısı yok.
- Push aboneliği 0: kullanıcı telefonda bildirimleri yeniden açmalı.
- GitHub reposu hâlâ public olabilir: kullanıcı elle private yapmalı (proxy izin vermiyor).
- Optimizasyon ölçümü yapıldı (2026-12-19), henüz kod değişmedi:
  - Sahne: 30–37 çizim çağrısı, 17–27 bin üçgen (hafif).
  - Paketler (gzip): giriş 71 KB, şehir/three.js 174 KB, HUD 27 KB.
  - Asıl kazanç alanları: çözünürlük kademesi, boşta kare hızı, buton blur'u,
    işaret malzemesi sızıntısı, açılışta önden indirme.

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
- `.claude/settings.json` eklendi: `mcp__Supabase__*` izinli; `pause_project`,
  `reset_branch`, `delete_branch` her zaman sorulur.
- `docs/yol-haritasi.md` eklendi (yol haritası artık repoda; özetlerde kaybolmaz).
- `handoff.md` eklendi (bu dosya).
- Görev listesine optimizasyon (Opt 1–6), Aşama 6 (S6-1…5) ve en sona Nova Edge tasarımı eklendi.
- `docs/tasarim/nova-edge/` eklendi (kullanıcının tasarım sistemi).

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
  telefonda ölçüm gerekir (Opt 6: `?perf=1`).

## 06 SIRADAKİ ADIM
1. Onay alındı. Sıra: Opt 1–6 → Aşama 6 (S6-1…S6-5) → SONRA: Nova Edge tasarımı.
2. Opt 1'den başla; her görev bitince commit (Türkçe), sonunda deploy,
   advisor, README "Performans" bölümü, test listesi, bu dosyayı güncelle.
3. Ardından Aşama 6: migration (`asama6_garaj_korna`), ses, garaj, korna.
