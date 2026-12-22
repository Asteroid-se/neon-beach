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

// Kimse tur atmadan biten yarış ({pist})
export const RACE_EMPTY_LINES = [
  '{pist} yarışı bitti. Kimse tur atmadı. Bahisler kumbaraya gitti.',
  '{pist}: katılımcılar trafikte kaldı. Yarış iptal değil, sadece hüzünlü.',
  '{pist} yarışında kazanan yok. Pist bile sıkıldı.',
  '{pist} bitti, kimse gelmedi. "Geliyorum" diyenler hâlâ yolda.',
];

// Haftanın drift rekoru ({isim}, {skor})
// Haftanın Evi sohbet duyurusu ({isim}, {begeni}). Satır, beğeni sayısına göre seçilir.
export const HOUSE_WEEK_LINES = [
  'Haftanın Evi: {isim}! {begeni} beğeniyle bir hafta boyunca taç onda.',
  '{isim} emlak piyasasını salladı: {begeni} beğeni, bir haftalık taç.',
  'Şehrin en havalı adresi bu hafta {isim}. {begeni} kişi onayladı, gerisi kıskanç.',
  '{isim} tacı taktı. {begeni} beğeni. Komşular perdeleri kapattı.',
  'Belediye açıkladı: Haftanın Evi {isim}. {begeni} beğeni. İtiraz eden kendi evini tasarlasın.',
];

export const DRIFT_RECORD_LINES = [
  '🌀 {isim} haftanın drift rekorunu kırdı: {skor} puan. Lastikler taziye kabul ediyor.',
  '🌀 {isim} {skor} puanla yan yan gitti. Fizik kuralları istifa etti.',
  '🌀 Yeni drift rekoru: {isim}, {skor} puan. Sigorta şirketi telefonu kapattı.',
  '🌀 {isim} asfaltı kaligrafiye çevirdi: {skor} puan.',
  '🌀 {skor} puan! {isim} artık düz gitmeyi unuttu.',
];

// Yarış ve drift ekranları
export const RACE_UI = {
  title: 'Yarışlar',
  tabs: { pistler: 'Pistler', bahisli: 'Bahisli', drift: 'Drift' },
  drive: 'Sür',
  driveRace: 'Yarışta sür',
  ghost: 'Hayalet',
  ghostModes: { kendi: 'Kendi rekorum', grup: 'Grup rekoru', yok: 'Yok' },
  myBest: 'Rekorun',
  groupTop: 'Grubun en iyi 5\'i',
  noLaps: 'Henüz tur yok. İlk rekor bedava.',
  length: (m) => `${m} m`,
  countdownGo: 'BAS!',
  gate: (i, n) => `Kapı ${i}/${n}`,
  lap: (n) => `Tur ${n}`,
  best: 'En iyi',
  offTrack: 'PİST DIŞI · ceza işliyor',
  invalid: 'Kapı atlandı · tur geçersiz. Başlangıca dön.',
  finish: 'bitir',
  teleported: 'Pist başına ışınlandın. Kemerleri bağla.',
  lapSaved: 'Tur kaydedildi',
  lapPb: 'Kişisel rekor',
  lapRecord: 'Grup rekoru',
  lapInvalid: 'Geçersiz tur',
  lapError: 'Tur kaydedilemedi',
  resultsTitle: (name) => `${name} · sonuçlar`,
  resultsEmpty: 'Hiç tur tamamlanmadı. Pist seni tanımadı bile.',
  again: 'Tekrar sür',
  close: 'Kapat',
  penalty: (s) => `+${s} sn ceza`,
  // bahisli
  openRaces: 'Açık yarışlar',
  noOpen: 'Açık bahisli yarış yok. Birileri cesaret etsin.',
  newRace: 'Yeni bahisli yarış aç',
  pickTrack: 'Pist',
  endsAt: 'Bitiş',
  presets: [['1 saat', 60], ['3 saat', 180], ['1 gün', 1440]],
  custom: 'Başka zaman',
  create: 'Yarışı aç',
  created: 'Yarış açıldı. Herkese haber gitti.',
  endsIn: (t) => `Bitiş ${t}`,
  by: (n) => `${n} açtı`,
  wishPh: 'Kazanırsam… (ör. herkes bana döner ısmarlar)',
  wishLabel: 'Dileğin (kazanırsan billboard\'a çıkar)',
  join: 'Yarışa gir',
  saveWish: 'Dileği güncelle',
  joined: 'Kaydoldun. Şimdi git tur at.',
  entrants: 'Katılanlar',
  noEntrants: 'Henüz kimse girmedi.',
  leader: 'Lider',
  finished: 'Biten yarışlar',
  winner: (n) => `kazanan · ${n}`,
  noWinner: 'Kazanan yok',
  billboardTitle: 'SON YARIŞIN KAZANANI',
  billboardEmpty: ['SON YARIŞ', 'Kazanan: henüz yok'],
  // drift
  driftTitle: 'Bu haftanın drift tablosu',
  driftEmpty: 'Bu hafta kimse yan gitmedi. Şehir fazla düz.',
  driftHow: 'Hızlıyken direksiyonu sonuna kadar kır, frene dokun: araba kayar. Kesintisiz drift çarpanı büyütür, sert çarpışma zinciri sıfırlar.',
  driftMine: 'Haftalık en iyin',
  driftUnit: 'puan',
};

