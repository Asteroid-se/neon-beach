// Şehir ekranı arayüzü: bölge adı, radyo, mini harita, çevrimiçi sayısı, hız, menü, etkileşim butonu.
import { el, mount, toast } from '../lib/dom.js';
import { supabase } from '../lib/supabase.js';
import { state, isAdmin } from '../lib/state.js';
import { anySheetOpen, openSheet } from './sheet.js';
import { openProfile } from './profile.js';
import { openAdmin } from './admin.js';
import { avatarEl } from './common.js';
import { canOfferInstall, renderInstall } from './install.js';
import { createMinimap } from './minimap.js';
import { openMissions } from './panels/missions.js';
import { openCrimes } from './panels/crimes.js';
import { openSafehouse } from './panels/safehouse.js';
import { openBillboards } from './panels/billboards.js';
import { openRadio, radioTicker } from './panels/radio.js';
import { openMap } from './panels/map.js';
import { openGraphics } from './panels/graphics.js';
import { openSound } from './panels/sound.js';
import { openGarage } from './panels/garage.js';
import { REGIONS, PAGER, CAMERA_UI, HORN_UI, GARAGE_UI, AURA_UI } from '../content.js';
import { openPhotoMode, isPhotoMode } from './photo.js';
import { openPager, onPagerState, isPagerOpen, isPagerFullscreen, pagerThread } from './pager/pager.js';
import { startChat, onChat, totalUnread } from '../chat/data.js';
import { vibrate } from '../lib/device.js';
import { clearSplashCache } from './splash.js';
import { openNotifications } from './panels/notifications.js';
import { syncPush, setAppBadge, onOpenTarget } from '../push/client.js';
import { openRaces, driveTrack } from './panels/races.js';
import { createRaceHud } from './race-hud.js';
import { perfEnabled, createPerfMeter } from './perf-meter.js';
import { asteroidEgg } from './asteroid.js';
import { openAura, reasonText } from './panels/aura.js';
import { onCityData, onAuraRow, auraOf, auraLeader } from '../city/data.js';

const PANEL_FPS = 20;

