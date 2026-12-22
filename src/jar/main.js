// 手機 3D 糖蜜道具箱控制器：
// 4 大養蟻道具：🍯 3D 糖蜜罐 / ✨ 費洛蒙筆 / 🔦 觀察暖燈 / 💦 保濕噴霧
// 完整串接 5 種發送指令（FEED / TRAIL / LAMP / MIST / KNOCK）
// 與 3 種主缸雙向回饋（HARVEST / SKIRMISH / HATCH）

import { FOOD_TYPES, FOOD_TYPE_ORDER, JAR_CONFIG } from '../shared/config.js';
import { triggerHaptic } from '../shared/haptics.js';
import { initI18n } from '../shared/i18n.js';
import { JarAudioEngine } from '../shared/jar-audio.js';
import { AntfarmLink } from '../shared/link.js';
import { MSG_TYPE, getOrCreateRoomCode, sanitizeRoomCode } from '../shared/protocol.js';
import { HoneyJarPhysics } from './jar-physics.js';
import { HoneyJarScene } from './jar-scene.js';
import { TiltInput } from './tilt-input.js';

const stageEl = document.getElementById('jar-stage');
const sensorBtn = document.getElementById('btn-sensor');
const sensorHint = document.getElementById('sensor-hint');
const fillBar = document.getElementById('fill-bar');
const angleReadout = document.getElementById('angle-readout');
const foodButtons = document.querySelectorAll('[data-food]');
const toolButtons = document.querySelectorAll('[data-tool]');
const feedbackPill = document.getElementById('feedback-pill');
const tiltSlider = document.getElementById('tilt-slider');
const roomJoinBar = document.getElementById('room-join-bar');
const roomInput = document.getElementById('room-input');
const btnJoinRoom = document.getElementById('btn-join-room');

const trailOverlay = document.getElementById('trail-overlay');
const trailPad = document.getElementById('trail-pad');
const trailDot = document.getElementById('trail-dot');

const lampOverlay = document.getElementById('lamp-overlay');
const btnLampToggle = document.getElementById('btn-lamp-toggle');
const lampPad = document.getElementById('lamp-pad');
const lampDot = document.getElementById('lamp-dot');

const mistOverlay = document.getElementById('mist-overlay');
const mistBtn = document.getElementById('btn-big-mist');
const knockBtn = document.getElementById('btn-knock');

const params = new URLSearchParams(window.location.search);
const isEmbedded = params.get('embedded') === '1';
if (isEmbedded) document.body.classList.add('embedded');

let roomCode = getOrCreateRoomCode('jar');
if (!isEmbedded && !roomCode) roomJoinBar.classList.add('visible');

const link = new AntfarmLink('jar', { room: roomCode, embedded: isEmbedded });
const physics = new HoneyJarPhysics();

