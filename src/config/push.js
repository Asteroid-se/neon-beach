// Bildirim (push) ayarları
export const PUSH = {
  // VAPID açık anahtarı: gizli değildir, tarayıcının push aboneliği için gerekir.
  // Gizli eşi sadece Supabase'deki "push-gonder" fonksiyonunun gizli ayarındadır.
  vapidPublicKey: 'BC7u-Z0Kbn9-efbtv97ACs19zuIurDsciZzQ0KsmZRkZdQRTrBsPlLhmoK6z-5kZcLolxAoF_hG8mvkaq0b1-Y4',
  // Kullanıcının açıp kapatabildiği olaylar (veritabanındaki private.push_toggle_events ile aynı)
  events: ['mesaj', 'gorev', 'suc', 'yaris', 'ev'],
};
