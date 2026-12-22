// AntFarm 互動發光蟻巢主程式：
// 整合雙費洛蒙網格、4 大地下腔室、8 種發光螞蟻、5 款餌料、巨顎兵蟻對峙、
// 觀察暖燈、保濕噴霧、全息鏡像模式與跨屏 AntfarmLink

import { ANTFARM_CONFIG, FOOD_TYPES, FOOD_TYPE_ORDER } from '../shared/config.js';
import { initI18n } from '../shared/i18n.js';
import { AntfarmLink } from '../shared/link.js';
import { MSG_TYPE, generateRoomCode, getOrCreateRoomCode } from '../shared/protocol.js';
import { renderQRToCanvas } from '../shared/qrcode.js';
import { AntfarmAudio } from './audio.js';
import { AntColony } from './colony.js';
import { FoodSystem } from './foods.js';
import { AntfarmHabitat } from './habitat.js';
import { PheromoneGrid } from './pheromones.js';
import { ANT_SPECIES } from './species.js';

const canvas = document.getElementById('antfarm-canvas');
const ctx = canvas.getContext('2d');
const stageWrap = document.getElementById('stage-wrap');
const connBadge = document.getElementById('conn-badge');
const roomPill = document.getElementById('room-pill');
const envBadge = document.getElementById('env-badge');
const statsLine = document.getElementById('stats-line');
const toastEl = document.getElementById('toast');
const antCardEl = document.getElementById('ant-card');

const modeButtons = document.querySelectorAll('.seg-btn');
const btnTheme = document.getElementById('btn-theme');
const btnDay = document.getElementById('btn-day');
const btnTrail = document.getElementById('btn-trail');
const btnSkirmish = document.getElementById('btn-skirmish');
const btnLamp = document.getElementById('btn-lamp');
const btnMist = document.getElementById('btn-mist');
const btnFoodType = document.getElementById('btn-food-type');
const btnSpecies = document.getElementById('btn-species');
const btnSound = document.getElementById('btn-sound');
const btnInlineJar = document.getElementById('btn-inline-jar');
const btnQr = document.getElementById('btn-qr');

const speciesPanel = document.getElementById('species-panel');
const speciesListEl = document.getElementById('species-list');
const btnCloseSpecies = document.getElementById('btn-close-species');
const presetButtons = document.querySelectorAll('.preset-btn');

const inlineDrawer = document.getElementById('inline-jar-drawer');
const inlineIframe = document.getElementById('inline-jar-iframe');
const btnCloseDrawer = document.getElementById('btn-close-drawer');

const qrModal = document.getElementById('qr-modal');
const qrCanvas = document.getElementById('qr-canvas');
const qrUrlText = document.getElementById('qr-url-text');
const qrHint = document.getElementById('qr-hint');
const qrRoomCodeEl = document.getElementById('qr-room-code');
const qrModeToggle = document.getElementById('btn-qr-mode');
const linkOpenJar = document.getElementById('link-open-jar');
const btnCopyUrl = document.getElementById('btn-copy-url');
const btnNewRoom = document.getElementById('btn-new-room');
const btnCloseQr = document.getElementById('btn-close-qr');

let viewMode = 'wide';
let foodIdx = 0;
let drawTrailMode = false;
let roomCode = getOrCreateRoomCode('tank');
let localServerInfo = null;
let qrUseHttps = true;
let currentShareUrl = '';
let toastTimer = null;

function clampNum(v, min, max, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : fallback;
}

function showToast(text) {
  toastEl.textContent = text;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2300);
}

const audio = new AntfarmAudio();
const habitat = new AntfarmHabitat();
const pheromones = new PheromoneGrid(10);
const foods = new FoodSystem();
const link = new AntfarmLink('tank', { room: roomCode });

const colony = new AntColony(habitat, foods, pheromones, {
  onHarvest: (info) => {
    audio.playHarvest();
    link.send(MSG_TYPE.HARVEST, info, 'jar');
  },
  onSkirmish: (info) => {
    showToast(`⚔️ ${info.defender} 擊退了外來偵察蟻！`);
    link.send(MSG_TYPE.SKIRMISH, info, 'jar');
  },
  onHatch: (info) => {
    audio.playHatch();
    const roleLabel = info.caste === 'soldier' ? '巨顎兵蟻' : '工蟻';
    showToast(`🥚 育嬰室羽化：新的 ${info.species}${roleLabel} 誕生！`);
    link.send(MSG_TYPE.HATCH, info, 'jar');
  },
  onClash: () => audio.playClash(),
});

