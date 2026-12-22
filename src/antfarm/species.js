// 8 種發光線稿螞蟻物種圖鑑與程序化繪製
// 支援階級造型（蟻后 / 巨顎兵蟻 / 工蟻）、搬運餌料、幽靈蟻染色、倒掛蜜罐儲蜜蟻與幼蟲繭

import { glowDot, glowStroke } from './glow-draw.js';

export const ANT_SPECIES = [
  {
    id: 'honeypot',
    name: '金琥珀蜜罐蟻',
    enName: 'Honeypot Ant',
    tag: '倒掛儲蜜',
    roleHint: '擅長在儲糧室儲存琥珀花蜜，腹部晶瑩膨脹',
    speed: 58,
    size: 1.0,
    favoriteFood: 'honey_drop',
    palette: { core: '#ffe078', glow: '#d97a00', gaster: '#ffba3b' },
  },
  {
    id: 'leafcutter',
    name: '翠葉切葉蟻',
    enName: 'Leafcutter Ant',
    tag: '菌圃農夫',
    roleHint: '搬回玫瑰葉培育發光共生菌圃與蘑菇',
    speed: 62,
    size: 1.05,
    favoriteFood: 'rose_leaf',
    palette: { core: '#7effa8', glow: '#14a652', gaster: '#3ee880' },
  },
  {
    id: 'army',
    name: '皇家巨顎行軍蟻',
    enName: 'Army Ant',
    tag: '巨顎護衛',
    roleHint: '強大鎌刀大顎，警戒對峙時率先衝出巢口',
    speed: 74,
    size: 1.15,
    favoriteFood: 'protein_seed',
    palette: { core: '#ffae6e', glow: '#c94312', gaster: '#ff7d40' },
  },
  {
    id: 'weaver',
    name: '藍琉璃織葉蟻',
    enName: 'Weaver Ant',
    tag: '靈巧偵察',
    roleHint: '纖長六足與靈敏觸角，循費洛蒙高速往返',
    speed: 72,
    size: 0.98,
    favoriteFood: 'honey_drop',
    palette: { core: '#7ceeff', glow: '#0f94d6', gaster: '#38d2ff' },
  },
  {
    id: 'fire',
    name: '赤焰火蟻',
    enName: 'Fire Ant',
    tag: '疾行掠食',
    roleHint: '高爆發攻擊力與群聚驅逐外來偵察蟻',
    speed: 78,
    size: 0.96,
    favoriteFood: 'protein_seed',
    palette: { core: '#ff7c70', glow: '#cf1928', gaster: '#ff4f47' },
  },
  {
    id: 'silver',
    name: '撒哈拉銀蟻',
    enName: 'Sahara Silver Ant',
    tag: '極速採集',
    roleHint: '地表跑速最快，銀白反光線稿如流星穿梭',
    speed: 96,
    size: 0.95,
    favoriteFood: 'sugar_crystal',
    palette: { core: '#f2fbff', glow: '#7bb5e8', gaster: '#c9e8ff' },
  },
  {
    id: 'trapjaw',
    name: '紫晶彈顎猛蟻',
    enName: 'Trap-jaw Ant',
    tag: '彈力巨顎',
    roleHint: '寬大長鉗可瞬間彈開敵蟻，對戰火花四濺',
    speed: 68,
    size: 1.12,
    favoriteFood: 'glow_dew',
    palette: { core: '#e3a6ff', glow: '#8d2de6', gaster: '#bf6eff' },
  },
  {
    id: 'ghost',
    name: '星塵幽靈蟻',
    enName: 'Ghost Ant',
    tag: '吸食顯色',
    roleHint: '半透明腹部會隨搬運與吸食的餌料染出色彩',
    speed: 66,
    size: 0.92,
    favoriteFood: 'glow_dew',
    palette: { core: '#d9f0ff', glow: '#5ea4e6', gaster: '#9ad8ff' },
  },
];

export const ANT_SPECIES_MAP = Object.fromEntries(ANT_SPECIES.map((s) => [s.id, s]));

