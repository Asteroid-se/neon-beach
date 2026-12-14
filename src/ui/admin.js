// Yönetici paneli: davet, bekleyen davetler, üyeler, açılış ekranı görselleri
import { el, mount, toast, withBusy, field, formatDate } from '../lib/dom.js';
import {
  createInvite, listInvites, revokeInvite, listMembers, setRole, removeMember,
  listSplashImages, addSplashImage, updateSplashImage, deleteSplashImage, errorText, inviteLink,
} from '../lib/api.js';
import { resizeImage } from '../lib/image.js';
import { upload, remove, signedUrls } from '../lib/storage.js';
import { state, setState } from '../lib/state.js';
import { openSheet } from './sheet.js';
import { avatarEl, confirmAction } from './common.js';
import { EMPTY_STATES, UI } from '../content.js';
import { vibrate } from '../lib/device.js';

export function openAdmin() {
  const { body } = openSheet({ title: 'Yönetim', full: true });

  const inviteSection = el('section', { class: 'section' });
  const pendingSection = el('section', { class: 'section' });
  const membersSection = el('section', { class: 'section' });
  const splashSection = el('section', { class: 'section' });
  mount(body, inviteSection, pendingSection, membersSection, splashSection);

  renderInviteForm(inviteSection, () => refreshPending(pendingSection));
  refreshPending(pendingSection);
  // Görsel listesi üye adlarını kullandığı için önce üyeleri yükle
  refreshMembers(membersSection).finally(() => refreshSplash(splashSection));
}

// ---------- Arkadaş ekle ----------
function renderInviteForm(root, onCreated) {
  const name = el('input', { class: 'input', type: 'text', maxLength: 32, placeholder: 'Arkadaşının adı', attrs: { autocomplete: 'off' } });
  const btn = el('button', { class: 'btn btn-block', type: 'submit', text: '✨ Davet linki oluştur' });
  const result = el('div');

  const form = el('form', {
    onsubmit: (e) => {
      e.preventDefault();
      const n = name.value.trim();
      if (!n) { name.focus(); return; }
      withBusy(btn, async () => {
        try {
          const token = await createInvite(n);
          const link = inviteLink(token);
          showResult(result, n, link);
          name.value = '';
          vibrate(20);
          onCreated();
        } catch (err) {
          toast(errorText(err), 'error');
        }
      });
    },
  }, field('İsim', name), btn);

  mount(root, el('h3', { class: 'section-title', text: 'Arkadaş ekle' }), form, result);
}

function showResult(root, name, link) {
  const msg = UI.whatsappInvite(name, link);
  const copyBtn = el('button', {
    class: 'btn btn-cyan', type: 'button', text: '📋 Kopyala',
    onclick: async () => {
      try {
        await navigator.clipboard.writeText(link);
        toast('Link kopyalandı', 'ok');
      } catch {
        toast('Kopyalanamadı; linke basılı tutup kopyala.', 'error');
      }
    },
  });
  const waBtn = el('a', {
    class: 'btn btn-green', text: '💬 WhatsApp',
    href: `https://wa.me/?text=${encodeURIComponent(msg)}`,
    attrs: { target: '_blank', rel: 'noopener noreferrer' },
  });
  const actions = el('div', { class: 'invite-actions' }, copyBtn, waBtn);
  if (navigator.share) {
    actions.appendChild(el('button', {
      class: 'btn btn-ghost', type: 'button', text: '↗ Paylaş', style: { gridColumn: '1 / -1' },
      onclick: () => navigator.share({ text: msg }).catch(() => {}),
    }));
  }
  mount(root, el('div', { class: 'invite-result' },
    el('div', { class: 'small', text: `${name} için tek kullanımlık link (7 gün geçerli):` }),
    el('div', { class: 'invite-link', text: link }),
    actions,
    el('p', { class: 'small muted', style: { margin: '10px 0 0' }, text: 'Bu link bir daha gösterilmez; kaybedersen iptal edip yenisini oluştur.' }),
  ));
}

// ---------- Bekleyen davetler ----------
async function refreshPending(root) {
  mount(root, el('h3', { class: 'section-title', text: 'Bekleyen davetler' }), el('div', { class: 'muted small', text: 'Yükleniyor…' }));
  try {
    const rows = await listInvites();
    const list = el('div', { class: 'list' });
    if (!rows.length) list.appendChild(el('div', { class: 'empty', text: EMPTY_STATES.invites }));
    for (const r of rows) {
      const cancel = el('button', {
        class: 'btn btn-danger btn-sm', type: 'button', text: 'İptal',
        onclick: () => withBusy(cancel, async () => {
          if (!confirmAction(`${r.name} için davet iptal edilsin mi?`)) return;
          try { await revokeInvite(r.id); refreshPending(root); } catch (e) { toast(errorText(e), 'error'); }
        }),
      });
      list.appendChild(el('div', { class: 'list-item' },
        el('span', { class: 'avatar', text: '✉', style: { background: 'var(--yellow)' } }),
        el('div', { class: 'grow' },
          el('div', { class: 'title', text: r.name }),
          el('div', { class: 'sub', text: `Son gün: ${formatDate(r.expires_at)}` }),
        ),
        el('div', { class: 'actions' }, cancel),
      ));
    }
    mount(root, el('h3', { class: 'section-title', text: 'Bekleyen davetler' }), list);
  } catch (e) {
    mount(root, el('h3', { class: 'section-title', text: 'Bekleyen davetler' }), el('div', { class: 'form-error', text: errorText(e) }));
  }
}