function syncRoomUI() {
  roomPill.textContent = `房號 ${roomCode}`;
  qrRoomCodeEl.textContent = roomCode;
  linkOpenJar.href = `./jar.html?room=${encodeURIComponent(roomCode)}`;
}
syncRoomUI();

// ---------- 遠端手機 3D 道具箱訊息 ----------
link.on(MSG_TYPE.FEED, (data) => {
  const count = Math.round(clampNum(data?.count, 1, 6, 1));
  const angle = clampNum(data?.angleDeg, -90, 90, 0);
  const xNorm = data?.xNorm != null
    ? clampNum(data.xNorm, 0.05, 0.95, 0.5)
    : 0.5 + clampNum(angle / 75, -1, 1, 0) * 0.34;
  const rawFood = data?.foodType;
  const foodType = FOOD_TYPES[rawFood] ? rawFood : FOOD_TYPE_ORDER[foodIdx];
  foods.spawn(xNorm * habitat.w, count, foodType, habitat);
  audio.playDrop();
});

link.on(MSG_TYPE.TRAIL, (data) => {
  if (data?.active === false) return;
  const x = clampNum(data?.xNorm, 0, 1, 0.5) * habitat.w;
  const y = clampNum(data?.yNorm, 0, 1, 0.24) * habitat.h;
  const kind = data?.kind === 'toHome' || data?.kind === 'alarm' ? data.kind : 'toFood';
  pheromones.paintTrail(x, y, 22, kind);
  audio.playTrail();
});

link.on(MSG_TYPE.LAMP, (data) => {
  const on = Boolean(data?.on);
  const xNorm = clampNum(data?.xNorm, 0, 1, 0.5);
  const yNorm = clampNum(data?.yNorm, 0, 1, 0.55);
  habitat.setLamp(on, xNorm, yNorm);
  btnLamp.textContent = on ? '🔦 觀察暖燈：開' : '🔦 觀察暖燈：關';
  btnLamp.classList.toggle('active', on);
});

link.on(MSG_TYPE.MIST, (data) => {
  const xNorm = clampNum(data?.xNorm, 0, 1, 0.5);
  const strength = clampNum(data?.strength, 0.1, 3.0, 1.0);
  habitat.sprayMist(xNorm, strength);
  audio.playMist();
  showToast('💦 保濕噴霧滋潤土層！育嬰室與菌圃成長加速');
});

link.on(MSG_TYPE.KNOCK, (data) => {
  const strength = clampNum(data?.strength, 0.2, 2.5, 1.0);
  const ent = habitat.nodes.entrance;
  habitat.triggerKnock(ent.x, ent.y);
  pheromones.paintTrail(ent.x, ent.y, 38 * strength, 'alarm', 0.95);
  audio.playKnock();
  if (strength >= 0.85 && colony.triggerSkirmish()) {
    showToast('⚔️ 敲擊警戒波！外來偵察蟻逼近，巨顎兵蟻出動！');
  } else {
    showToast('🪵 輕敲玻璃，巢口釋放赤紅警戒波！');
  }
});

link.on('presence', (p) => {
  const viaTag = p.transport === 'cf-ws' ? 'CF 全球即時' : (p.transport === 'sse' ? '區網' : 'P2P');
  if (p.remoteCount > 0) {
    connBadge.textContent = `已連線 ${p.remoteCount} 台手機 (${viaTag})`;
    connBadge.classList.add('online');
  } else if (p.hasLocalPeer) {
    connBadge.textContent = '內嵌 3D 道具箱已連動';
    connBadge.classList.add('online');
  } else if (p.wsConnected || p.p2pReady) {
    connBadge.textContent = `待命 ${viaTag} · 房號 ${p.room}`;
    connBadge.classList.remove('online');
  } else {
    connBadge.textContent = '單機試玩中';
    connBadge.classList.remove('online');
  }
});

// ---------- 頂部控制列 ----------
modeButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    viewMode = btn.dataset.mode;
    modeButtons.forEach((b) => b.classList.toggle('active', b === btn));
    stageWrap.classList.remove('mode-wide', 'mode-mini', 'mode-holo');
    stageWrap.classList.add(`mode-${viewMode}`);
    resizeCanvas();
  });
});

btnTheme.addEventListener('click', () => {
  const next = habitat.theme === 'amber' ? 'crystal' : 'amber';
  habitat.setTheme(next);
  btnTheme.textContent = next === 'amber' ? '🏜️ 琥珀沙層' : '💠 幽藍晶洞';
  showToast(next === 'amber' ? '🏜️ 已切換：琥珀沙層' : '💠 已切換：幽藍晶洞');
});

