// ============================================================
// İÇERİK DOSYASI — Uygulamadaki bütün sabit metinler burada.
// Kod bilmeden düzenleyebilirsin: tırnak içindeki yazıları değiştir,
// listelere virgülle yeni satır ekle. Kaydet → GitHub'a gönder → site güncellenir.
// ============================================================

// Şehrin adı (başlıkta, açılış ekranında, ana ekran ikonunda görünür)
export const CITY_NAME = 'Neon Sahil';
export const CITY_SHORT_NAME = 'Neon Sahil'; // ana ekranda ikonun altındaki kısa ad
export const CITY_TAGLINE = "1986'dan beri batmayan güneş";

// Bölge isimleri (şehir haritasında ve minimapte)
export const REGIONS = {
  beach: 'Pembe Kumsal',
  pier: 'Martı İskelesi',
  boulevard: 'Palmiye Bulvarı',
  downtown: 'Neon Merkez',
  motel: 'Gün Batımı Motel',
  gas: 'Son Damla Benzinlik',
  diner: "Kasetçi Diner",
  bridge: 'Sahil Köprüsü',
};

// Şehirdeki önemli yerler (harita, görev yeri seçimi, "Oraya git")
export const PLACE_NAMES = {
  diner: 'Kasetçi Diner',
  motel: 'Gün Batımı Motel',
  gas: 'Son Damla Benzinlik',
  pier: 'Martı İskelesi (Radyo)',
  beach: 'Pembe Kumsal',
  downtown: 'Neon Merkez',
  police: 'Karakol',
  bridge: 'Sahil Köprüsü',
  lighthouse: 'Deniz Feneri',
};

// Gökdelen çatılarındaki neon tabelalar (kısa tut: en fazla 10 harf)
export const SIGN_TEXTS = ['NEON', 'KASET', 'DİSKO', 'ARCADE', 'VİDEO', 'BAR 86', 'PALMİYE', 'OTEL', 'SİNEMA', 'RADYO'];

// Billboard'da görsel yokken görünen yazı
export const BILLBOARD_DEFAULT = ['REKLAM ALANI', 'KİRALIKTIR'];

// Kimsenin istasyonu yokken çalan varsayılan radyo
export const DEFAULT_RADIO = { name: 'Neon FM 86.0', url: '' };

// Açılış ekranındaki "İPUCU:" satırları (her açılışta biri rastgele seçilir)
export const LOADING_TIPS = [
  "Mert'e saat sorma.",
  'Kırmızı ışık bir öneri değildir. Polis de öyle düşünüyor.',
  "Grup sohbetinde 'tamam' yazan kişi aslında hiçbir şeyi onaylamamıştır.",
  'Sigma erkekler fren kullanmaz. Sonra da sigortayı arar.',
  "Benzinliğin tuvaleti 1987'den beri arızalı. Deneme.",
];

// Radyo DJ anonsları
export const DJ_LINES = [
  'Buradasın çünkü algoritma seni sevdi. Biz de seviyoruz, biraz.',
  "Saat gece ikiyi geçti, sen hâlâ 'bir tur daha' diyorsun. Biz de.",
  'Bu şarkı park yeri bulamayanlara gelsin.',
  'Skibidi frekansında yayındasınız. Frekansı değiştirmeyin, zaten bozuk.',
  'Son dakika: Sahilde bir martı simit çaldı. Şüpheli hâlâ firarda.',
];

// Boş durum mesajları
export const EMPTY_STATES = {
  invites: 'Bekleyen davet yok. Arkadaş edinmek zor iş.',
  members: 'Burada kimse yok. Şehir hayalet kasabası gibi.',
  splash: 'Hiç görsel yok. Açılış ekranında sadece gün batımı var, o da fena değil.',
  chat: 'Burası Ohio kadar sessiz. İlk mesajı sen at.',
  pager: 'Frekans sessiz. Biri bir şey yazsın, kimse hayatta mı?',
  missions: "Görev yok. Herkes 'bakarız' moduna geçmiş.",
  billboards: 'Billboard boş. Reklam alanı satılıktır, ruhun karşılığında.',
  crimes: 'Şehirde suç yok. Şüpheli derecede temiz.',
};

// Yarış sonucu cümleleri ({kazanan} ve {sonuncu} otomatik doldurulur)
export const RACE_RESULT_LINES = [
  "{kazanan} kazandı. Diğerleri 'lag vardı' diyor.",
  '{kazanan} pisti yaktı. Sigortası da yandı.',
  '{kazanan} birinci. Aura +1000.',
  '{sonuncu} sonuncu. Arabayı itmek daha hızlı olurdu.',
  'Fotofinişte {kazanan}. Hakemler rüşvet almadıklarını iddia ediyor.',
];