// ---------- Üyeler ----------
async function refreshMembers(root) {
  const title = el('h3', { class: 'section-title', text: 'Üyeler' });
  mount(root, title, el('div', { class: 'muted small', text: 'Yükleniyor…' }));
  try {
    const members = await listMembers();
    setState({ members });
    const list = el('div', { class: 'list' });
    if (!members.length) list.appendChild(el('div', { class: 'empty', text: EMPTY_STATES.members }));
    for (const m of members) {
      const me = m.id === state.user?.id;
      const roleBtn = el('button', {
        class: 'btn btn-ghost btn-sm', type: 'button',
        text: m.role === 'admin' ? 'Üye yap' : 'Yönetici yap',
        onclick: () => withBusy(roleBtn, async () => {
          const next = m.role === 'admin' ? 'member' : 'admin';
          if (!confirmAction(`${m.display_name} ${next === 'admin' ? 'yönetici' : 'normal üye'} olsun mu?`)) return;
          try { await setRole(m.id, next); refreshMembers(root); } catch (e) { toast(errorText(e), 'error'); }
        }),
      });
      const kickBtn = me ? null : el('button', {
        class: 'btn btn-danger btn-sm', type: 'button', text: 'Çıkar',
        onclick: () => withBusy(kickBtn, async () => {
          if (!confirmAction(`${m.display_name} gruptan çıkarılsın mı? Hesabı silinir; tekrar gelmesi için yeni davet gerekir.`)) return;
          try { await removeMember(m.id); toast('Üye çıkarıldı', 'ok'); refreshMembers(root); } catch (e) { toast(errorText(e), 'error'); }
        }),
      });
      list.appendChild(el('div', { class: 'list-item' },
        avatarEl(m),
        el('div', { class: 'grow' },
          el('div', { class: 'title' }, m.display_name, m.role === 'admin' ? el('span', { class: 'badge', text: 'YÖNETİCİ' }) : null),
          el('div', { class: 'sub', text: me ? 'Sen' : `Katıldı: ${formatDate(m.created_at)}` }),
        ),
        el('div', { class: 'actions' }, me ? null : roleBtn, kickBtn),
      ));
    }
    mount(root, title, list);
  } catch (e) {
    mount(root, title, el('div', { class: 'form-error', text: errorText(e) }));
  }
}

// ---------- Açılış ekranı görselleri ----------
async function refreshSplash(root) {
  const title = el('h3', { class: 'section-title', text: 'Açılış ekranı görselleri' });
  const fileInput = el('input', { type: 'file', accept: 'image/*', hidden: true });
  const addBtn = el('button', { class: 'btn btn-cyan btn-block', type: 'button', text: '🖼 Görsel ekle', onclick: () => fileInput.click() });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0];
    fileInput.value = '';
    if (!file) return;
    await withBusy(addBtn, async () => {
      try {
        const img = await resizeImage(file, { maxSize: 1600, quality: 0.82 });
        openSplashEditor({ blob: img.blob, ext: img.ext }, () => refreshSplash(root));
      } catch (e) {
        toast(errorText(e), 'error');
      }
    });
  });

  mount(root, title, el('div', { class: 'muted small', text: 'Yükleniyor…' }));
  try {
    const rows = await listSplashImages();
    const urls = await signedUrls('splash', rows.map((r) => r.storage_path));
    const grid = el('div', { class: 'splash-grid' });
    for (const r of rows) {
      const who = state.members.find((m) => m.id === r.member_id)?.display_name;
      grid.appendChild(el('button', {
        class: 'splash-thumb', type: 'button', attrs: { 'aria-label': `Düzenle: ${who || 'görsel'}` },
        onclick: () => openSplashEditor({ row: r, url: urls[r.storage_path] }, () => refreshSplash(root)),
      },
      el('img', { src: urls[r.storage_path] || '', alt: '', loading: 'lazy', style: { objectPosition: `${r.focus_x * 100}% ${r.focus_y * 100}%` } }),
      el('span', { class: 'cap', text: who || r.caption || '—' }),
      ));
    }
    mount(root, title,
      el('p', { class: 'small muted', text: 'Her açılışta rastgele biri gösterilir. Görsele dokunup kimin olduğunu, alt yazıyı ve odak noktasını ayarla.' }),
      rows.length ? grid : el('div', { class: 'empty', text: EMPTY_STATES.splash }),
      el('div', { style: { marginTop: '12px' } }, addBtn),
      fileInput,
    );
  } catch (e) {
    mount(root, title, el('div', { class: 'form-error', text: errorText(e) }));
  }
}

