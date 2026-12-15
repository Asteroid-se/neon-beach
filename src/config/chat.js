// ÇAĞRI CİHAZI AYARLARI
export const CHAT = {
  pageSize: 50,             // bir seferde yüklenen mesaj sayısı
  maxLength: 1000,          // mesaj uzunluğu (sunucu da aynı sınırı uygular)
  photoMaxSize: 1280,       // fotoğraf en uzun kenar (piksel)
  photoQuality: 0.8,
  typingEvery: 2.5,         // "yazıyor" sinyali en sık kaç saniyede bir gider
  typingShowFor: 4,         // gelen "yazıyor" kaç saniye görünür
  // Tepki emojileri — sunucuda da aynı liste var (migration'da değişirse burayı da değiştir)
  reactions: ['😂', '🔥', '💀', '🫡', '❤️', '👀'],
};
