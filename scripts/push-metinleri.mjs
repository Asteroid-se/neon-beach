// src/content.js içindeki PUSH_TEXTS'i bildirim fonksiyonuna kopyalar.
// Kullanım: npm run push-metinleri  (sonra push-gonder fonksiyonu yeniden deploy edilir)
import { writeFileSync } from 'node:fs';
import { PUSH_TEXTS } from '../src/content.js';

const out = new URL('../supabase/functions/push-gonder/metinler.js', import.meta.url);
writeFileSync(out, `// OTOMATİK ÜRETİLDİ: src/content.js → PUSH_TEXTS. Elle değiştirme, \`npm run push-metinleri\` çalıştır.\nexport default ${JSON.stringify(PUSH_TEXTS, null, 2)};\n`);
console.log('yazıldı:', out.pathname);