export function renderCity(root, cityApi, { onLogout } = {}) {
  // Sade HUD: ekranda sadece sürerken gerekenler. Çağrı cihazı, kamera, "kimler şehirde" menüde.
  const regionEl = el('span', { class: 'region-name', text: '' });
  const clockEl = el('span', { class: 'hud-clock' });
  // haftanın aura birincisiysen bölge adının yanında küçük taç (yeni buton yok)
  const crownEl = el('span', { class: 'hud-crown', text: '♛', hidden: true, attrs: { title: AURA_UI.leader, 'aria-label': AURA_UI.leader } });
  const radio = radioTicker({ onOpen: () => openRadio() });
  const menuDot = el('span', { class: 'hud-dot', hidden: true }); // okunmamış mesaj
  const menuBtn = el('button', { class: 'icon-btn hud-menu', type: 'button', attrs: { 'aria-label': 'Menü' } }, el('span', { class: 'hud-menu-ico', attrs: { 'aria-hidden': 'true' } }), menuDot);
  menuBtn.addEventListener('click', openMenu);
  const onlineEl = el('span', { class: 'map-online', attrs: { 'aria-hidden': 'true' } });
  const minimap = createMinimap(cityApi, { onOpen: () => openMap(cityApi) });
  const mapWrap = el('div', { class: 'map-wrap' }, minimap.root, onlineEl);
  const navChip = el('div', { class: 'chip nav-chip', hidden: true });
  const speedEl = el('div', { class: 'speedo idle' }, el('b', { text: '0' }), el('span', { text: 'km/sa' }));
  const promptBtn = el('button', { class: 'btn interact-btn', type: 'button', hidden: true });
  const landscapeHint = el('div', { class: 'landscape-hint', text: '↻ Yarış için yan çevir', hidden: true });
  // Korna: basınca hemen çalar; 1,5 sn dolmadan tekrar basılırsa kısa titreşimle reddeder
  const hornBtn = el('button', { class: 'icon-btn hud-horn', type: 'button', text: 'korna', attrs: { 'aria-label': HORN_UI.button } });
  hornBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // joystick/kamera hareketlerine karışmasın
    if (cityApi.honk()) {
      hornBtn.classList.remove('pulse'); void hornBtn.offsetWidth; hornBtn.classList.add('pulse');
    } else vibrate(6);
  });
  hornBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cityApi.honk(); } });

  const hud = el('div', { class: 'city-hud' },
    el('div', { class: 'hud-left' },
      el('div', { class: 'hud-line' }, crownEl, regionEl, el('span', { class: 'hud-sep', text: '·' }), clockEl),
      radio.root,
    ),
    el('div', { class: 'hud-right' }, menuBtn, mapWrap, navChip),
    speedEl,
    hornBtn,
    promptBtn,
    landscapeHint,
  );
  const raceHud = createRaceHud(cityApi, { onAgain: (sum) => driveTrack(cityApi, sum.track.id, sum.raceId) });
  root.append(hud, raceHud.root, cityApi.controls.root);
  const perf = perfEnabled() ? createPerfMeter(cityApi.engine) : null;
  if (perf) root.append(perf.root);

  // ---- olaylar ----
  const on = (type, fn) => cityApi.events.addEventListener(type, (e) => fn(e.detail));
  let regionTimer;
  on('region', (r) => {
    regionEl.textContent = REGIONS[r] || '';
    regionEl.classList.remove('flash');
    void regionEl.offsetWidth;
    regionEl.classList.add('flash');
    clearTimeout(regionTimer);
  });
  // ---- aura ----
  const paintCrown = () => { crownEl.hidden = auraLeader() !== state.user.id; };
  paintCrown();
  const offAura = onCityData((kind) => { if (kind === 'aura' || kind === 'all' || kind === 'members') paintCrown(); });
  const offAuraRow = onAuraRow((row) => {
    if (row.member_id !== state.user.id || row.amount <= 0) return;
    const tpl = AURA_UI.gained[Math.floor(Math.random() * AURA_UI.gained.length)];
    toast(tpl.replace('{miktar}', row.amount.toLocaleString('tr-TR')).replace('{sebep}', reasonText(row.reason)), 'ok', 4200);
  });

  let onlineCount = 1;
  const setOnline = (list) => {
    onlineCount = list?.length || 1;
    onlineEl.textContent = `● ${onlineCount}`;
    minimap.root.setAttribute('aria-label', `Haritayı aç · ${onlineCount} çevrimiçi`);
  };
  setOnline(cityApi.online);
  on('presence', setOnline);
  on('mpstatus', (s) => onlineEl.classList.toggle('warn', s === 'hata'));

  let current = null;
  on('marker', (m) => {
    current = m;
    promptBtn.hidden = !m || cityApi.race.active;
    if (m) promptBtn.textContent = `${m.label} →`;
  });
  promptBtn.addEventListener('click', () => { if (current) runAction(current.action); });

  function runAction(a) {
    if (!a) return;
    if (a.type === 'missions') openMissions(cityApi, { focus: a.missionId });
    else if (a.type === 'crimes') openCrimes();
    else if (a.type === 'radio') openRadio();
    else if (a.type === 'billboards') openBillboards();
    else if (a.type === 'safehouse') openSafehouse(a.memberId, cityApi);
    else if (a.type === 'races') openRaces(cityApi, { track: a.track });
  }

  on('nav', (t) => {
    navChip.hidden = !t;
    if (t) {
      mount(navChip,
        el('span', { class: 'nav-label', text: `→ ${t.label}` }),
        el('span', { class: 'nav-dist' }),
        el('button', { class: 'nav-x', type: 'button', text: '✕', attrs: { 'aria-label': 'Rotayı iptal et' }, onclick: () => cityApi.navigateTo(null) }),
      );
    }
  });
  on('arrived', () => { /* titreşim zaten veriliyor */ });

  let speedAcc = 0;
  let wasOpen = false;
  let wasCapped = false;
  let moving = false, quiet = false;
  on('frame', ({ speed, navDist }) => {
    speedAcc += 1;
    // hız sadece hareket ederken; hızlı giderken üst yazılar geri çekilir (sürüş odağı)
    const kmh = Math.abs(speed) * 3.6;
    const mv = kmh >= 1, qt = kmh > 55;
    if (mv !== moving) { moving = mv; speedEl.classList.toggle('idle', !mv); }
    if (qt !== quiet) { quiet = qt; hud.classList.toggle('hud-quiet', qt); }
    if (speedAcc % 6 === 0) {
      speedEl.firstChild.textContent = String(Math.round(kmh));
      if (navDist !== null && !navChip.hidden) {
        const d = navChip.querySelector('.nav-dist');
        if (d) d.textContent = `${Math.round(navDist)} m`;
      }
    }
    const photo = isPhotoMode();
    const open = anySheetOpen() || isPagerFullscreen() || photo;
    if (open !== wasOpen) { wasOpen = open; cityApi.controls.setEnabled(!open); }
    // Panel şehrin üstünü kapatıyor: arkada 20 FPS yeter (fotoğraf modunda kamera akıcı kalmalı)
    const panelCap = open && !photo;
    if (panelCap !== wasCapped) { wasCapped = panelCap; cityApi.engine.limitFps('panel', panelCap ? PANEL_FPS : null); }
  });
  cityApi.engine.onUpdate((dt) => minimap.draw(dt));

  // ---- Kamera (menüde) ----
  const offCam = () => {};
  function openCameraMenu() {
    const { body, close } = openSheet({ title: CAMERA_UI.button });
    const opt = (key) => el('button', {
      class: 'menu-item', type: 'button', attrs: { 'aria-pressed': String(cityApi.rig.mode === key) },
      onclick: () => {
        close();
        if (key === 'foto') setTimeout(() => openPhotoMode(cityApi), 150);
        else cityApi.rig.setMode(key);
      },
    }, el('span', { class: 'ico', text: cityApi.rig.mode === key ? '◉' : '○' }),
    el('span', {}, el('div', { text: CAMERA_UI.modes[key].name }), el('div', { class: 'small muted', text: CAMERA_UI.modes[key].sub })));
    const rot = (dir, label, sign) => el('button', { class: 'btn btn-cyan', type: 'button', text: label, attrs: { 'aria-label': dir }, onclick: () => cityApi.rig.rotate(sign) });
    mount(body, el('div', { class: 'menu-list' }, opt('sehir'), opt('takip'), opt('foto')),
      cityApi.rig.mode === 'sehir' ? el('div', { class: 'row cam-rot-row' }, rot(CAMERA_UI.rotateLeft, '↺ sola', -1), rot(CAMERA_UI.rotateRight, 'sağa ↻', 1)) : null,
      el('p', { class: 'small muted', style: { marginTop: '12px' }, text: CAMERA_UI.hintRotate }));
  }

  // ---- Çağrı cihazı ----
  const paintBadge = () => {
    const n = totalUnread();
    menuDot.hidden = !n;
    menuDot.textContent = n > 9 ? '9+' : String(n);
    menuBtn.setAttribute('aria-label', n ? `Menü · ${n} okunmamış mesaj` : 'Menü');
    setAppBadge(n);
  };
  onChat((type, m) => {
    if (type === 'unread') paintBadge();
    if (type === 'incoming' && !(isPagerOpen() && pagerThread() === m.thread_key)) {
      const who = m.kind === 'system' ? '📰' : state.members.find((x) => x.id === m.sender)?.display_name ?? '?';
      const where = m.thread_key === 'grup' ? '' : ' (özel)';
      toast(`${PAGER.newMessage(who)}${where}: ${m.body ? m.body.slice(0, 60) : PAGER.photo}`);
      vibrate([25, 40, 25]);
    }
  });
  onPagerState((s) => {
    // tam ekran sohbet açıkken şehir çizilmez (pil); masaüstünde yan panelde şehir akmaya devam eder
    cityApi.engine.setPaused(s !== 'closed' && isPagerFullscreen());
    if (s === 'closed') cityApi.controls.setEnabled(!anySheetOpen());
  });
  startChat().then(paintBadge);

  // ---- Bildirimler: aboneliği tazele, bildirime dokununca ilgili ekranı aç ----
  syncPush();
  const offTarget = onOpenTarget((t) => {
    if (t.type === 'sohbet') {
      const ok = t.thread === 'grup' || (t.thread && t.thread.includes(state.user.id));
      openPager({ thread: ok ? t.thread : null });
    } else if (t.type === 'gorevler') openMissions(cityApi);
    else if (t.type === 'suclar') openCrimes();
    else if (t.type === 'yarislar') openRaces(cityApi, { tab: 'bahisli' });
  });

  // saat
  const tick = () => {
    clockEl.textContent = new Intl.DateTimeFormat('tr-TR', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit' }).format(new Date());
  };
  tick();
  const clockTimer = setInterval(tick, 15000);

  // dikey ekranda bir kez "yan çevir" önerisi (zorlamadan)
  const mq = matchMedia('(orientation: portrait) and (pointer: coarse)');
  if (mq.matches && !sessionStorage.getItem('ns_land_hint')) {
    sessionStorage.setItem('ns_land_hint', '1');
    landscapeHint.hidden = false;
    setTimeout(() => { landscapeHint.hidden = true; }, 4500);
  }

  function openOnline() {
    const { body } = openSheet({ title: 'Şehirde kimler var?' });
    const ids = new Set((cityApi.online || []).map((p) => p.id));
    ids.add(state.user.id);
    mount(body, el('div', { class: 'list' },
      state.members.map((m) => el('div', { class: 'list-item' },
        avatarEl(m),
        el('div', { class: 'grow' },
          el('div', { class: 'title', text: m.display_name }),
          el('div', { class: 'sub', text: ids.has(m.id) ? (m.id === state.user.id ? 'Sen · çevrimiçi' : 'Çevrimiçi · şehirde dolaşıyor') : 'Çevrimdışı' }),
        ),
        el('span', { class: `presence-dot${ids.has(m.id) ? ' on' : ''}` }),
      )),
    ));
  }

  function openMenu() {
    const { body, close } = openSheet({ title: 'Menü' });
    const item = (ico, text, fn, extra) => el('button', {
      class: 'menu-item', type: 'button', onclick: () => { close(); setTimeout(fn, 120); },
    }, el('span', { class: 'ico', text: '→' }), el('span', { class: 'grow', text }), extra || null);
    const unread = totalUnread();
    mount(body,
      el('div', { class: 'me-card' },
        avatarEl(state.profile),
        el('div', {},
          el('div', { class: 'name', text: state.profile.display_name }),
          el('div', { class: 'small muted', text: isAdmin() ? 'Yönetici' : 'Üye' }),
        ),
        asteroidEgg({ className: 'ast-menu' }),
      ),
      el('div', { class: 'menu-list' },
        item('📟', 'Çağrı cihazı', () => openPager(), unread ? el('span', { class: 'menu-count', text: unread > 99 ? '99+' : String(unread) }) : null),
        item('👥', 'Kimler şehirde', openOnline, el('span', { class: 'menu-count dim', text: String(onlineCount) })),
        item('🗺️', 'Harita', () => openMap(cityApi)),
        item('🎥', CAMERA_UI.button, openCameraMenu),
        item('📋', 'Görevler', () => openMissions(cityApi)),
        item('🏁', 'Yarışlar', () => openRaces(cityApi)),
        item('◆', AURA_UI.menu, openAura, el('span', { class: 'menu-count dim', text: auraOf(state.user.id).balance.toLocaleString('tr-TR') })),
        item('🚨', 'Aranıyor listesi', () => openCrimes()),
        item('🏠', "Safehouse'um", () => openSafehouse(state.user.id, cityApi)),
        item('🔧', GARAGE_UI.menu, () => openGarage(cityApi)),
        item('🖼️', 'Billboardlar', () => openBillboards()),
        item('📻', 'Radyo', () => openRadio()),
        item('🔔', 'Bildirimler', openNotifications),
        item('👤', 'Profilim', openProfile),
        item('🔊', 'Ses', openSound),
        item('⚙️', 'Grafik ayarı', () => openGraphics(cityApi)),
        item('🏡', 'Eve ışınlan', () => cityApi.respawnHome()),
        isAdmin() ? item('🛠️', 'Yönetim', openAdmin) : null,
        canOfferInstall() ? item('📲', 'Uygulamayı kur', () => {
          const r = document.getElementById('app');
          renderInstall(r, { onDone: () => location.reload() });
        }) : null,
        item('🚪', 'Çıkış yap', async () => {
          await clearSplashCache();
          localStorage.removeItem('ns_car_pos');
          await supabase.auth.signOut();
          onLogout?.();
          location.reload();
        }),
      ),
    );
  }

  return {
    destroy() { offAura(); offAuraRow(); clearInterval(clockTimer); offTarget(); offCam(); radio.destroy(); raceHud.destroy(); perf?.destroy(); perf?.root.remove(); hud.remove(); },
  };
}