export const DRIFT_UI = {
  label: 'DRIFT',
  unit: 'puan',
  bank: (n) => `+${n} puan`,
  record: 'Haftanın drift rekoru',
  broke: [
    '💥 Zincir koptu. Puan buharlaştı.',
    '💥 Duvar kazandı.',
    '💥 Drift bitti, kaporta başladı.',
    '💥 O puan artık sigortanın.',
  ],
};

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
  'Sessizlik garip oldu…',
  'Plan kur, kimse gelmez…',
  'Mahkemede kullanılabilir…',
  'Sesli mesaj yok. Şükret.',
];

// "Yazıyor..." satırı ({isim} otomatik doldurulur)
export const TYPING_LINES = [
  '{isim} tuşlara basıyor…',
  '{isim} roman yazıyor…',
  '{isim} yazıp siliyor, yazıp siliyor…',
  '{isim} bir şey itiraf edecek gibi…',
];

// ---------- Kamera ve fotoğraf modu ----------
export const CAMERA_UI = {
  button: 'Kamera',
  modes: {
    sehir: { name: 'Şehir', sub: 'Yukarıdan bakış. ↺ ↻ ile ya da iki parmakla döndür, sıkıştırıp yaklaş.' },
    takip: { name: 'Takip', sub: 'Arabanın arkasında. Yarış kamerası.' },
    foto: { name: 'Fotoğraf modu', sub: 'Şehir durur. Açıyı bul, filtre seç, çek.' },
  },
  rotateLeft: 'Sola döndür',
  rotateRight: 'Sağa döndür',
  hintRotate: 'İki parmakla yana kaydır: döndür · Sıkıştır: yaklaş · Çift dokun: sıfırla',
};

export const PHOTO_UI = {
  exit: 'Çık',
  shoot: 'Çek',
  frame: 'Çerçeve',
  hint: 'Tek parmak: etrafında dön · İki parmak: kaydır ve yaklaş',
  hintDesktop: 'Sürükle: dön · Sağ tık/Shift + sürükle: kaydır · Tekerlek: yaklaş',
  filters: { yok: 'Doğal', vhs: 'VHS', gunbatimi: 'Gün batımı', neon: 'Neon', sb: 'S/B' },
  save: 'kaydet',
  share: 'paylaş',
  billboard: 'billboard\'a as',
  again: '↩ yeni çekim',
  captionPh: 'Billboard altyazısı (isteğe bağlı)',
  billboardDone: 'Billboard\'da. Artık bütün şehir bunu görmek zorunda.',
  saved: [
    'Kaydedildi. Galerin artık daha estetik.',
    'Fotoğraf kaydedildi. 1986\'dan beri böyle kare görülmedi.',
    'Kaydedildi. Profil fotoğrafı yapmazsan ayıp.',
    'Kare cebinde. Filtreyi kimseye söyleme.',
  ],
  shareTitle: 'Neon Sahil\'den bir kare',
  shareFail: 'Paylaşılamadı. Kaydet\'i dene.',
  frameDate: (d) => d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }),
};

