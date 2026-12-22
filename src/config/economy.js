// AURA EKONOMİSİ — kazanılan miktarlar ve (Aşama 8B'de) fiyatlar.
// Asıl rakamlar sunucuda (private.aura_rates). Buradakiler sadece ekranda gösterilir;
// değiştirmek istersen ikisinin de değişmesi gerekir (Claude'a söylemen yeter).

export const AURA_RATES = {
  yaris_birinci: 300,   // bahisli yarışı kazanmak
  yaris_katilim: 50,    // bahisli yarışta en az bir geçerli tur
  drift_birinci: 200,   // haftanın drift birincisi (pazartesi 12:00)
  haftanin_evi: 250,    // Haftanın Evi seçilmek
  kovala_yakala: 150,   // kovalamacada kaçağı yakalamak (8C)
  kovala_kacis: 200,    // kovalamacada 10 dk kaçmak (8C)
  kaset: 100,           // kaset bulmak (Aşama 9)
};

// Ekranda "nasıl kazanılır" listesinin sırası (henüz gelmeyenler gizli)
export const AURA_SHOWN = ['yaris_birinci', 'yaris_katilim', 'drift_birinci', 'haftanin_evi'];

export const AURA = {
  historyLimit: 20,     // Aura sayfasındaki son hareket sayısı
  boardLimit: 30,       // haftalık tabloda en fazla kişi
};