const jarAudio = new JarAudioEngine({
  enabled: !isEmbedded,
  defaultThrottleMs: 80,
  recipes: {
    knock: {
      throttleMs: 45,
      layers: [
        { type: 'tone', wave: 'sine', freq: 210, freqEnd: 82, duration: 0.13, gain: 0.16, attack: 0.004, jitter: 0.04 },
        { type: 'noise', filter: 'lowpass', freq: 560, q: 1.1, duration: 0.055, gain: 0.055 },
      ],
    },
    trail: (s) => ({
      throttleMs: 75,
      layers: [
        { type: 'tone', wave: 'sine', freq: 560 + (s.xNorm ?? 0.5) * 420, freqEnd: 740 + (1 - (s.yNorm ?? 0.5)) * 280, duration: 0.05, gain: 0.045, attack: 0.006 },
      ],
    }),
    lamp: (s) => ({
      throttleMs: 75,
      layers: [
        { type: 'tone', wave: 'sine', freq: s.on ? 720 : 410, freqEnd: s.on ? 980 : 280, duration: 0.06, gain: 0.055, attack: 0.004 },
      ],
    }),
    harvest: (s) => ({
      throttleMs: 80,
      layers: s.isFavorite
        ? [
            { type: 'tone', wave: 'triangle', freq: 587.33, freqEnd: 783.99, duration: 0.09, gain: 0.09, attack: 0.005 },
            { type: 'tone', wave: 'sine', freq: 880, freqEnd: 1174.66, duration: 0.15, delay: 0.055, gain: 0.09, attack: 0.006 },
          ]
        : [
            { type: 'tone', wave: 'triangle', freq: 523.25, freqEnd: 659.25, duration: 0.085, gain: 0.08, attack: 0.005 },
          ],
    }),
    skirmish: {
      throttleMs: 85,
      layers: [
        { type: 'tone', wave: 'triangle', freq: 480, freqEnd: 170, duration: 0.09, gain: 0.11, attack: 0.003 },
        { type: 'tone', wave: 'sine', freq: 620, freqEnd: 880, duration: 0.12, delay: 0.05, gain: 0.08, attack: 0.005 },
      ],
    },
    hatch: {
      throttleMs: 85,
      layers: [
        { type: 'tone', wave: 'triangle', freq: 440, freqEnd: 440, duration: 0.09, delay: 0, gain: 0.08, attack: 0.005 },
        { type: 'tone', wave: 'triangle', freq: 554.37, freqEnd: 554.37, duration: 0.09, delay: 0.07, gain: 0.085, attack: 0.005 },
        { type: 'tone', wave: 'sine', freq: 659.25, freqEnd: 987.77, duration: 0.22, delay: 0.14, gain: 0.095, attack: 0.007 },
      ],
    },
  },
});
jarAudio.bindToggleButton(document.getElementById('btn-jar-sound'));