// ---------- Bildirimler (push) ----------
// Telefona düşen bildirimlerin metinleri. Listelerden rastgele biri seçilir.
// {isim}, {metin}, {baslik}, {zaman}, {aciklama}, {yildiz} yerine gerçek bilgi gelir.
// NOT: Bunları değiştirdikten sonra bildirim fonksiyonunun da yeniden yüklenmesi gerekir
// (`npm run push-metinleri` + fonksiyon deploy'u). Claude'a "bildirim metinlerini güncelle" demen yeter.
export const PUSH_TEXTS = {
  mesaj: {
    grupBaslik: '📡 {isim} · Grup frekansı',
    ozelBaslik: '📟 {isim} (özel)',
    sistemBaslik: '📰 Neon Sahil',
    foto: [
      '📷 Fotoğraf attı. Muhtemelen yemek.',
      '📷 Bir fotoğraf geldi. Kanıt olabilir.',
      '📷 Görsel delil sunuldu.',
      '📷 Fotoğraf. Açmadan önce etrafına bak.',
      '📷 Yine ekran görüntüsü. Biri yakalandı.',
    ],
  },
  gorev: {
    baslik: [
      '📋 Yeni görev: {baslik}',
      '📋 Operasyon var: {baslik}',
      '📋 {isim} plan kurdu: {baslik}',
      '📋 Görev düştü: {baslik}',
    ],
    govde: [
      '{zaman}. Gelmeyen bir sonraki görevin konusu olur.',
      '{zaman}. "Yoldayım" deyip evden çıkmamak suçtur.',
      '{zaman}. Bahane kabul edilmez, sadece mazeret.',
      '{zaman}. Kabul et ya da sonsuza dek sorgulan.',
      '{zaman}. Bu bildirimi görmezden gelmek de bir seçim.',
    ],
  },
  suc: {
    baslik: [
      '🚨 Hakkında suç önerildi',
      '🚨 Neon Sahil polisi seni arıyor',
      '🚨 Dosyan açıldı',
      '🚨 Biri seni ihbar etti',
    ],
    govde: [
      '"{aciklama}" · {yildiz}⭐ Oylama başladı. Avukatını ara.',
      '"{aciklama}" · {yildiz}⭐ Kim önerdi? Söylemiyoruz. Çok şey bilen kişi az yaşar.',
      '"{aciklama}" · {yildiz}⭐ Saklanacak safehouse arıyorsan, zaten biliyorlar.',
      '"{aciklama}" · {yildiz}⭐ İtiraz hakkın var. Dinleyen yok ama var.',
      '"{aciklama}" · {yildiz}⭐ Annene söylemedik. Henüz.',
    ],
  },
  yaris: {
    acildi: {
      baslik: ['🏁 {isim} bahisli yarış açtı', '🏁 Yarış var: {pist}', '🏁 {pist} pistinde bahis açıldı'],
      govde: [
        'Bitiş: {zaman}. Dileğini yaz, en iyi turunu at.',
        'Bitiş: {zaman}. Kazananın dileği billboard\'a çıkar. Kaybeden susar.',
        'Bitiş: {zaman}. Gaz pedalını ısıt.',
        'Bitiş: {zaman}. "Lag vardı" bahanesi önceden reddedilmiştir.',
      ],
    },
    son_saat: {
      baslik: ['⏳ {pist}: son 1 saat', '⏳ Yarış bitiyor: {pist}', '⏳ Son çağrı: {pist}'],
      govde: [
        'Rekorunu geliştirmek için son şans.',
        'Bir saat sonra billboard sahibini buluyor.',
        'Lider rahat uyumasın.',
        'Şimdi tur atmazsan bir hafta dinlersin.',
      ],
    },
    bitti: {
      baslik: ['🏆 {kazanan} kazandı: {pist}', '🏆 {pist} bitti', '🏆 Kazanan belli: {kazanan}'],
      govde: [
        'Dilek: "{dilek}". Gereği yapılsın.',
        'Billboard\'a çıktı: "{dilek}". İtiraz kabul edilmez.',
        '"{dilek}" artık şehir kanunu.',
        'Diğerleri "lag vardı" diyor. Dilek: "{dilek}".',
      ],
    },
    bos: {
      baslik: ['🏁 {pist} bitti', '🏁 Yarış sessizce bitti'],
      govde: ['Kimse tur atmadı. Bahisler kumbaraya.', 'Katılımcılar trafikte kaldı. Kazanan yok.'],
    },
  },
  // Haftanın Evi: kazanana 'sen', diğerlerine 'herkes'
  ev: {
    sen: {
      baslik: ['👑 Haftanın Evi senin', '👑 Taç sende', '👑 Emlak piyasası seni konuşuyor'],
      govde: [
        '{begeni} beğeni. Bir hafta boyunca evinin üstünde taç var. Mütevazı ol. Olamazsın, biliyoruz.',
        '{begeni} beğeniyle kazandın. Komşular pencereden bakıp iç çekiyor.',
        '{begeni} beğeni. Kira artırmayı düşünme, ev senin zaten.',
        'Şehrin en iyi evi: seninki. {begeni} kişi onayladı, gerisi kıskanç.',
      ],
    },
    herkes: {
      baslik: ['👑 Haftanın Evi: {isim}', '👑 {isim} tacı kaptı', '👑 Bu hafta {isim} kazandı'],
      govde: [
        '{begeni} beğeni. Gidip içeri bak, ilham al, sonra kıskan.',
        '{begeni} beğeniyle kazandı. Senin halın bu kadar güzel mi? Değil.',
        'Taç bir hafta onda. Sen de evini tasarla, flamingo ekle, umut et.',
        '{begeni} beğeni. Emlakçılar onu arıyor, seni aramıyor.',
        'Bir hafta boyunca şehrin en havalı adresi. {begeni} beğeni.',
      ],
    },
  },
  test: {
    baslik: ['📟 Test bildirimi', '📟 Bip bip!', '📟 Çağrı cihazı çalışıyor'],
    govde: [
      'Bunu görüyorsan çağrı cihazın çalışıyor. Artık kaçamazsın.',
      'Sinyal tamam. Bundan sonra "görmedim" bahanesi geçersiz.',
      'Bip. Bu bir test. Gerçek bir acil durumda yine de kimse gelmez.',
      'Frekans açık. Gruptakiler artık seni her an rahatsız edebilir.',
    ],
  },
};

