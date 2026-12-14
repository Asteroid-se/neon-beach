// Private bucket'lardaki dosyalar için kısa ömürlü imzalı (signed) adresler.
import { supabase } from './supabase.js';

const cache = new Map(); // "bucket/path" -> { url, exp }
const TTL = 60 * 60; // 1 saat

export async function signedUrl(bucket, path) {
  if (!path) return null;
  const key = `${bucket}/${path}`;
  const hit = cache.get(key);
  if (hit && hit.exp > Date.now() + 60_000) return hit.url;
  const { data, error } = await supabase.storage.from(bucket).createSignedUrl(path, TTL);
  if (error) return null;
  cache.set(key, { url: data.signedUrl, exp: Date.now() + TTL * 1000 });
  return data.signedUrl;
}

export async function signedUrls(bucket, paths) {
  const need = paths.filter((p) => p && !(cache.get(`${bucket}/${p}`)?.exp > Date.now() + 60_000));
  if (need.length) {
    const { data } = await supabase.storage.from(bucket).createSignedUrls(need, TTL);
    for (const row of data || []) {
      if (row.signedUrl) cache.set(`${bucket}/${row.path}`, { url: row.signedUrl, exp: Date.now() + TTL * 1000 });
    }
  }
  return Object.fromEntries(paths.map((p) => [p, cache.get(`${bucket}/${p}`)?.url ?? null]));
}

export async function upload(bucket, path, blob) {
  const { error } = await supabase.storage.from(bucket).upload(path, blob, {
    contentType: blob.type,
    cacheControl: '3600',
    upsert: false,
  });
  if (error) throw error;
  return path;
}

export async function remove(bucket, paths) {
  const list = paths.filter(Boolean);
  if (!list.length) return;
  await supabase.storage.from(bucket).remove(list);
  for (const p of list) cache.delete(`${bucket}/${p}`);
}