function createFallbackJarScene(container) {
  const cvs = document.createElement('canvas');
  cvs.style.cssText = 'width:100%;height:100%;display:block;';
  container.appendChild(cvs);
  const ctx = cvs.getContext('2d');
  let curFood = FOOD_TYPES.honey_drop;
  let statusText = '連線中…';
  let subText = '歪斜手機或拖曳罐身倒餌料';
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = Math.max(200, Math.round((container.clientWidth || window.innerWidth) * dpr));
    cvs.height = Math.max(200, Math.round((container.clientHeight || window.innerHeight) * dpr));
  };
  resize();
  window.addEventListener('resize', resize);
  return {
    setFoodType(spec) { if (spec) curFood = spec; },
    setStatus(s, sub) { if (s != null) statusText = s; if (sub != null) subText = sub; },
    setLabelInfo(s, sub) { this.setStatus(s, sub); },
    update(_dt, phys, tiltDegOverride = null) {
      const tiltDeg = tiltDegOverride != null ? tiltDegOverride : (phys?.angleDeg ?? 0);
      const w = cvs.width;
      const h = cvs.height;
      ctx.fillStyle = '#05090b';
      ctx.fillRect(0, 0, w, h);

      const scale = Math.min(w, h) * 0.28;
      ctx.save();
      ctx.translate(w * 0.5, h * 0.45);
      ctx.rotate((tiltDeg * Math.PI) / 180);
      ctx.strokeStyle = curFood.core;
      ctx.lineWidth = 3;
      ctx.strokeRect(-scale * 0.82, -scale * 0.9, scale * 1.64, scale * 1.9);
      ctx.fillStyle = curFood.core;
      for (const p of phys.particles) {
        ctx.beginPath();
        ctx.arc(p.x * scale, -p.y * scale, Math.max(4, p.r * scale), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      ctx.fillStyle = '#effbff';
      ctx.font = `600 ${Math.max(13, Math.round(w * 0.032))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`${curFood.icon} ${curFood.shortName} · ${statusText}`, w * 0.5, h * 0.14);
      ctx.fillStyle = 'rgba(216,244,255,0.78)';
      ctx.font = `500 ${Math.max(11, Math.round(w * 0.026))}px sans-serif`;
      ctx.fillText(subText, w * 0.5, h * 0.18);
    },
  };
}

let scene;
try {
  scene = new HoneyJarScene(stageEl);
} catch (err) {
  console.warn('[HoneyJarScene] WebGL unavailable, using 2D fallback:', err);
  scene = createFallbackJarScene(stageEl);
}

let currentFoodId = FOOD_TYPE_ORDER[0] || 'honey_drop';
let currentTool = 'jar';
let lampOn = false;
let feedbackTimer = null;

function setSceneStatus(status, sub) {
  if (typeof scene.setStatus === 'function') scene.setStatus(status, sub);
  else if (typeof scene.setLabelInfo === 'function') scene.setLabelInfo(status, sub);
}

function showFeedback(text) {
  feedbackPill.textContent = text;
  feedbackPill.classList.add('show');
  setSceneStatus(null, text);
  clearTimeout(feedbackTimer);
  feedbackTimer = setTimeout(() => feedbackPill.classList.remove('show'), 2200);
}

function joinEnteredRoom() {
  const code = sanitizeRoomCode(roomInput.value);
  if (!code) return;
  roomCode = code;
  roomJoinBar.classList.remove('visible');
  try {
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    window.history.replaceState({}, '', url.toString());
  } catch {}
  link.setRoom(code);
  setSceneStatus(`○ 連線房號 ${code}…`, '請確認電腦已開蟻巢缸');
}
btnJoinRoom.addEventListener('click', joinEnteredRoom);
roomInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') joinEnteredRoom(); });

function triggerKnock(strength = 1.0) {
  link.send(MSG_TYPE.KNOCK, { strength }, 'tank');
  if (knockBtn) {
    knockBtn.classList.add('pulse');
    setTimeout(() => knockBtn.classList.remove('pulse'), 180);
  }
  jarAudio.play('knock');
  triggerHaptic('warning');
  showFeedback('🪵 敲擊蟻巢玻璃！警戒波傳遞中');
}
if (knockBtn) knockBtn.addEventListener('click', () => triggerKnock(1.0));

// TiltInput 整合（針對 shared/config.js 使用 maxAngleDeg 做邊界夾限相容）
const maxDeg = JAR_CONFIG.maxAngleDeg;
const tiltInput = new TiltInput(
  (msg) => { sensorHint.textContent = msg; },
  (strength) => { triggerKnock(strength); }
);
tiltInput._handleOrientation = (ev) => {
  if (ev.gamma == null) return;
  tiltInput.sensorAngle = tiltInput._smoother.feedOrientation(ev.gamma, ev.beta, 1.25, maxDeg);
};
tiltInput.setManualAngle = (deg) => {
  tiltInput.manualAngle = Math.max(-maxDeg, Math.min(maxDeg, Number(deg) || 0));
};
tiltInput.attachDragElement = (el) => {
  let startX = 0;
  let startAngle = 0;
  let pointerId = null;

  el.addEventListener('pointerdown', (ev) => {
    pointerId = ev.pointerId;
    tiltInput.isDragging = true;
    startX = ev.clientX;
    startAngle = tiltInput.smoothedAngle;
    el.setPointerCapture?.(pointerId);
  });

  el.addEventListener('pointermove', (ev) => {
    if (!tiltInput.isDragging || ev.pointerId !== pointerId) return;
    const dx = ev.clientX - startX;
    tiltInput.manualAngle = Math.max(-maxDeg, Math.min(maxDeg, startAngle + dx * 0.55));
  });

  const endDrag = () => {
    tiltInput.isDragging = false;
    pointerId = null;
  };
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
};
tiltInput.attachDragElement(stageEl);

tiltSlider.addEventListener('input', () => {
  tiltInput.isDragging = true;
  tiltInput.setManualAngle(Number(tiltSlider.value));
});
tiltSlider.addEventListener('change', () => {
  tiltInput.isDragging = false;
  tiltSlider.value = '0';
});

sensorBtn.addEventListener('click', async () => {
  const ok = await tiltInput.enableSensor();
  if (ok) {
    sensorBtn.textContent = '🧭 陀螺儀運作中';
    sensorBtn.classList.add('active');
    triggerHaptic('selection');
  }
});

if (!isEmbedded && window.isSecureContext && !tiltInput.needsIosPermission) {
  tiltInput.enableSensor().then((ok) => {
    if (ok) {
      sensorBtn.textContent = '🧭 陀螺儀運作中';
      sensorBtn.classList.add('active');
    }
  });
}

// 5 款餌料切換
function selectFood(id) {
  const spec = FOOD_TYPES[id];
  if (!spec) return;
  currentFoodId = id;
  foodButtons.forEach((b) => b.classList.toggle('active', b.dataset.food === id));
  scene.setFoodType(spec);
  physics.setFoodProfile(spec);
  physics.resetFull();
  jarAudio.play('uiTap');
  triggerHaptic('selection');
}
foodButtons.forEach((btn) => {
  btn.addEventListener('click', () => selectFood(btn.dataset.food));
});

// 4 大養蟻道具切換
function setTool(tool) {
  currentTool = tool;
  toolButtons.forEach((b) => b.classList.toggle('active', b.dataset.tool === tool));
  trailOverlay.classList.toggle('active', tool === 'trail');
  lampOverlay.classList.toggle('active', tool === 'lamp');
  mistOverlay.classList.toggle('active', tool === 'mist');
  jarAudio.play('uiTap');
  triggerHaptic('selection');
}
toolButtons.forEach((btn) => btn.addEventListener('click', () => setTool(btn.dataset.tool)));

// ✨ 費洛蒙筆（手繪引導路徑）
let drawingTrail = false;
let lastTrailSent = 0;
function sendTrail(ev, active, force = false) {
  const rect = trailPad.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const xNorm = Math.max(0.03, Math.min(0.97, (ev.clientX - rect.left) / rect.width));
  const yNorm = Math.max(0.06, Math.min(0.94, (ev.clientY - rect.top) / rect.height));
  trailDot.style.left = `${xNorm * 100}%`;
  trailDot.style.top = `${yNorm * 100}%`;
  trailDot.classList.toggle('active', active);

  const now = performance.now();
  if (force || !active || now - lastTrailSent > 40) {
    lastTrailSent = now;
    link.send(MSG_TYPE.TRAIL, { xNorm, yNorm, active, kind: 'toFood' }, 'tank');
    if (active) jarAudio.play('trail', { xNorm, yNorm });
  }
}
trailPad.addEventListener('pointerdown', (ev) => {
  drawingTrail = true;
  trailPad.setPointerCapture?.(ev.pointerId);
  triggerHaptic('light');
  sendTrail(ev, true, true);
});
trailPad.addEventListener('pointermove', (ev) => { if (drawingTrail) sendTrail(ev, true); });
trailPad.addEventListener('pointerup', (ev) => { drawingTrail = false; sendTrail(ev, false, true); });
trailPad.addEventListener('pointercancel', (ev) => { drawingTrail = false; sendTrail(ev, false, true); });

// 🔦 觀察暖燈
let lastLampX = 0.5;
let lastLampY = 0.58;
function updateLampButton() {
  btnLampToggle.textContent = lampOn ? '🔦 目前：觀察暖燈已開啟' : '🔦 目前：觀察暖燈已關閉';
  btnLampToggle.classList.toggle('on', lampOn);
  lampDot.classList.toggle('active', lampOn);
}
btnLampToggle.addEventListener('click', () => {
  lampOn = !lampOn;
  updateLampButton();
  link.send(MSG_TYPE.LAMP, { on: lampOn, xNorm: lastLampX, yNorm: lastLampY }, 'tank');
  jarAudio.play('lamp', { on: lampOn });
  triggerHaptic('selection');
});

let draggingLamp = false;
let lastLampSent = 0;
function sendLampPos(ev, force = false) {
  if (!lampOn) {
    lampOn = true;
    updateLampButton();
  }
  const rect = lampPad.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const xNorm = Math.max(0.06, Math.min(0.94, (ev.clientX - rect.left) / rect.width));
  const yNorm = Math.max(0.10, Math.min(0.92, (ev.clientY - rect.top) / rect.height));
  lastLampX = xNorm;
  lastLampY = yNorm;
  lampDot.style.left = `${xNorm * 100}%`;
  lampDot.style.top = `${yNorm * 100}%`;

  const now = performance.now();
  if (force || now - lastLampSent > 42) {
    lastLampSent = now;
    link.send(MSG_TYPE.LAMP, { on: true, xNorm, yNorm }, 'tank');
    jarAudio.play('lamp', { on: true, xNorm, yNorm });
  }
}
lampPad.addEventListener('pointerdown', (ev) => {
  draggingLamp = true;
  lampPad.setPointerCapture?.(ev.pointerId);
  triggerHaptic('light');
  sendLampPos(ev, true);
});
lampPad.addEventListener('pointermove', (ev) => { if (draggingLamp) sendLampPos(ev); });
lampPad.addEventListener('pointerup', () => { draggingLamp = false; });
lampPad.addEventListener('pointercancel', () => { draggingLamp = false; });

// 💦 保濕噴霧
mistBtn.addEventListener('pointerdown', () => {
  const xNorm = 0.2 + Math.random() * 0.6;
  link.send(MSG_TYPE.MIST, { xNorm, strength: 1.0 }, 'tank');
  mistBtn.classList.add('pulse');
  setTimeout(() => mistBtn.classList.remove('pulse'), 180);
  jarAudio.play('mist');
  triggerHaptic('double');
  showFeedback('💦 保濕細霧已噴出！滋潤地底共生菌圃');
});

// 接收 3 種主缸雙向回饋
link.on(MSG_TYPE.HARVEST, (data = {}) => {
  jarAudio.play('harvest', { isFavorite: Boolean(data.isFavorite) });
  triggerHaptic(data.isFavorite ? 'double' : 'light');
  const species = data.species || '工蟻';
  const food = data.food || '餌料';
  showFeedback(data.isFavorite ? `💛 ${species}超愛${food}，搬回蟻巢囉！` : `🍯 ${species}搬回 ${food}`);
});

link.on(MSG_TYPE.SKIRMISH, (data = {}) => {
  jarAudio.play('skirmish');
  triggerHaptic('medium');
  const defender = data.defender || '兵蟻';
  const result = data.result || '成功擊退外來偵察蟻';
  showFeedback(`🛡️ ${defender}：${result}`);
});

link.on(MSG_TYPE.HATCH, (data = {}) => {
  jarAudio.play('hatch');
  triggerHaptic('success');
  const species = data.species || '蟻巢';
  const caste = data.caste || '新蟻';
  showFeedback(`✨ 育嬰室喜訊！${species}${caste}破繭羽化`);
});

// 連線狀態回饋
link.on('presence', (p) => {
  const tag = p.room ? `房號 ${p.room}` : '蟻巢缸';
  if (p.hasRemotePeer) {
    setSceneStatus(`● 已連線 ${tag}`, isEmbedded ? '拖曳或拉滑桿倒餌料' : '歪手機把餌料倒進去');
  } else if (p.room && (p.wsConnected || p.p2pState === 'connecting' || p.p2pReady)) {
    setSceneStatus(`○ 尋找 ${tag}…`, '請確認電腦已開啟同房號蟻巢缸');
  } else if (!p.room && !isEmbedded) {
    setSceneStatus('○ 尚未配對房號', '請在上方輸入 4 碼房號');
  } else {
    setSceneStatus('○ 離線試玩', '歪斜或拖曳測試物理');
  }
});

// 主渲染與物理迴圈
let lastFrame = performance.now();
function loop(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
  lastFrame = now;

  const tiltDeg = currentTool === 'jar' ? tiltInput.update(dt) : 0;
  const result = physics.step(dt, tiltDeg);

  if (result.count > 0) {
    const spec = FOOD_TYPES[currentFoodId];
    const xNorm = Math.max(0.12, Math.min(0.88, 0.5 + (result.angleDeg / maxDeg) * 0.34));
    link.send(MSG_TYPE.FEED, {
      foodType: currentFoodId,
      count: result.count,
      angleDeg: result.angleDeg,
      xNorm,
    }, 'tank');
    jarAudio.play('pour', {
      tiltDeg: result.angleDeg,
      fillRatio: physics.fillRatio,
      pitchScale: spec?.isGlowDew ? 1.18 : (spec?.isCrystal ? 1.08 : 0.96),
    });
    triggerHaptic('light');
  }

  fillBar.style.width = `${Math.round(physics.fillRatio * 100)}%`;
  angleReadout.textContent = `${Math.round(tiltDeg)}°`;

  scene.update(dt, physics, tiltDeg);
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
initI18n();