// Safehouse içi (ziyaret): beğeni, kupa rafı, Haftanın Evi
export const INTERIOR_UI = {
  enter: 'içeri gir →',
  leave: 'dışarı çık',
  title: (name) => `${name} · içeride`,
  mine: 'Senin evin',
  like: 'beğen',
  unlike: 'beğeniyi geri al',
  likes: (n) => (n ? `Bu hafta ${n} beğeni` : 'Bu hafta henüz beğeni yok'),
  ownNote: 'Kendi evini beğenemezsin. Narsisizmin de bir sınırı var.',
  weekRule: 'Her eve haftada bir beğeni. Pazartesi 12:00\'de en çok beğenilen ev Haftanın Evi olur.',
  crown: 'Haftanın Evi',
  crownSub: (n) => `${n} beğeniyle bir hafta boyunca taç bu evde.`,
  trophies: 'Kupa rafı',
  trophyNames: { yaris: 'yarış zaferi', drift: 'drift rekoru', ev: 'Haftanın Evi' },
  noTrophies: [
    'Raf bomboş. Toz bile kazanmamış.',
    'Kupa yok. Ama katılım belgesi ruhen var.',
    'Burası kupa rafı. Şimdilik sadece raf.',
    'Bir yarış kazan, raf utanmasın.',
  ],
  emptyRoom: [
    'İçeride hiçbir şey yok. Belki de hepsi kafasında.',
    'Ev boş. Ya çok minimalist ya da haciz geldi.',
    'Buraya sadece yankı taşınmış.',
    'Eşya yok, sadece vibe var.',
  ],
  liked: [
    'Beğendin. Ev sahibi bunu bilecek.',
    'Beğeni bırakıldı. Emlak değeri arttı.',
    'Oy kullanıldı. Demokrasi bu.',
    'Beğendin. Şimdi sen de evini tasarla, kıskanç.',
  ],
  likedOwn: 'Senin evin. Beğenileri burada görürsün.',
  drag: 'Sürükle: etrafına bak',
};

// Aura ekonomisi (Aşama 8). Miktarlar src/config/economy.js'de.
export const AURA_UI = {
  menu: 'Aura',
  title: 'Aura',
  balance: 'Bakiyen',
  unit: 'aura',
  amount: (n) => `${n > 0 ? '+' : ''}${Number(n).toLocaleString('tr-TR')} aura`,
  week: 'Bu haftanın sıralaması',
  weekNote: 'Sıralama bu hafta kazanılana bakar; harcamak seni düşürmez. Pazartesi sıfırlanır.',
  leader: 'Haftanın aura birincisi',
  history: 'Son hareketlerin',
  how: 'Nasıl kazanılır?',
  reasons: {
    yaris_birinci: 'Bahisli yarış birinciliği',
    yaris_katilim: 'Bahisli yarışa katılım',
    drift_birinci: 'Haftanın drift birincisi',
    haftanin_evi: 'Haftanın Evi',
    kovala_yakala: 'Kaçağı yakaladın',
    kovala_kacis: 'Polisten kaçtın',
    kaset: 'Kaset buldun',
  },
  // kazanınca ekranda çıkan kısa yazı ({miktar} ve {sebep} doldurulur)
  gained: [
    '+{miktar} aura: {sebep}. Ego şişti.',
    '+{miktar} aura. {sebep}. Annen gurur duyar, belki.',
    '{sebep}: +{miktar} aura. Vibe check geçildi.',
    '+{miktar} aura geldi. {sebep}. Harcama, biriktir. Ya da harca.',
    '{sebep}. +{miktar} aura. Sigma hareketi.',
  ],
  // geçmişi boşken
  emptyHistory: [
    'Hiç aura yok. Sıfır. Nötr. Bej.',
    'Defterin bomboş. Bir yarış kazan, bir ev beğendir.',
    'Aura: 0. Ruh hali: NPC.',
    'Burası boş. Kazandıkça dolar. Şimdilik sadece dolar.',
  ],
  // bu hafta kimse kazanmamışken
  emptyWeek: [
    'Bu hafta kimse aura kazanmadı. Şehir uykuda.',
    'Sıralama boş. İlk aurayı kapan taçı da kapar.',
    'Bu hafta herkes eşit: sıfır. Komünizm başarılı.',
    'Kimse bir şey yapmadı. Tipik pazartesi.',
  ],
};

