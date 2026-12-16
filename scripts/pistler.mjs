// src/config/race.js içindeki pistleri veritabanına yazan SQL'i üretir.
// Kullanım: npm run pistler  → çıkan SQL'i Supabase'de çalıştır (Claude'a "pistleri güncelle" de).
import { TRACKS, RACE, trackGates, trackMinMs } from '../src/config/race.js';

const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
const rows = TRACKS.map((t, i) => `  (${q(t.id)}, ${q(t.name)}, ${q(t.emoji)}, ${q(JSON.stringify(t.path))}::jsonb, ${q(JSON.stringify(trackGates(t)))}::jsonb, ${RACE.halfWidth}, ${RACE.gateRadius}, ${trackMinMs(t)}, ${i})`);
console.log(`insert into public.race_tracks (id, name, emoji, path, gates, half_width, gate_radius, min_ms, sort)
values
${rows.join(',\n')}
on conflict (id) do update set name = excluded.name, emoji = excluded.emoji, path = excluded.path, gates = excluded.gates,
  half_width = excluded.half_width, gate_radius = excluded.gate_radius, min_ms = excluded.min_ms, sort = excluded.sort;`);