// Suç önerisi örnekleri (form doldururken ilham olsun diye)
export const CRIME_EXAMPLES = [
  "Grup sohbetinde 'geliyorum' yazıp 40 dakika sonra evden çıkmak",
  "Hesabı bölerken 'ben sadece su içtim' demek",
  'Spoiler vermek. Yine.',
  'Üç dakikadan uzun sesli mesaj atmak',
  "Buluşmaya 'belki' demek",
];

// Arayüz yazıları
export const UI = {
  continueTap: 'Devam etmek için dokun',
  loading: 'Şehir yükleniyor',
  tipPrefix: 'İPUCU:',
  cityUnderConstruction: 'Şehir inşaat hâlinde. Vinçler çalışıyor, sabret.',
  noInviteTitle: 'Davet linkin yok mu?',
  noInviteText:
    'Bu şehre sadece davetle girilir. Grubun yöneticisinden sana özel bir davet linki iste. Linkin varsa aşağıya yapıştır.',
  loginTitle: 'Giriş yap',
  forgotPassword: 'Şifreni unuttuysan yöneticiye yaz; seni çıkarıp yeniden davet edebilir.',
  inviteTitle: 'Şehre hoş geldin',
  inviteText: 'Davet linkin hazır. E-postanı ve bir şifre seç, gerisi kolay.',
  whatsappInvite: (name, link) =>
    `${name}, ${CITY_NAME}'e davetlisin 🌴 Bu link sadece sana özel ve 7 gün geçerli: ${link}`,
};

// ---------- Çağrı cihazı (sohbet) ----------
export const PAGER = {
  title: 'ÇAĞRI CİHAZI',
  group: 'GRUP FREKANSI',
  groupSub: 'Herkes duyar. Dikkatli ol.',
  dmSub: 'Sadece ikiniz. Ve FBI.',
  deleted: '💥 Bu mesaj imha edildi',
  photo: '📷 Fotoğraf',
  older: 'Daha eski mesajlar',
  reply: 'Yanıtla',
  delete: 'Sil',
  deleteConfirm: 'Mesaj imha edilsin mi? Geri dönüşü yok.',
  sent: '✓ iletildi',
  seen: '✓✓ okundu',
  seenBy: (n) => `👁 ${n} kişi gördü`,
  today: 'Bugün',
  yesterday: 'Dün',
  you: 'Sen',
  newMessage: (name) => `📟 ${name}`,
  noMembers: 'Birebir yazacak kimse yok. Önce arkadaş davet et.',
  dmEmpty: 'Henüz mesaj yok. İlk adımı at, ghostlanmazsın (muhtemelen).',
};

// Yazma kutusunda dönen ipuçları
export const PAGER_PLACEHOLDERS = [
  'Mesaj yaz…',
  'Bir şeyler yaz, sessizlik garip oldu…',
  'Plan kur, kimse gelmeyecek ama olsun…',
  'Buraya yazılanlar mahkemede kullanılabilir…',
  'Sesli mesaj yok. Şükret.',
];

// "Yazıyor..." satırı ({isim} otomatik doldurulur)
export const TYPING_LINES = [
  '{isim} tuşlara basıyor…',
  '{isim} roman yazıyor…',
  '{isim} yazıp siliyor, yazıp siliyor…',
  '{isim} bir şey itiraf edecek gibi…',
];

// Hata mesajları (sunucudan gelen kodların Türkçesi)
export const ERRORS = {
  gecersiz_davet: 'Bu davet linki geçersiz, kullanılmış ya da süresi dolmuş.',
  cok_fazla_deneme: 'Çok fazla deneme yaptın. 15 dakika sonra tekrar dene.',
  eposta_kayitli: 'Bu e-posta zaten kayıtlı. Giriş yap, sonra davet linkini yapıştır.',
  gecersiz_eposta: 'E-posta adresi geçerli görünmüyor.',
  zayif_sifre: 'Şifre en az 8 karakter olmalı.',
  zaten_uye: 'Zaten gruptasın.',
  giris_gerekli: 'Önce giriş yapmalısın.',
  yetkisiz: 'Bunun için yetkin yok.',
  gecersiz_isim: 'İsim 1-32 karakter olmalı.',
  son_yonetici: 'Son yöneticiyi üyeliğe düşüremezsin.',
  kendini_cikaramazsin: 'Kendini gruptan çıkaramazsın.',
  cok_hizli: 'Yavaş ol kovboy. Dakikada en fazla 30 mesaj.',
  yanit_gecersiz: 'Yanıtladığın mesaj artık yok.',
  'Invalid login credentials': 'E-posta ya da şifre yanlış.',
  ag: 'Bağlantı sorunu. İnternetini kontrol et.',
  bilinmeyen: 'Bir şeyler ters gitti. Tekrar dene.',
};