// Bildirim ayarları paneli
export const NOTIFY = {
  title: 'Bildirimler',
  intro: 'Uygulama kapalıyken bile telefonuna mesaj, görev ve suç bildirimi gelsin.',
  enable: 'çağrı cihazını aç',
  enabling: 'Bağlanıyor…',
  enabled: 'Bu cihaz bildirim alıyor ✓',
  test: 'Test bildirimi gönder',
  testSent: 'Gönderildi. Birkaç saniye içinde düşer.',
  testWait: 'Dakikada bir test. Çağrı cihazının da dinlenmeye hakkı var.',
  events: { mesaj: 'Yeni mesaj', gorev: 'Yeni görev', suc: 'Hakkımda suç önerisi', yaris: 'Bahisli yarışlar', ev: 'Haftanın Evi' },
  devices: 'Bildirim alan cihazların',
  thisDevice: 'bu cihaz',
  remove: 'Kaldır',
  removeConfirm: 'Bu cihaz artık bildirim almasın mı?',
  noDevices: 'Henüz hiçbir cihaz bağlı değil. Ses yok, sessizlik var. Şimdilik.',
  denied: 'Bildirim izni kapalı. iPhone\'da Ayarlar → Bildirimler → Neon Sahil yolundan açabilirsin.',
  deniedWeb: 'Bildirim izni kapalı. Adres çubuğundaki kilit/ayar simgesinden bu site için bildirimlere izin ver, sonra tekrar dene.',
  subscribeFail: 'Push servisine bağlanılamadı. İnternetini kontrol edip biraz sonra tekrar dene.',
  iosHome: 'iPhone\'da bildirim için uygulamayı ana ekrana eklemen lazım: Safari\'de Paylaş → Ana Ekrana Ekle, sonra oradan aç.',
  iosOld: 'Bildirim için iOS 16.4 veya üstü gerekiyor. Telefonun biraz 1986\'da kalmış.',
  unsupported: 'Bu tarayıcı bildirimleri desteklemiyor. Chrome, Safari (ana ekran) veya Firefox dene.',
};

// ---------- Ses (Aşama 6) ----------
export const AUDIO_UI = {
  title: 'Ses',
  volume: 'Ses seviyesi',
  mute: 'Sessiz',
  muteSub: 'Her şey susar. Kornalar dahil. Huzur.',
  ambient: 'Ortam sesleri',
  ambientSub: 'Neon vızıltısı, dalgalar, (yakında) yağmur.',
  test: 'kornamı dene',
  notReady: 'Ses henüz açılmadı. Ekrana bir kez dokun.',
  iosNote: 'iPhone\'da yan taraftaki sessiz anahtarı açıksa ses gelmez. Spotify çalıyorsa üstüne karışır, durdurmaz.',
};

