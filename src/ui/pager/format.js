// Tarih/saat biçimleri (Türkiye saati)
import { PAGER } from '../../content.js';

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
