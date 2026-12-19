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
import { REGIONS, PAGER, CAMERA_UI, HORN_UI, GARAGE_UI } from '../content.js';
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

const PANEL_FPS = 20;

export function renderCity(root, cityApi, { onLogout } = {}) {
  const regionEl = el('div', { class: 'region-name', text: '' });
  const clockEl = el('div', { class: 'hud-clock' });
  const radio = radioTicker({ onOpen: () => openRadio() });
  const onlineEl = el('button', { class: 'chip online-chip', type: 'button', onclick: openOnline, attrs: { 'aria-label': 'Çevrimiçi üyeler' } });
  const menuBtn = el('button', { class: 'icon-btn hud-menu', type: 'button', attrs: { 'aria-label': 'Menü' }, text: '☰', onclick: openMenu });
  const pagerBadge = el('span', { class: 'hud-badge', hidden: true });
  const pagerBtn = el('button', { class: 'icon-btn hud-pager', type: 'button', attrs: { 'aria-label': 'Çağrı cihazı' }, onclick: () => openPager() }, el('span', { text: '📟' }), pagerBadge);
  const camBtn = el('button', { class: 'icon-btn hud-cam', type: 'button', attrs: { 'aria-label': CAMERA_UI.button }, text: '🎥', onclick: openCameraMenu });
  const rotL = el('button', { class: 'icon-btn cam-rot-btn', type: 'button', attrs: { 'aria-label': CAMERA_UI.rotateLeft }, text: '↺', onclick: () => cityApi.rig.rotate(-1) });
  const rotR = el('button', { class: 'icon-btn cam-rot-btn', type: 'button', attrs: { 'aria-label': CAMERA_UI.rotateRight }, text: '↻', onclick: () => cityApi.rig.rotate(1) });
  const rotRow = el('div', { class: 'cam-rot' }, rotL, rotR);
  const minimap = createMinimap(cityApi, { onOpen: () => openMap(cityApi) });
  const navChip = el('div', { class: 'chip nav-chip', hidden: true });
  const speedEl = el('div', { class: 'speedo' }, el('b', { text: '0' }), el('span', { text: 'km/sa' }));
  const promptBtn = el('button', { class: 'btn interact-btn', type: 'button', hidden: true });
  const landscapeHint = el('div', { class: 'landscape-hint', text: '↻ Yarış için yan çevir', hidden: true });
  // Korna: basınca hemen çalar; 1,5 sn dolmadan tekrar basılırsa kısa titreşimle reddeder
  const hornBtn = el('button', { class: 'icon-btn hud-horn', type: 'button', text: '📯', attrs: { 'aria-label': HORN_UI.button } });
  hornBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // joystick/kamera hareketlerine karışmasın
    if (cityApi.honk()) {
      hornBtn.classList.remove('pulse'); void hornBtn.offsetWidth; hornBtn.classList.add('pulse');
    } else vibrate(6);
  });
  hornBtn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); cityApi.honk(); } });

  const hud = el('div', { class: 'city-hud' },
    el('div', { class: 'hud-left' }, regionEl, clockEl, radio.root),
    el('div', { class: 'hud-right' },
      el('div', { class: 'row-tight' }, onlineEl, pagerBtn, camBtn, menuBtn),
      el('div', { class: 'map-col' }, minimap.root, rotRow),
      navChip,
    ),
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
  const setOnline = (list) => {
    const n = list?.length || 1;
    mount(onlineEl, el('span', { text: `● ${n}` }), el('span', { class: 'online-label', text: ' çevrimiçi' }));
  };
  setOnline(cityApi.online);
  on('presence', setOnline);
  on('mpstatus', (s) => onlineEl.classList.toggle('warn', s === 'hata'));

  let current = null;
  on('marker', (m) => {
    current = m;
    promptBtn.hidden = !m || cityApi.race.active;
    if (m) promptBtn.textContent = `${m.emoji}  ${m.label}`;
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
        el('span', { class: 'nav-label', text: `➜ ${t.label}` }),
        el('span', { class: 'nav-dist' }),
        el('button', { class: 'nav-x', type: 'button', text: '✕', attrs: { 'aria-label': 'Rotayı iptal et' }, onclick: () => cityApi.navigateTo(null) }),
      );
    }
  });
  on('arrived', () => { /* titreşim zaten veriliyor */ });

  let speedAcc = 0;
  let wasOpen = false;
  let wasCapped = false;
  on('frame', ({ speed, navDist }) => {
    speedAcc += 1;
    if (speedAcc % 6 === 0) {
      speedEl.firstChild.textContent = String(Math.round(Math.abs(speed) * 3.6));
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

  // ---- Kamera ----
  const paintCam = () => {
    const m = cityApi.rig.mode;
    rotRow.hidden = m !== 'sehir';
    camBtn.textContent = CAMERA_UI.modes[m]?.icon || '🎥';
  };
  const offCam = cityApi.rig.onChange(paintCam);
  paintCam();
  function openCameraMenu() {
    const { body, close } = openSheet({ title: `🎥 ${CAMERA_UI.button}` });
    const opt = (key) => el('button', {
      class: 'menu-item', type: 'button', attrs: { 'aria-pressed': String(cityApi.rig.mode === key) },
      onclick: () => {
        close();
        if (key === 'foto') setTimeout(() => openPhotoMode(cityApi), 150);
        else cityApi.rig.setMode(key);
      },
    }, el('span', { class: 'ico', text: CAMERA_UI.modes[key].icon }),
    el('span', {}, el('div', { text: CAMERA_UI.modes[key].name }), el('div', { class: 'small muted', text: CAMERA_UI.modes[key].sub })));
    mount(body, el('div', { class: 'menu-list' }, opt('sehir'), opt('takip'), opt('foto')),
      el('p', { class: 'small muted', style: { marginTop: '12px' }, text: CAMERA_UI.hintRotate }));
  }

  // ---- Çağrı cihazı ----
  const paintBadge = () => {
    const n = totalUnread();
    pagerBadge.hidden = !n;
    pagerBadge.textContent = n > 99 ? '99+' : String(n);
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
    const item = (ico, text, fn) => el('button', {
      class: 'menu-item', type: 'button', onclick: () => { close(); setTimeout(fn, 120); },
    }, el('span', { class: 'ico', text: ico }), el('span', { text }));
    mount(body,
      el('div', { class: 'me-card' },
        avatarEl(state.profile),
        el('div', {},
          el('div', { class: 'name', text: state.profile.display_name }),
          el('div', { class: 'small muted', text: isAdmin() ? 'Yönetici' : 'Üye' }),
        ),
      ),
      el('div', { class: 'menu-list' },
        item('📟', 'Çağrı cihazı', () => openPager()),
        item('🗺️', 'Harita', () => openMap(cityApi)),
        item('📋', 'Görevler', () => openMissions(cityApi)),
        item('🏁', 'Yarışlar', () => openRaces(cityApi)),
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
    destroy() { clearInterval(clockTimer); offTarget(); offCam(); radio.destroy(); raceHud.destroy(); perf?.destroy(); perf?.root.remove(); hud.remove(); },
  };
}