// ---------- Garaj ----------
export const GARAGE_UI = {
  title: 'Garaj',
  menu: 'Garaj',
  tabs: { renk: 'Renk', neon: 'Alt neon', jant: 'Jant', spoiler: 'Spoiler', plaka: 'Plaka', korna: 'Korna' },
  customColor: 'Özel renk',
  noGlow: 'Yok',
  wheels: { klasik: 'Klasik', yildiz: 'Yıldız', tel: 'Tel jant', disk: 'Disk' },
  spoilers: { yok: 'Yok', kucuk: 'Dudak', kanat: 'Kanat', gt: 'GT' },
  horns: { kendi: 'Kendi sesim', klasik: 'Klasik', kamyon: 'Kamyon', kaz: 'Kaz', disko: 'Disko', gemi: 'Vapur' },
  platePh: 'En fazla 9 harf/rakam',
  plateHint: 'Büyük harf, rakam, boşluk ve tire. Küfür filtresi var, denemeye değmez.',
  save: 'kaydet',
  cancel: 'Vazgeç',
  locked: 'Kilitli',
  raceBusy: 'Yarışın ortasında kaporta değişmez. Önce bitir.',
  unsaved: 'Kaydedilmemiş değişiklik var. Çıkarsan gider.',
  // kaydedince rastgele biri
  saved: [
    'Kaydedildi. Şehir artık seni uzaktan tanıyor.',
    'Yeni kasa. Aynı sürücü, aynı vasat park.',
    'Kaydedildi. Bu jantlarla yavaş gitmek yasak.',
    'Tamam. Kaportayı çizen ölür.',
    'Kaydedildi. Arkadaşların şu an kıskanıyor (kanıt yok).',
  ],
};

// ---------- Kişisel korna ----------
export const HORN_UI = {
  button: 'Korna',
  sectionMine: 'Kendi kornan',
  none: 'Henüz kaydın yok. Kayıt yoksa seçtiğin hazır korna çalar.',
  have: (sec) => `Kayıtlı korna · ${sec} sn`,
  record: '◉ kaydet · en fazla 2,5 sn',
  recording: '◉ kayıtta… durdurmak için dokun',
  listen: '▶ dinle',
  useIt: 'bunu kullan',
  again: '↩ yeniden',
  remove: 'kaydımı sil',
  removed: 'Korna silindi. Artık hazır korna çalıyor.',
  tooShort: 'Çok kısa. Biraz daha uzun bağır.',
  tooBig: 'Kayıt çok büyük geldi. Daha kısa dene.',
  noMic: 'Mikrofon izni yok. Tarayıcı ayarlarından izin ver.',
  noRecorder: 'Bu tarayıcı ses kaydedemiyor.',
  cantDecode: 'Bu cihaz kaydı çalamadı; burada yerine hazır korna çalacak.',
  presetsTitle: 'Hazır kornalar (kaydın yoksa ya da bunu seçersen)',
  hint: 'Korna 40 m içindeki arkadaşlarının telefonunda çalar.',
  // kayıt kaydedilince rastgele biri
  saved: [
    'Korna kaydedildi. Komşular bunu hak etmedi.',
    'Kaydedildi. 40 metre içindeki herkes artık senin sesinle uyanacak.',
    'Sesin artık bir silah.',
    'Kaydedildi. Telif hakkı sende, sorumluluk da.',
  ],
  cooldown: 'Yavaş. Korna da yoruluyor.',
};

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
  cihaz_yok: 'Önce bu cihazda çağrı cihazını aç.',
  oturum_yok: 'Yarış oturumu bulunamadı. Pistten çıkıp yeniden başla.',
  tur_gecersiz: 'Tur verisi bozuk geldi. Bir daha dene.',
  cok_hizli_tur: 'Bu tur fizik kurallarına göre imkânsız. Işınlanma yasak.',
  tur_cok_uzun: 'Tur 3 dakikayı geçti. Bu yarış değil, gezinti.',
  zaman_tutmuyor: 'Turun süresi saatle tutmadı. Sunucu kandırılmaz.',
  hiz_tutmuyor: 'Bu hızda giden araba yok. Turbo hilesi reddedildi.',
  kapi_atlandi: 'Kapılardan biri atlanmış. Kestirme yok.',
  yaris_bitti: 'Bu yarış bitmiş. Bir sonrakine.',
  yarisa_kayitli_degil: 'Önce dileğini yazıp yarışa gir.',
  yaris_zamani: 'Bitiş en erken 10 dakika, en geç 7 gün sonra olabilir.',
  cok_yaris: 'Aynı anda en fazla 3 açık yarış olabilir.',
  gecersiz_dilek: 'Dilek 1-60 karakter olmalı.',
  drift_gecersiz: 'Drift puanı tutmadı.',
  tasarim_gecersiz: 'Bu tasarım geçersiz. Uygulamayı yenileyip tekrar dene.',
  ev_gecersiz: 'Bu ev tasarımı geçersiz. Uygulamayı yenileyip tekrar dene.',
  ic_gecersiz: 'İç mekânda kurallara uymayan bir eşya var. Biri halının altına bir şey saklamış.',
  kendi_evin: 'Kendi evini beğenemezsin. Narsisizmin de bir sınırı var.',
  bahce_gecersiz: 'Bahçede bir şey yerine sığmıyor ya da poster fotoğrafı silinmiş. Kontrol edip tekrar kaydet.',
  tabela_gecersiz: 'Tabela en fazla 16 harf olabilir.',
  safehouse_yok: 'Henüz bir parselin yok. 12 parselin hepsi dolu olabilir.',
  plaka_gecersiz: 'Plaka 1-9 karakter olmalı: harf, rakam, boşluk ve tire.',
  plaka_uygunsuz: 'Bu plaka filtreye takıldı. Trafik polisi de güldü ama olmaz.',
  korna_gecersiz: 'Korna kaydı kabul edilmedi (en fazla 2,5 sn ve 200 KB).',
  mikrofon_yok: HORN_UI.noMic,
  kayit_yok: HORN_UI.noRecorder,
  'The object exceeded the maximum allowed size': 'Kayıt çok büyük. Daha kısa dene.',
  gecersiz: 'Geçersiz istek.',
  bilinmeyen: 'Bir şeyler ters gitti. Tekrar dene.',
};