btnDay.addEventListener('click', () => {
  habitat.setDay(!habitat.isDay);
  btnDay.textContent = habitat.isDay ? '☀️ 晨光白天' : '🌙 深夜活躍';
  btnDay.classList.toggle('active', habitat.isDay);
  showToast(habitat.isDay ? '☀️ 白天微光觀察模式' : '🌙 深夜活躍模式：蟻群加速巡邏');
});

btnTrail.addEventListener('click', () => {
  drawTrailMode = !drawTrailMode;
  btnTrail.textContent = drawTrailMode ? '✨ 畫費洛蒙：開' : '✨ 畫費洛蒙：關';
  btnTrail.classList.toggle('active', drawTrailMode);
  showToast(drawTrailMode ? '✨ 在畫布拖曳即可手繪費洛蒙光軌引導工蟻！' : '已切回點擊投餌模式');
});

btnSkirmish.addEventListener('click', () => {
  if (colony.triggerSkirmish()) {
    showToast('⚔️ 外來偵察蟻現身右側地表！巨顎兵蟻衝出迎戰！');
  } else {
    showToast('⚔️ 場上已有多隻外來偵察蟻正在對峙中！');
  }
});

btnLamp.addEventListener('click', () => {
  const on = !habitat.lamp.on;
  habitat.setLamp(on);
  btnLamp.textContent = on ? '🔦 觀察暖燈：開' : '🔦 觀察暖燈：關';
  btnLamp.classList.toggle('active', on);
});

btnMist.addEventListener('click', () => {
  const xNorm = 0.25 + Math.random() * 0.5;
  habitat.sprayMist(xNorm, 1.0);
  audio.playMist();
  showToast('💦 保濕噴霧滋潤土層！育嬰室與菌圃成長加速');
});

btnFoodType.addEventListener('click', () => {
  foodIdx = (foodIdx + 1) % FOOD_TYPE_ORDER.length;
  const f = FOOD_TYPES[FOOD_TYPE_ORDER[foodIdx]];
  btnFoodType.textContent = `${f.icon} ${f.name}`;
  showToast(`已切換餌料：${f.icon} ${f.name}`);
});

btnSound.addEventListener('click', () => {
  const on = audio.toggle();
  btnSound.textContent = on ? '🔊 音效：開' : '🔇 音效：關';
  btnSound.classList.toggle('active', on);
});

let drawerOpen = false;
function toggleInlineDrawer(force) {
  drawerOpen = force !== undefined ? force : !drawerOpen;
  inlineDrawer.classList.toggle('open', drawerOpen);
  btnInlineJar.classList.toggle('active', drawerOpen);
  if (drawerOpen) {
    const targetSrc = `./jar.html?embedded=1&room=${encodeURIComponent(roomCode)}`;
    if (!inlineIframe.src || !inlineIframe.src.includes(`room=${roomCode}`)) {
      inlineIframe.src = targetSrc;
    }
  }
}
btnInlineJar.addEventListener('click', () => toggleInlineDrawer());
btnCloseDrawer.addEventListener('click', () => toggleInlineDrawer(false));

// ---------- 8 種螞蟻圖鑑側欄 ----------
const PRESETS = {
  classic: {
    label: '👑 經典生態巢（蜜罐＋切葉＋行軍＋織葉＋幽靈）',
    theme: 'amber',
    ids: ['honeypot', 'leafcutter', 'army', 'weaver', 'ghost'],
  },
  fungus: {
    label: '🍄 切葉菌圃團（切葉×3＋織葉＋蜜罐）',
    theme: 'amber',
    ids: ['leafcutter', 'leafcutter', 'leafcutter', 'weaver', 'honeypot'],
  },
  legion: {
    label: '⚔️ 巨顎衛隊（行軍×2＋彈顎×2＋赤焰）',
    theme: 'crystal',
    ids: ['army', 'army', 'trapjaw', 'trapjaw', 'fire'],
  },
  prism: {
    label: '✨ 幻彩星塵群（幽靈×2＋撒哈拉銀蟻＋織葉＋彈顎）',
    theme: 'crystal',
    ids: ['ghost', 'ghost', 'silver', 'weaver', 'trapjaw'],
  },
};

const speciesRowRefs = new Map();
let speciesPanelOpen = false;

