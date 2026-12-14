// Türkiye saatiyle tarih yardımcıları.
const TZ = 'Europe/Istanbul';

/** Türkiye'de bu haftanın pazartesisi: 'YYYY-MM-DD' */
export function istanbulWeekStart(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short' })
      .formatToParts(date).map((p) => [p.type, p.value]),
  );
  const dayIdx = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }[parts.weekday] ?? 0;
  const d = new Date(Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day) - dayIdx));
  return d.toISOString().slice(0, 10);
}

/** <input type="datetime-local"> değeri (Türkiye saati) → ISO */
export function istanbulLocalToIso(value) {
  // value: '2026-12-20T21:30' — Türkiye UTC+3 (yaz saati yok)
  if (!value) return null;
  return new Date(`${value}:00+03:00`).toISOString();
}

/** ISO → datetime-local değeri (Türkiye saati) */
export function isoToIstanbulLocal(iso) {
  const d = new Date(new Date(iso).getTime() + 3 * 3600 * 1000);
  return d.toISOString().slice(0, 16);
}

/** "Cmt 20 Ara, 21:30" gibi kısa biçim */
export function shortDate(iso) {
  return new Intl.DateTimeFormat('tr-TR', {
    timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit',
  }).format(new Date(iso));
}

/** "3 saat sonra", "dün" gibi göreli zaman */
export function relative(iso) {
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat('tr', { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  return rtf.format(Math.round(diff / 86400), 'day');
}