// ---------- Nova Edge: asteroid ve hata ekranı ----------
export const ASTEROID_UI = {
  label: 'Asteroidi yok et',
  counter: (n) => `yok edilen asteroid: ${n}`,
};

// Bağlantı/yükleme hatası ekranı. Espri önce, ne yapılacağı sonra.
export const ERROR_SCREEN = {
  path: '~/neon_sahil: bağlanamadı',
  titleStart: 'Bu bağlantı bir asteroid tarafından ',
  titleEm: 'yok edildi.',
  hint: 'Sorun sürerse biraz bekleyip tekrar dene. Asteroid sezonu genelde kısa sürer.',
  retry: 'tekrar dene →',
};

// ---------- Safehouse tasarımcısı (Aşama 7) ----------
export const SAFEHOUSE_UI = {
  title: 'Tasarla',
  open: 'tasarla →',
  tabs: { stil: 'Stil', yapi: 'Yapı', renk: 'Renk & Neon', bahce: 'Bahçe', ic: 'İç mekân' },
  styles: {
    deco: { name: 'Art Deco villa', sub: 'Kanatlı cephe, teras, Miami tavrı.' },
    motel: { name: 'Motel bungalovu', sub: 'Tek kat, tente, otoparka bakar.' },
    penthouse: { name: 'Penthouse kulesi', sub: 'Dört kat, cam cephe, helikopter pisti.' },
    kulube: { name: 'Sahil kulübesi', sub: 'Kazık ayaklar, yuvarlak pencere, kum.' },
    loft: { name: 'Garaj-loft', sub: 'Garaj kapısı, çatı havuzu, endüstriyel.' },
    karavan: { name: 'Karavan', sub: 'Tekerlekli ev. Kira yok, sabit adres de yok.' },
  },
  floors: 'Kat sayısı',
  floorsShort: 'kat',
  shift: 'Kat düzeni',
  shifts: ['düz', 'basamaklı', 'kayık'],
  roof: 'Çatı',
  roofs: { teras: 'Düz teras', havuz: 'Çatı havuzu', kubbe: 'Kubbe', egik: 'Eğik çatı', heli: 'Helikopter pisti' },
  window: 'Pencereler',
  windows: { serit: 'Şerit', yuvarlak: 'Yuvarlak', kemer: 'Kemerli', cam: 'Cam cephe' },
  extras: 'Ekler',
  extrasList: { balkon: 'Balkon', sutun: 'Sütunlar', garaj: 'Garaj kapısı', merdiven: 'Dış merdiven', tente: 'Tente' },
  palettes: 'Hazır paletler',
  paletteNames: { gunbatimi: 'Gün batımı', miami: 'Miami', gece: 'Gece', nane: 'Nane', atari: 'Atari', flamingo: 'Flamingo', kaset: 'Kaset', vhs: 'VHS' },
  targets: { ana: 'ana', ikinci: 'ikinci', vurgu: 'vurgu', neon: 'neon', tabela: 'tabela' },
  customColor: 'Özel renk',
  neonPlaces: 'Neon yerleri',
  neonPlaceNames: { cati: 'Çatı kenarı', pencere: 'Pencere çizgisi', kose: 'Köşe şeritleri', kapi: 'Kapı' },
  neonEffect: 'Neon efekti',
  neonEffects: { sabit: 'sabit', nabiz: 'nabız', yanip: 'yanıp sön', gokkusagi: 'gökkuşağı' },
  lowGfxNote: 'Grafik: Düşük seçiliyken neon efektleri durur.',
  sign: 'Tabela yazısı',
  signPh: 'En fazla 16 harf',
  undo: 'Geri al',
  redo: 'İleri al',
  random: 'rastgele',
  save: 'kaydet',
  cancel: 'vazgeç',
  locked: 'Kilitli',
  raceBusy: 'Yarışın ortasında inşaat olmaz. Önce bitir.',
  // ---- Bahçe ----
  garden: {
    add: 'Ekle',
    names: {
      palmiye: 'Palmiye', havuz: 'Havuz', flamingo: 'Flamingo', sezlong: 'Şezlong', cit: 'Çit',
      posta: 'Posta kutusu', park: 'Park yeri', bayrak: 'Bayrak', poster: 'Dev poster',
    },
    count: (n, max) => `${n}/${max} obje`,
    mapHint: 'Objeye dokun, sürükle. Üst taraf ev, alt taraf yol.',
    house: 'EV',
    road: 'YOL',
    selected: 'Seçili',
    left: 'Sola', right: 'Sağa', up: 'Eve doğru', down: 'Yola doğru',
    rotate: 'döndür', remove: 'kaldır',
    full: 'Bahçe doldu. 24 obje yeter, bu bir bahçe, Ikea değil.',
    noSpot: 'Bunun için boş yer kalmadı. Bir şeyleri kaldır.',
    blocked: 'Oraya sığmıyor.',
    posterOne: 'Tek poster yeter. Ego da bir yere kadar.',
    posterNeedsPhoto: 'Poster için önce safehouse\'una fotoğraf ekle.',
    pickPhoto: 'Postere hangi fotoğraf?',
    lowNote: 'Grafik: Düşük seçiliyken küçük objeler görünmez, havuz dalgalanmaz.',
    // boş bahçede çıkan satır
    emptyLines: [
      'Bahçe bomboş. Çim bile sıkıldı.',
      'Burası çok minimalist. Fazla minimalist.',
      'Bir flamingo her şeyi değiştirir.',
      'Bahçesiz ev, kasetsiz walkman gibi.',
    ],
  },
  // ---- İç mekân (editör sekmesi) ----
  room: {
    names: {
      kanepe: 'Kanepe', arcade: 'Atari makinesi', tv: 'Tüplü TV', kaset: 'Kaset rafı',
      bitki: 'Bitki', hali: 'Halı', neon: 'Neon yazı', foto: 'Duvar fotoğrafı',
    },
    count: (n, max) => `${n}/${max} eşya`,
    mapHint: 'Eşyaya dokun, sürükle. Üst şerit arka duvar, sol şerit yan duvar.',
    back: 'ARKA DUVAR',
    side: 'YAN',
    wall: 'Duvarı değiştir',
    full: 'Oda doldu. 20 eşya yeter, burası depo değil.',
    noSpot: 'Bunun için boş yer kalmadı. Bir şeyleri kaldır.',
    max: (name, n) => `En fazla ${n} ${name}. Abartma.`,
    needsPhoto: 'Duvara asmak için önce safehouse\'una fotoğraf ekle.',
    pickPhoto: 'Duvara hangi fotoğraf?',
    neonNote: 'Neon yazı, tabela yazını taşır.',
    lowNote: 'Grafik: Düşük seçiliyken içeride ışık efekti yok.',
    emptyLines: [
      'Oda bomboş. Yankı yapıyor.',
      'Minimalizm değil bu, taşınma günü.',
      'Bir kanepe koy da misafir otursun.',
      'Atari makinesiz ev, joysticksiz atari gibi.',
    ],
  },
  // "rastgele"ye basınca rastgele biri
  randomLines: [
    'Mimar zar attı. Sonuçtan o sorumlu değil.',
    'Yeni ev. Belediye ne der bilmiyoruz.',
    'Rastgele ama karizmatik.',
    'Bu ev 1986\'da çok konuşulurdu.',
    'İmar planı: yok. Vibe: var.',
  ],
  // kaydedince rastgele biri
  saved: [
    'Kaydedildi. Komşular şu an kıskançlıktan pencereyi kapattı.',
    'Ev hazır. Kira yok, aura var.',
    'Kaydedildi. Emlakçılar seni arıyor.',
    'Tamam. Bu cephe artık şehrin kimliği.',
    'Kaydedildi. Tapu yok ama neon var.',
  ],
};