function buildSpeciesPanel() {
  speciesListEl.innerHTML = '';
  speciesRowRefs.clear();
  for (const s of ANT_SPECIES) {
    const row = document.createElement('div');
    row.className = 'species-row';

    const meta = document.createElement('div');
    meta.className = 'species-meta';

    const swatch = document.createElement('span');
    swatch.className = 'species-swatch';
    swatch.style.background = s.palette.core;
    swatch.style.boxShadow = `0 0 8px ${s.palette.core}`;

    const name = document.createElement('span');
    name.className = 'species-name';
    name.textContent = s.name;

    if (s.tag) {
      const tag = document.createElement('span');
      tag.className = 'species-tag';
      tag.textContent = s.tag;
      name.appendChild(tag);
    }
    meta.append(swatch, name);

    const stepper = document.createElement('div');
    stepper.className = 'species-stepper';

    const btnMinus = document.createElement('button');
    btnMinus.className = 'step-btn';
    btnMinus.textContent = '−';

    const countEl = document.createElement('span');
    countEl.className = 'step-count';
    countEl.textContent = '0';

    const btnPlus = document.createElement('button');
    btnPlus.className = 'step-btn';
    btnPlus.textContent = '+';

    btnMinus.addEventListener('click', () => {
      if (colony.removeSpecies(s.id)) refreshSpeciesCounts();
    });

    btnPlus.addEventListener('click', () => {
      const res = colony.addSpecies(s.id);
      if (!res.ok) { showToast(`⚠️ ${res.reason}`); return; }
      showToast(`🐜 加入了一隻 ${s.name}！`);
      refreshSpeciesCounts();
    });

    stepper.append(btnMinus, countEl, btnPlus);
    row.append(meta, stepper);
    speciesListEl.appendChild(row);
    speciesRowRefs.set(s.id, { row, countEl, btnMinus });
  }
  refreshSpeciesCounts();
}

function refreshSpeciesCounts() {
  const counts = colony.getSpeciesCounts();
  for (const [id, ref] of speciesRowRefs.entries()) {
    const n = counts[id] || 0;
    ref.countEl.textContent = String(n);
    ref.row.classList.toggle('present', n > 0);
    ref.btnMinus.disabled = n === 0;
  }
}

function toggleSpeciesPanel(force) {
  speciesPanelOpen = force !== undefined ? force : !speciesPanelOpen;
  speciesPanel.classList.toggle('open', speciesPanelOpen);
  btnSpecies.classList.toggle('active', speciesPanelOpen);
  if (speciesPanelOpen) refreshSpeciesCounts();
}

btnSpecies.addEventListener('click', () => toggleSpeciesPanel());
btnCloseSpecies.addEventListener('click', () => toggleSpeciesPanel(false));

presetButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    const p = PRESETS[btn.dataset.preset];
    if (!p) return;
    habitat.setTheme(p.theme);
    btnTheme.textContent = p.theme === 'amber' ? '🏜️ 琥珀沙層' : '💠 幽藍晶洞';
    colony.applyPreset(p.ids);
    refreshSpeciesCounts();
    showToast(p.label);
  });
});

buildSpeciesPanel();

// ---------- QR Code 手機配對 ----------
function isLocalHostname(host) {
  return host === 'localhost' || host === '127.0.0.1';
}

async function probeLocalServerInfo() {
  if (!isLocalHostname(window.location.hostname)) return null;
  try {
    const res = await fetch('/api/info', { cache: 'no-store' });
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      return await res.json();
    }
  } catch {}
  return null;
}

function buildJarShareUrl() {
  if (localServerInfo && localServerInfo.lanIp && isLocalHostname(window.location.hostname)) {
    const useHttps = qrUseHttps && localServerInfo.httpsEnabled && localServerInfo.httpsPort;
    const proto = useHttps ? 'https' : 'http';
    const port = useHttps ? localServerInfo.httpsPort : localServerInfo.httpPort;
    return `${proto}://${localServerInfo.lanIp}:${port}/jar.html?room=${encodeURIComponent(roomCode)}`;
  }
  const url = new URL('./jar.html', window.location.href);
  url.search = `?room=${encodeURIComponent(roomCode)}`;
  return url.href;
}