/** Yeni ya da mevcut açılış görselini düzenle: üye, alt yazı, odak noktası */
function openSplashEditor({ blob, ext, row, url }, onSaved) {
  const isNew = !row;
  const previewUrl = isNew ? URL.createObjectURL(blob) : url;
  const { body, close } = openSheet({
    title: isNew ? 'Yeni açılış görseli' : 'Görseli düzenle',
    full: true,
    onClose: () => { if (isNew) URL.revokeObjectURL(previewUrl); },
  });

  let fx = row?.focus_x ?? 0.5;
  let fy = row?.focus_y ?? 0.5;

  const img = el('img', { src: previewUrl, alt: 'Önizleme' });
  const dot = el('span', { class: 'focus-dot' });
  const picker = el('div', { class: 'focus-picker', attrs: { 'aria-label': 'Odak noktasını seçmek için dokun' } }, img, dot);
  const phonePrev = el('img', { src: previewUrl, alt: '' });
  const widePrev = el('img', { src: previewUrl, alt: '' });

  function placeDot() {
    const r = img.getBoundingClientRect();
    const pr = picker.getBoundingClientRect();
    dot.style.left = `${r.left - pr.left + fx * r.width}px`;
    dot.style.top = `${r.top - pr.top + fy * r.height}px`;
    const pos = `${(fx * 100).toFixed(1)}% ${(fy * 100).toFixed(1)}%`;
    phonePrev.style.objectPosition = pos;
    widePrev.style.objectPosition = pos;
  }
  img.addEventListener('load', placeDot);
  const ro = new ResizeObserver(placeDot);
  ro.observe(picker);

  picker.addEventListener('pointerdown', (e) => {
    const setFrom = (ev) => {
      const r = img.getBoundingClientRect();
      fx = Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width));
      fy = Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height));
      placeDot();
    };
    setFrom(e);
    picker.setPointerCapture(e.pointerId);
    const move = (ev) => setFrom(ev);
    const up = () => { picker.removeEventListener('pointermove', move); picker.removeEventListener('pointerup', up); vibrate(10); };
    picker.addEventListener('pointermove', move);
    picker.addEventListener('pointerup', up);
  });

  const memberSelect = el('select', { class: 'input' },
    el('option', { value: '', text: '— Kimse / genel —' }),
    ...state.members.map((m) => el('option', { value: m.id, text: m.display_name, selected: m.id === row?.member_id })),
  );
  const caption = el('input', { class: 'input', type: 'text', maxLength: 80, placeholder: 'Kısa alt yazı (isteğe bağlı)', value: row?.caption || '' });

  const saveBtn = el('button', {
    class: 'btn btn-block', type: 'button', text: 'Kaydet',
    onclick: () => withBusy(saveBtn, async () => {
      const patch = {
        member_id: memberSelect.value || null,
        caption: caption.value.trim() || null,
        focus_x: Number(fx.toFixed(3)),
        focus_y: Number(fy.toFixed(3)),
      };
      try {
        if (isNew) {
          const path = `${crypto.randomUUID()}.${ext}`;
          await upload('splash', path, blob);
          try {
            await addSplashImage({ ...patch, storage_path: path });
          } catch (e) {
            await remove('splash', [path]);
            throw e;
          }
        } else {
          await updateSplashImage(row.id, patch);
        }
        toast('Kaydedildi', 'ok');
        ro.disconnect();
        close();
        onSaved();
      } catch (e) {
        toast(errorText(e), 'error');
      }
    }),
  });

  const delBtn = isNew ? null : el('button', {
    class: 'btn btn-danger btn-block', type: 'button', text: 'Görseli sil',
    onclick: () => withBusy(delBtn, async () => {
      if (!confirmAction('Bu görsel silinsin mi?')) return;
      try {
        await deleteSplashImage(row.id);
        await remove('splash', [row.storage_path]);
        ro.disconnect();
        close();
        onSaved();
      } catch (e) {
        toast(errorText(e), 'error');
      }
    }),
  });

  mount(body,
    el('p', { class: 'small muted', text: 'Görselin üstüne dokunarak odak noktasını seç (genelde yüz). Dikey telefonda kırpma bu noktaya göre yapılır.' }),
    picker,
    el('div', { class: 'crop-previews' },
      el('div', {}, el('div', { class: 'small muted', text: 'Telefon' }), el('div', { class: 'crop-preview phone' }, phonePrev)),
      el('div', {}, el('div', { class: 'small muted', text: 'Yatay' }), el('div', { class: 'crop-preview wide' }, widePrev)),
    ),
    field('Kimin?', memberSelect),
    field('Alt yazı', caption),
    el('div', { class: 'stack' }, saveBtn, delBtn),
  );
}
