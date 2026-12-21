// Tarih/saat biçimleri (Türkiye saati)
import { PAGER, RACE_RESULT_LINES, RACE_EMPTY_LINES, DRIFT_RECORD_LINES, HOUSE_WEEK_LINES } from '../../content.js';
import { state } from '../../lib/state.js';

const TZ = 'Europe/Istanbul';
const clockFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });
const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const longFmt = new Intl.DateTimeFormat('tr-TR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });

export const shortClock = (iso) => clockFmt.format(new Date(iso));
export const dayKey = (iso) => dayFmt.format(new Date(iso));

/** "Bugün", "Dün" ya da "Pazartesi, 14 Aralık". short=true → bugün için boş */
export function dayLabel(iso, short = false) {
  const k = dayKey(iso);
  if (k === dayKey(Date.now())) return short ? '' : PAGER.today;
  if (k === dayKey(Date.now() - 86400000)) return PAGER.yesterday;
  if (short) return new Intl.DateTimeFormat('tr-TR', { timeZone: TZ, day: 'numeric', month: 'short' }).format(new Date(iso));
  return longFmt.format(new Date(iso));
}

// Sistem mesajları (yarış sonucu, drift rekoru): metin src/content.js'teki listelerden
// sunucunun seçtiği satır numarasıyla kurulur; bilinmeyen türlerde sunucunun yazdığı metin kalır.

const fillTpl = (tpl, d) => tpl.replace(/\{(\w+)\}/g, (_, k) => (d[k] === undefined || d[k] === null ? '' : String(d[k])));
const pickLine = (list, d) => list[Math.abs(Number(d.satir) || 0) % list.length];

export function systemText(m) {
  const d = m.system_data || {};
  if (m.system_type === 'yaris_sonuc') {
    if (!d.kazanan) return { ico: '🏁', text: fillTpl(pickLine(RACE_EMPTY_LINES, d), d) };
    const sure = d.sure_ms ? ` (${(d.sure_ms / 1000).toFixed(2)} sn)` : '';
    return { ico: '🏁', text: `${d.pist}${sure}: ${fillTpl(pickLine(RACE_RESULT_LINES, d), d)}`, sub: d.dilek ? `🏆 “${d.dilek}”` : '' };
  }
  if (m.system_type === 'drift_rekor') {
    const skor = Number(d.skor || 0).toLocaleString('tr-TR');
    return { ico: '🌀', text: fillTpl(pickLine(DRIFT_RECORD_LINES, d), { ...d, skor }).replace(/^🌀\s*/, '') };
  }
  if (m.system_type === 'haftanin_evi') {
    const isim = state.members.find((x) => x.id === d.member)?.display_name;
    if (isim) return { ico: '👑', text: fillTpl(HOUSE_WEEK_LINES[Math.abs(Number(d.likes) || 0) % HOUSE_WEEK_LINES.length], { isim, begeni: d.likes }) };
  }
  return { ico: '📰', text: m.body || '' };
}