function updateQrModal() {
  currentShareUrl = buildJarShareUrl();
  qrUrlText.textContent = currentShareUrl;
  if (localServerInfo && isLocalHostname(window.location.hostname)) {
    const useHttps = qrUseHttps && localServerInfo.httpsEnabled && localServerInfo.httpsPort;
    qrHint.innerHTML = useHttps
      ? '🏠 <strong>本機區網 HTTPS</strong>：確保手機與電腦連同一 Wi-Fi；首次開啟點「進階 → 繼續前往」即可使用體感控制。'
      : '⚡ <strong>本機區網 HTTP</strong>：免憑證確認，支援觸控拖曳倒餌與畫費洛蒙。';
    qrModeToggle.textContent = useHttps ? '切換 HTTP' : '切換 HTTPS';
    qrModeToggle.style.display = localServerInfo.httpsEnabled ? '' : 'none';
  } else if (link.transport === 'cf-ws') {
    qrHint.innerHTML = '⚡ <strong>Cloudflare Workers 全球即時連線</strong>：手機掃碼就能傾倒花蜜、手繪費洛蒙與噴霧保濕！';
    qrModeToggle.style.display = 'none';
  } else {
    qrHint.innerHTML = '🌐 <strong>純靜態 P2P 連線</strong>：不同網路也能掃碼一起觀察發光蟻巢！';
    qrModeToggle.style.display = 'none';
  }

  try {
    renderQRToCanvas(qrCanvas, currentShareUrl, { dark: '#140b06', light: '#fff9ee', pixelSize: 210 });
  } catch (err) {
    console.error('QR render failed:', err);
  }
}

async function openQrModal() {
  localServerInfo = await probeLocalServerInfo();
  qrUseHttps = Boolean(localServerInfo?.httpsEnabled);
  updateQrModal();
  qrModal.classList.add('open');
}

btnQr.addEventListener('click', openQrModal);
roomPill.addEventListener('click', async () => {
  localServerInfo = await probeLocalServerInfo();
  const url = buildJarShareUrl();
  try {
    await navigator.clipboard.writeText(url);
    showToast(`📋 已複製房號 ${roomCode} 手機連結！`);
  } catch { openQrModal(); }
});
btnCopyUrl.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(currentShareUrl); showToast('📋 已複製手機連結！'); }
  catch { showToast('請手動複製上方網址'); }
});
btnNewRoom.addEventListener('click', () => {
  roomCode = generateRoomCode(4);
  try {
    sessionStorage.setItem('antfarm-room', roomCode);
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    window.history.replaceState({}, '', url.toString());
  } catch {}
  syncRoomUI();
  link.setRoom(roomCode);
  if (drawerOpen) inlineIframe.src = `./jar.html?embedded=1&room=${encodeURIComponent(roomCode)}`;
  updateQrModal();
  showToast(`🎲 已切換到新房間：${roomCode}`);
});
qrModeToggle.addEventListener('click', () => { qrUseHttps = !qrUseHttps; updateQrModal(); });
btnCloseQr.addEventListener('click', () => qrModal.classList.remove('open'));
qrModal.addEventListener('click', (e) => { if (e.target === qrModal) qrModal.classList.remove('open'); });

// ---------- 畫布互動 ----------
function getWorldCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  let nx = (ev.clientX - rect.left) / rect.width;
  const ny = (ev.clientY - rect.top) / rect.height;
  if (viewMode === 'holo') nx = 1 - nx;
  return { x: nx * habitat.w, y: ny * habitat.h, nx, ny };
}

function updateAntCard(picked) {
  if (!antCardEl) return;
  if (!picked) {
    antCardEl.classList.remove('show');
    return;
  }
  if (picked.kind === 'replete') {
    const pct = Math.round((picked.data.fill || 0.5) * 100);
    antCardEl.innerHTML =
      `<div class="ac-head">🍯 倒掛蜜罐儲蜜蟻</div>` +
      `<div class="ac-meta"><span>儲蜜量 ${pct}%</span></div>` +
      `<div class="ac-status">將工蟻帶回的琥珀花蜜／藍甘露儲存於腹部</div>`;
  } else if (picked.kind === 'enemy') {
    antCardEl.innerHTML =
      `<div class="ac-head">⚔️ 外來偵察蟻</div>` +
      `<div class="ac-meta"><span>HP ${Math.max(0, picked.data.hp).toFixed(0)} / 3</span></div>` +
      `<div class="ac-status">正逼近巢口，巨顎兵蟻正在警戒驅逐！</div>`;
  } else {
    const a = picked.data;
    const casteLabel = a.caste === 'queen' ? '👑 蟻后' : (a.caste === 'soldier' ? '🛡️ 巨顎兵蟻' : '🐜 覓食工蟻');
    const carryText = a.carrying ? `搬運中：${a.carrying.name}` : (a.state === 'defend' ? '狀態：警戒防衛' : '狀態：循費洛蒙覓食');
    antCardEl.innerHTML =
      `<div class="ac-head">${a.species?.name || '工蟻'} · ${casteLabel}</div>` +
      `<div class="ac-meta"><span>${carryText}</span></div>` +
      `<div class="ac-status">${a.species?.roleHint || ''}</div>`;
  }
  antCardEl.classList.add('show');
}