export function drawAnt(ctx, ant, timeSec) {
  const sp = ant.species || ANT_SPECIES_MAP.honeypot;
  const isEnemy = Boolean(ant.isEnemy);
  const core = isEnemy ? '#ff7d9e' : sp.palette.core;
  const glow = isEnemy ? '#cc1039' : sp.palette.glow;
  const gasterTint = isEnemy
    ? '#ff3f6b'
    : (ant.tintColor || sp.palette.gaster || core);

  const caste = ant.caste || 'worker';
  const baseScale = (sp.size || 1) * (caste === 'queen' ? 1.72 : caste === 'soldier' ? 1.24 : 0.95);
  const walkAmp = ant.speedNow > 6 ? 1 : 0.25;
  const phase = timeSec * (11 + (sp.speed || 60) * 0.08) + (ant.phase || 0);

  ctx.save();
  ctx.translate(ant.x, ant.y);
  ctx.rotate(ant.heading || 0);
  ctx.scale(baseScale, baseScale);

  // 蟻后皇冠光暈
  if (caste === 'queen') {
    const pulse = 0.72 + 0.28 * Math.sin(timeSec * 3.2);
    ctx.save();
    ctx.globalAlpha = 0.32 * pulse;
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(-3, 0, 18, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    glowDot(ctx, 9, 0, 2.2, '#fff5bf', '#ffae24', 12);
  }

  // 六足交替三角步態
  ctx.save();
  ctx.strokeStyle = core;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 6;
  ctx.lineWidth = 1.25;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.9;

  const legOffsets = [
    { x: 3.5, sweep: 0.45, sign: 1, p: 0 },
    { x: 0.5, sweep: 0.05, sign: 1, p: Math.PI },
    { x: -2.8, sweep: -0.5, sign: 1, p: 0 },
  ];
  for (const side of [-1, 1]) {
    for (const l of legOffsets) {
      const swing = Math.sin(phase + l.p + (side < 0 ? Math.PI : 0)) * 2.1 * walkAmp;
      const kneeX = l.x + l.sweep * 4.5 + swing * 0.5;
      const kneeY = side * 5.8;
      const footX = l.x + l.sweep * 8.2 + swing;
      const footY = side * 9.5;
      ctx.beginPath();
      ctx.moveTo(l.x, side * 1.6);
      ctx.lineTo(kneeX, kneeY);
      ctx.lineTo(footX, footY);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 觸角（隨行走輕微顫動）
  const antWiggle = Math.sin(phase * 0.75) * 1.1;
  glowStroke(ctx, core, glow, 1.0, 5, (c) => {
    c.moveTo(8.5, -1.6);
    c.quadraticCurveTo(13, -4.6 + antWiggle, 15.8, -6.2 + antWiggle);
    c.moveTo(8.5, 1.6);
    c.quadraticCurveTo(13, 4.6 - antWiggle, 15.8, 6.2 - antWiggle);
  });

  // 巨顎兵蟻 / 行軍蟻 / 彈顎猛蟻大顎
  if (caste === 'soldier' || isEnemy || sp.id === 'trapjaw' || sp.id === 'army') {
    const bite = ant.attacking ? 0.55 + 0.4 * Math.abs(Math.sin(timeSec * 22)) : 0.12;
    const jawLen = caste === 'soldier' || sp.id === 'trapjaw' ? 7.8 : 5.4;
    glowStroke(ctx, '#fff3cc', glow, 1.35, 7, (c) => {
      c.moveTo(8.8, -1.8);
      c.quadraticCurveTo(8.8 + jawLen * 0.7, -3.5 - bite * 2.5, 8.8 + jawLen, -1.0 + bite * 1.4);
      c.moveTo(8.8, 1.8);
      c.quadraticCurveTo(8.8 + jawLen * 0.7, 3.5 + bite * 2.5, 8.8 + jawLen, 1.0 - bite * 1.4);
    });
  }

  // 腹部（Gaster）
  const gRx = caste === 'queen' ? 7.2 : (ant.carrying ? 4.8 : 4.5);
  const gRy = caste === 'queen' ? 5.2 : 3.3;
  const gX = caste === 'queen' ? -8.5 : -6.6;
  ctx.save();
  ctx.globalAlpha = sp.id === 'ghost' ? 0.58 : 0.38;
  ctx.fillStyle = gasterTint;
  ctx.shadowColor = gasterTint;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.ellipse(gX, 0, gRx, gRy, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  glowStroke(ctx, core, glow, 1.35, 8, (c) => {
    c.ellipse(gX, 0, gRx, gRy, 0, 0, Math.PI * 2);
  });

  // 蟻后腹節亮紋
  if (caste === 'queen') {
    ctx.save();
    ctx.strokeStyle = '#fff5cf';
    ctx.globalAlpha = 0.7;
    ctx.lineWidth = 0.9;
    for (const off of [-2.4, 0, 2.4]) {
      ctx.beginPath();
      ctx.moveTo(gX + off, -gRy + 1.2);
      ctx.quadraticCurveTo(gX + off + 0.8, 0, gX + off, gRy - 1.2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // 胸部（Thorax）
  glowStroke(ctx, core, glow, 1.3, 6, (c) => {
    c.ellipse(0.6, 0, 3.6, 2.1, 0, 0, Math.PI * 2);
  });

  // 頭部（Head）
  const hR = caste === 'soldier' ? 3.2 : (caste === 'queen' ? 3.0 : 2.5);
  glowStroke(ctx, core, glow, 1.35, 7, (c) => {
    c.ellipse(6.8, 0, hR + 0.4, hR, 0, 0, Math.PI * 2);
  });

  // 眼睛微光點
  glowDot(ctx, 7.6, -1.6, 0.75, '#ffffff', glow, 4);
  glowDot(ctx, 7.6, 1.6, 0.75, '#ffffff', glow, 4);

  // 搬運中的食物碎塊
  if (ant.carrying) {
    const food = ant.carrying;
    const fx = 12.2;
    ctx.save();
    if (food.isLeaf) {
      ctx.fillStyle = food.core || '#7dff9e';
      ctx.shadowColor = food.glow || '#1ca84c';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(fx - 2, 0);
      ctx.quadraticCurveTo(fx + 2, -6.5, fx + 8.5, -2.5);
      ctx.quadraticCurveTo(fx + 4, 3.8, fx - 2, 0);
      ctx.fill();
    } else if (food.isCrystal) {
      ctx.fillStyle = food.core || '#fff2b2';
      ctx.shadowColor = food.glow || '#e09f24';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.rect(fx - 2.6, -2.6, 5.2, 5.2);
      ctx.fill();
    } else {
      glowDot(ctx, fx, 0, 3.0, food.core || '#ffc94d', food.glow || '#d47a00', 10);
    }
    ctx.restore();
  }

  ctx.restore();
}

// 倒掛發光蜜罐儲蜜蟻（在儲糧室天花板發光膨脹）
export function drawReplete(ctx, rep, timeSec) {
  const sway = Math.sin(timeSec * 1.4 + (rep.phase || 0)) * 0.08;
  const fullness = Math.max(0.28, Math.min(1, rep.fill || 0.5));
  const r = 6 + fullness * 9.5;
  const core = rep.colorCore || '#ffe27a';
  const glow = rep.colorGlow || '#d97b00';

  ctx.save();
  ctx.translate(rep.x, rep.y);
  ctx.rotate(sway);

  // 抓取天花板的六足
  glowStroke(ctx, '#ffdfa0', glow, 1.0, 4, (c) => {
    c.moveTo(-2, 4); c.lineTo(-5, 0); c.lineTo(-7, -1);
    c.moveTo(2, 4); c.lineTo(5, 0); c.lineTo(7, -1);
    c.moveTo(-1, 6); c.lineTo(-6, 4);
    c.moveTo(1, 6); c.lineTo(6, 4);
  });

  // 頭與胸
  glowStroke(ctx, '#ffe8a8', glow, 1.15, 5, (c) => {
    c.ellipse(0, 5.5, 2.3, 3.1, 0, 0, Math.PI * 2);
  });

  // 晶瑩蜜露腹部球體
  const pulse = 0.92 + 0.08 * Math.sin(timeSec * 2.5 + (rep.phase || 0));
  const cy = 10 + r * 0.9;
  const grad = ctx.createRadialGradient(-r * 0.25, cy - r * 0.28, r * 0.12, 0, cy, r * 1.25);
  grad.addColorStop(0, '#fff9d9');
  grad.addColorStop(0.42, core);
  grad.addColorStop(1, 'rgba(217, 123, 0, 0.2)');

  ctx.save();
  ctx.globalAlpha = 0.85 * pulse;
  ctx.fillStyle = grad;
  ctx.shadowColor = glow;
  ctx.shadowBlur = 16;
  ctx.beginPath();
  ctx.arc(0, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  glowStroke(ctx, core, glow, 1.35, 10, (c) => {
    c.arc(0, cy, r, 0, Math.PI * 2);
  });

  // 蜜球反光弧線
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, cy, r * 0.66, -Math.PI * 0.78, -Math.PI * 0.42);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

// 育嬰室卵 / 幼蟲 / 繭
export function drawBrood(ctx, brood, timeSec) {
  const wiggle = Math.sin(timeSec * (brood.stage === 'larva' ? 4.2 : 1.5) + (brood.phase || 0)) * 0.6;
  ctx.save();
  ctx.translate(brood.x, brood.y);
  ctx.rotate((brood.angle || 0) + wiggle * 0.08);

  if (brood.stage === 'egg') {
    glowDot(ctx, 0, 0, 2.3, '#fff9e6', '#ffde8a', 6);
  } else if (brood.stage === 'larva') {
    const scale = 0.8 + brood.progress * 0.55;
    ctx.scale(scale, scale);
    ctx.save();
    ctx.fillStyle = 'rgba(255, 244, 210, 0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 5.2, 2.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    glowStroke(ctx, '#fff3cf', '#e8b954', 1.15, 6, (c) => {
      c.ellipse(0, 0, 5.2, 2.6, 0, 0, Math.PI * 2);
    });
  } else {
    // 繭（pupa）
    const glow = brood.caste === 'soldier' ? '#ff9d42' : '#85ffba';
    ctx.save();
    ctx.fillStyle = 'rgba(255, 232, 178, 0.25)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 6.2, 3.6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    glowStroke(ctx, '#fff5d9', glow, 1.35, 9, (c) => {
      c.ellipse(0, 0, 6.2, 3.6, 0, 0, Math.PI * 2);
    });
  }

  ctx.restore();
}