let draggingTrail = false;
canvas.addEventListener('pointerdown', (ev) => {
  const { x, y, nx, ny } = getWorldCoords(ev);
  if (drawTrailMode) {
    draggingTrail = true;
    pheromones.paintTrail(x, y, 22, 'toFood');
    audio.playTrail();
    return;
  }
  if (habitat.lamp.on) {
    habitat.setLamp(true, nx, ny);
    return;
  }
  const picked = colony.pickInspectableAt(x, y, 30);
  if (picked) {
    updateAntCard(picked);
  } else {
    updateAntCard(null);
    const fId = FOOD_TYPE_ORDER[foodIdx];
    foods.spawn(x, 2, fId, habitat);
    audio.playDrop();
  }
});

canvas.addEventListener('pointermove', (ev) => {
  const { x, y, nx, ny } = getWorldCoords(ev);
  if (habitat.lamp.on) {
    habitat.setLamp(true, nx, ny);
  }
  if (draggingTrail && drawTrailMode) {
    pheromones.paintTrail(x, y, 22, 'toFood');
    audio.playTrail();
  }
});

canvas.addEventListener('pointerup', () => { draggingTrail = false; });
canvas.addEventListener('pointerleave', () => { draggingTrail = false; updateAntCard(null); });
canvas.addEventListener('dblclick', (ev) => {
  const { x, y } = getWorldCoords(ev);
  habitat.triggerKnock(x, y);
  pheromones.paintTrail(x, y, 34, 'alarm', 0.9);
  audio.playKnock();
});
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

// ---------- 1:1 等比例縮放 ----------
let renderScale = 1;
function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (viewMode === 'mini') {
    canvas.width = 640;
    canvas.height = 480;
    renderScale = 640 / ANTFARM_CONFIG.refWidth;
    habitat.resize(ANTFARM_CONFIG.refWidth, 480 / renderScale);
  } else {
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * dpr));
    const h = Math.max(240, Math.round(rect.height * dpr));
    canvas.width = w;
    canvas.height = h;
    renderScale = Math.min(h / ANTFARM_CONFIG.refHeight, w / 480);
    habitat.resize(w / renderScale, h / renderScale);
  }
  pheromones.resize(habitat.w, habitat.h);
}

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

let lastTime = performance.now();
let fpsAcc = 0;
let fpsFrames = 0;
let currentFps = 60;
let statTimer = 0;

function tick(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  const timeSec = now / 1000;

  fpsAcc += dt;
  fpsFrames++;
  if (fpsAcc >= 0.5) {
    currentFps = Math.round(fpsFrames / fpsAcc);
    fpsAcc = 0;
    fpsFrames = 0;
  }

  habitat.update(dt, timeSec);
  pheromones.update(dt);
  foods.update(dt, habitat);
  colony.update(dt, timeSec);

  ctx.save();
  if (viewMode === 'holo') {
    ctx.translate(canvas.width, 0);
    ctx.scale(-renderScale, renderScale);
  } else {
    ctx.scale(renderScale, renderScale);
  }

  const holo = viewMode === 'holo';
  habitat.drawBack(ctx, timeSec, holo);
  pheromones.draw(ctx, timeSec, holo);
  foods.draw(ctx, timeSec);
  colony.draw(ctx, timeSec);
  habitat.drawFront(ctx, timeSec);
  ctx.restore();

  statTimer += dt;
  if (statTimer >= 0.4) {
    statTimer = 0;
    const st = colony.getStats();
    envBadge.textContent = `🌡️ ${st.tempC.toFixed(1)}°C · 💧 ${Math.round(st.humidity)}%`;
    statsLine.textContent =
      `${currentFps} FPS · 蟻后 ${st.queen} · 工蟻 ${st.workers} · 兵蟻 ${st.soldiers} · 儲蜜蟻 ${st.repletes} · 幼蟲 ${st.brood} · 儲糧 ${st.foodStores} · 菌圃 Lv.${st.fungusLevel}`;
    if (speciesPanelOpen) refreshSpeciesCounts();
  }

  requestAnimationFrame(tick);
}

requestAnimationFrame(tick);
initI18n();
