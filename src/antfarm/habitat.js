// AntFarm 地下玻璃剖面棲地：
// 上方 ~24% 地表（三層風場發光草叢、微丘主巢入口）
// 下方 ~76% 地下土層（連通有機隧道節點圖 + 4 大腔室：蟻后核心室、卵幼育嬰室、蜜露儲糧室、發光共生菌圃）

import { ANTFARM_CONFIG } from '../shared/config.js';
import { glowDot, glowStroke } from './glow-draw.js';

function triLayerWind(time, worldX, phase, gust = 1) {
  return (
    Math.sin(time * 1.45 + worldX * 0.011 + phase) * 0.55 +
    Math.sin(time * 3.1 + worldX * 0.029 + phase * 1.7) * 0.3 +
    Math.sin(time * 5.7 + worldX * 0.055 + phase * 2.3) * 0.15
  ) * gust;
}

const THEMES = {
  amber: {
    skyTop: '#080504',
    skyBottom: '#1a1109',
    daySkyTop: '#241a10',
    daySkyBottom: '#422c17',
    soilTop: '#2a180d',
    soilMid: '#1a0f08',
    soilBottom: '#0e0704',
    strata: ['rgba(255, 198, 118, 0.11)', 'rgba(214, 134, 62, 0.09)', 'rgba(138, 76, 32, 0.08)'],
    tunnelFill: '#0b0604',
    tunnelEdgeCore: '#ffcf7a',
    tunnelEdgeGlow: '#b85e10',
    chamberCore: '#ffd985',
    chamberGlow: '#c96b14',
    grassCore: '#8effa8',
    grassGlow: '#1ca652',
    surfaceLine: '#e8b66b',
  },
  crystal: {
    skyTop: '#030812',
    skyBottom: '#09192b',
    daySkyTop: '#0f2740',
    daySkyBottom: '#1b3e5c',
    soilTop: '#0a1c2e',
    soilMid: '#071320',
    soilBottom: '#040910',
    strata: ['rgba(122, 224, 255, 0.10)', 'rgba(72, 168, 255, 0.08)', 'rgba(148, 128, 255, 0.07)'],
    tunnelFill: '#03070d',
    tunnelEdgeCore: '#7ef2ff',
    tunnelEdgeGlow: '#0d7cc9',
    chamberCore: '#9ef5ff',
    chamberGlow: '#2072e6',
    grassCore: '#80ffd4',
    grassGlow: '#0f9e8c',
    surfaceLine: '#72d4ff',
  },
};

export class AntfarmHabitat {
  constructor() {
    this.w = ANTFARM_CONFIG.refWidth;
    this.h = ANTFARM_CONFIG.refHeight;
    this.surfaceY = Math.round(this.h * ANTFARM_CONFIG.surfaceRatio);
    this.theme = 'amber';
    this.isDay = false;
    this.humidity = 68;
    this.tempC = 24.8;
    this.fungusLevel = 1;
    this.fungusXp = 0;

    this.lamp = { on: false, xNorm: 0.5, yNorm: 0.55 };
    this.knockRings = [];
    this.mistDrops = [];
    this.glassFog = [];
    this.stars = [];
    this.grass = [];
    this.pebbles = [];
    this.mushrooms = [];

    // 隧道圖與 4 大腔室
    this.nodes = {};
    this.edges = [];
    this.chambers = {};

    this._initDecor();
    this._buildTopology();
  }

  _initDecor() {
    this.stars = Array.from({ length: 42 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.9,
      r: 0.7 + Math.random() * 1.4,
      p: Math.random() * Math.PI * 2,
    }));
    this.grass = Array.from({ length: 56 }, (_, i) => ({
      xNorm: (i + 0.5 + (Math.random() - 0.5) * 0.6) / 56,
      h: 12 + Math.random() * 22,
      lean: (Math.random() - 0.5) * 0.4,
      phase: Math.random() * Math.PI * 2,
    }));
    this.pebbles = Array.from({ length: 34 }, () => ({
      xNorm: 0.04 + Math.random() * 0.92,
      yNorm: 0.28 + Math.random() * 0.68,
      r: 2 + Math.random() * 4.5,
      a: 0.14 + Math.random() * 0.18,
    }));
    this.mushrooms = Array.from({ length: 9 }, (_, i) => ({
      offX: -52 + i * 13 + (Math.random() - 0.5) * 6,
      h: 10 + Math.random() * 12,
      cap: 7 + Math.random() * 5,
      reqLevel: Math.min(5, 1 + Math.floor(i / 2)),
      phase: Math.random() * Math.PI * 2,
    }));
  }

  resize(w, h) {
    this.w = Math.max(360, w);
    this.h = Math.max(300, h);
    this.surfaceY = Math.round(this.h * ANTFARM_CONFIG.surfaceRatio);
    this._buildTopology();
  }

  getSurfaceY(x) {
    const nx = x / this.w;
    // 主巢入口微丘（位於 xNorm ~ 0.34）
    const dMound = (nx - 0.34) / 0.085;
    const mound = Math.abs(dMound) < 2.2 ? Math.exp(-dMound * dMound * 1.6) * 28 : 0;
    // 右側小起伏
    const wave = Math.sin(nx * Math.PI * 3.2) * 5 + Math.cos(nx * Math.PI * 6.5) * 2.2;
    return this.surfaceY - mound + wave;
  }

  _buildTopology() {
    const w = this.w;
    const h = this.h;
    const sy = this.surfaceY;
    const depth = h - sy;

    const pt = (nx, dyNorm) => ({ x: w * nx, y: sy + depth * dyNorm });

    this.nodes = {
      entrance: { x: w * 0.34, y: this.getSurfaceY(w * 0.34) + 2 },
      neck: pt(0.35, 0.16),
      hub: pt(0.42, 0.34),
      leftBend: pt(0.24, 0.31),
      rightBend: pt(0.64, 0.32),
      midDown: pt(0.46, 0.56),
      granary: pt(0.20, 0.50),
      nursery: pt(0.68, 0.54),
      fungus: pt(0.76, 0.78),
      queen: pt(0.38, 0.79),
      sideDoor: { x: w * 0.62, y: this.getSurfaceY(w * 0.62) + 2 },
      sideNeck: pt(0.62, 0.17),
    };

    this.edges = [
      ['entrance', 'neck'],
      ['neck', 'hub'],
      ['sideDoor', 'sideNeck'],
      ['sideNeck', 'rightBend'],
      ['hub', 'leftBend'],
      ['leftBend', 'granary'],
      ['hub', 'rightBend'],
      ['rightBend', 'nursery'],
      ['hub', 'midDown'],
      ['granary', 'queen'],
      ['midDown', 'queen'],
      ['midDown', 'nursery'],
      ['nursery', 'fungus'],
      ['queen', 'fungus'],
    ];

    this.chambers = {
      queen: {
        id: 'queen',
        label: '蟻后核心室',
        icon: '👑',
        x: this.nodes.queen.x,
        y: this.nodes.queen.y,
        rx: Math.min(92, w * 0.088),
        ry: Math.min(44, depth * 0.11),
      },
      nursery: {
        id: 'nursery',
        label: '卵幼育嬰室',
        icon: '🥚',
        x: this.nodes.nursery.x,
        y: this.nodes.nursery.y,
        rx: Math.min(78, w * 0.075),
        ry: Math.min(38, depth * 0.095),
      },
      granary: {
        id: 'granary',
        label: '蜜露儲糧室',
        icon: '🍯',
        x: this.nodes.granary.x,
        y: this.nodes.granary.y,
        rx: Math.min(82, w * 0.08),
        ry: Math.min(42, depth * 0.105),
      },
      fungus: {
        id: 'fungus',
        label: '發光共生菌圃',
        icon: '🍄',
        x: this.nodes.fungus.x,
        y: this.nodes.fungus.y,
        rx: Math.min(80, w * 0.078),
        ry: Math.min(40, depth * 0.1),
      },
    };
  }

  // BFS 尋路：回傳節點名稱陣列
  findPath(fromId, toId) {
    if (fromId === toId) return [fromId];
    const adj = {};
    for (const key of Object.keys(this.nodes)) adj[key] = [];
    for (const [a, b] of this.edges) {
      adj[a].push(b);
      adj[b].push(a);
    }
    const queue = [[fromId]];
    const visited = new Set([fromId]);
    while (queue.length > 0) {
      const path = queue.shift();
      const cur = path[path.length - 1];
      for (const nxt of adj[cur] || []) {
        if (visited.has(nxt)) continue;
        const nextPath = [...path, nxt];
        if (nxt === toId) return nextPath;
        visited.add(nxt);
        queue.push(nextPath);
      }
    }
    return [fromId, toId];
  }

  nearestNodeId(x, y) {
    let best = 'hub';
    let bestD = Infinity;
    for (const [id, pt] of Object.entries(this.nodes)) {
      const d = Math.hypot(pt.x - x, pt.y - y);
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  }

  setTheme(theme) {
    this.theme = theme === 'crystal' ? 'crystal' : 'amber';
  }

  setDay(isDay) {
    this.isDay = Boolean(isDay);
    this.tempC = this.isDay ? 27.2 : 24.4;
  }

  setLamp(on, xNorm, yNorm) {
    this.lamp.on = Boolean(on);
    if (typeof xNorm === 'number') this.lamp.xNorm = Math.max(0, Math.min(1, xNorm));
    if (typeof yNorm === 'number') this.lamp.yNorm = Math.max(0, Math.min(1, yNorm));
  }

  growFungus(amount = 1) {
    this.fungusXp += amount;
    const nextLv = Math.min(5, 1 + Math.floor(this.fungusXp / 3));
    if (nextLv > this.fungusLevel) {
      this.fungusLevel = nextLv;
      return true;
    }
    return false;
  }

  sprayMist(xNorm = 0.5, strength = 1.0) {
    const cx = Math.max(0.05, Math.min(0.95, xNorm)) * this.w;
    this.humidity = Math.min(96, this.humidity + 10 * strength);
    this.glassFog.push({
      x: cx,
      y: this.surfaceY + (this.h - this.surfaceY) * (0.28 + Math.random() * 0.4),
      r: 120 + 60 * strength,
      alpha: Math.min(0.36, 0.22 * strength),
      life: 1,
    });
    const count = Math.round(18 * strength);
    for (let i = 0; i < count; i++) {
      this.mistDrops.push({
        x: cx + (Math.random() - 0.5) * 210,
        y: Math.max(12, this.surfaceY * (0.2 + Math.random() * 0.8) + Math.random() * 140),
        r: 1.4 + Math.random() * 2.8,
        vy: 14 + Math.random() * 28,
        life: 1,
      });
    }
  }

  triggerKnock(x, y) {
    this.knockRings.push({
      x: typeof x === 'number' ? x : this.w * 0.5,
      y: typeof y === 'number' ? y : this.h * 0.5,
      r: 12,
      alpha: 0.9,
    });
  }

  update(dt) {
    // 濕度緩慢回落到舒適基準
    const baseHum = this.isDay ? 60 : 68;
    this.humidity += (baseHum - this.humidity) * dt * 0.03;

    for (let i = this.knockRings.length - 1; i >= 0; i--) {
      const k = this.knockRings[i];
      k.r += 320 * dt;
      k.alpha -= 0.95 * dt;
      if (k.alpha <= 0) this.knockRings.splice(i, 1);
    }

    for (let i = this.mistDrops.length - 1; i >= 0; i--) {
      const d = this.mistDrops[i];
      d.y += d.vy * dt;
      d.life -= 0.22 * dt;
      if (d.life <= 0 || d.y > this.h) this.mistDrops.splice(i, 1);
    }

    for (let i = this.glassFog.length - 1; i >= 0; i--) {
      const f = this.glassFog[i];
      f.life -= 0.09 * dt;
      if (f.life <= 0) this.glassFog.splice(i, 1);
    }
  }

  drawBack(ctx, timeSec, holoMode = false) {
    const th = THEMES[this.theme] || THEMES.amber;
    const w = this.w;
    const h = this.h;

    if (holoMode) {
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
    } else {
      // 天空背景
      const skyGrad = ctx.createLinearGradient(0, 0, 0, this.surfaceY + 24);
      skyGrad.addColorStop(0, this.isDay ? th.daySkyTop : th.skyTop);
      skyGrad.addColorStop(1, this.isDay ? th.daySkyBottom : th.skyBottom);
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, w, this.surfaceY + 30);

      // 星光（夜晚）
      if (!this.isDay) {
        ctx.save();
        for (const s of this.stars) {
          const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(timeSec * 1.4 + s.p));
          ctx.globalAlpha = twinkle * 0.65;
          ctx.fillStyle = this.theme === 'crystal' ? '#b8f2ff' : '#fff0c4';
          ctx.beginPath();
          ctx.arc(s.x * w, s.y * this.surfaceY, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 地下剖面沙土層
      const soilGrad = ctx.createLinearGradient(0, this.surfaceY - 24, 0, h);
      soilGrad.addColorStop(0, th.soilTop);
      soilGrad.addColorStop(0.45, th.soilMid);
      soilGrad.addColorStop(1, th.soilBottom);
      ctx.fillStyle = soilGrad;
      ctx.beginPath();
      ctx.moveTo(0, h);
      for (let x = 0; x <= w; x += 20) {
        ctx.lineTo(x, this.getSurfaceY(x));
      }
      ctx.lineTo(w, h);
      ctx.closePath();
      ctx.fill();

      // 沙層地質水平紋路
      ctx.save();
      for (let i = 0; i < 6; i++) {
        const yBase = this.surfaceY + 46 + i * ((h - this.surfaceY) / 6.3);
        ctx.strokeStyle = th.strata[i % th.strata.length];
        ctx.lineWidth = 2 + (i % 2) * 1.2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 32) {
          const y = yBase + Math.sin(x * 0.008 + i * 1.7) * 8;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // 小石礫裝飾
      ctx.save();
      for (const p of this.pebbles) {
        ctx.globalAlpha = p.a;
        ctx.fillStyle = th.surfaceLine;
        ctx.beginPath();
        ctx.ellipse(p.xNorm * w, p.yNorm * h, p.r, p.r * 0.65, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // 地表發光地平線
    glowStroke(ctx, th.surfaceLine, th.tunnelEdgeGlow, 1.8, 10, (c) => {
      for (let x = 0; x <= w; x += 18) {
        const y = this.getSurfaceY(x);
        if (x === 0) c.moveTo(x, y);
        else c.lineTo(x, y);
      }
    });

    // 地表發光草叢（套用三層風場 triLayerWind）
    const gust = 0.85 + 0.3 * Math.sin(timeSec * 0.45);
    ctx.save();
    for (const g of this.grass) {
      const gx = g.xNorm * w;
      const distMound = Math.abs(gx - w * 0.34);
      const distSide = Math.abs(gx - w * 0.62);
      if (distMound < 36 || distSide < 24) continue;
      const gy = this.getSurfaceY(gx);
      const sway = triLayerWind(timeSec, gx, g.phase, gust) * 9;
      glowStroke(ctx, th.grassCore, th.grassGlow, 1.15, 6, (c) => {
        c.moveTo(gx, gy + 1);
        c.quadraticCurveTo(gx + sway * 0.45, gy - g.h * 0.55, gx + sway + g.lean * 8, gy - g.h);
      });
    }
    ctx.restore();

    // 有機隧道連通底層（外框發光 + 內部深空）
    const tunnelWidth = Math.max(24, Math.min(34, w * 0.026));
    if (!holoMode) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = th.tunnelFill;
      ctx.lineWidth = tunnelWidth;
      ctx.beginPath();
      for (const [a, b] of this.edges) {
        const pa = this.nodes[a];
        const pb = this.nodes[b];
        const mx = (pa.x + pb.x) * 0.5 + (a === 'hub' ? 12 : -8);
        const my = (pa.y + pb.y) * 0.5 + 10;
        ctx.moveTo(pa.x, pa.y);
        ctx.quadraticCurveTo(mx, my, pb.x, pb.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    glowStroke(ctx, th.tunnelEdgeCore, th.tunnelEdgeGlow, holoMode ? 1.5 : 1.35, 9, (c) => {
      for (const [a, b] of this.edges) {
        const pa = this.nodes[a];
        const pb = this.nodes[b];
        const mx = (pa.x + pb.x) * 0.5 + (a === 'hub' ? 12 : -8);
        const my = (pa.y + pb.y) * 0.5 + 10;
        c.moveTo(pa.x, pa.y);
        c.quadraticCurveTo(mx, my, pb.x, pb.y);
      }
    });

    // 四大腔室
    for (const ch of Object.values(this.chambers)) {
      if (!holoMode) {
        ctx.save();
        ctx.fillStyle = th.tunnelFill;
        ctx.beginPath();
        ctx.ellipse(ch.x, ch.y, ch.rx, ch.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      glowStroke(ctx, th.chamberCore, th.chamberGlow, 1.75, 11, (c) => {
        c.ellipse(ch.x, ch.y, ch.rx, ch.ry, 0, 0, Math.PI * 2);
      });

      // 腔室標籤微字
      ctx.save();
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "PingFang TC", sans-serif';
      ctx.fillStyle = th.chamberCore;
      ctx.globalAlpha = 0.72;
      ctx.textAlign = 'center';
      ctx.fillText(`${ch.icon} ${ch.label}`, ch.x, ch.y + ch.ry + 15);
      ctx.restore();
    }

    // 🍄 共生菌圃發光小蘑菇（隨等級長高增加）
    const fg = this.chambers.fungus;
    if (fg) {
      for (const m of this.mushrooms) {
        if (m.reqLevel > this.fungusLevel) continue;
        const mx = fg.x + m.offX * (fg.rx / 78);
        const baseY = fg.y + fg.ry * 0.62;
        const pulse = 0.85 + 0.15 * Math.sin(timeSec * 2.2 + m.phase);
        const mH = m.h * (0.85 + this.fungusLevel * 0.1);
        const capR = m.cap * (0.8 + this.fungusLevel * 0.08);
        glowStroke(ctx, '#b2ffca', '#1dc96d', 1.3, 8, (c) => {
          c.moveTo(mx, baseY);
          c.lineTo(mx, baseY - mH);
        });
        ctx.save();
        ctx.fillStyle = '#7effb6';
        ctx.globalAlpha = 0.55 * pulse;
        ctx.shadowColor = '#1ae080';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.arc(mx, baseY - mH, capR, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
        glowDot(ctx, mx, baseY - mH - 1.5, 1.5, '#e8fff2', '#22d97e', 8);
      }
    }

    // 微丘巢口亮點
    glowDot(ctx, this.nodes.entrance.x, this.nodes.entrance.y, 4.5, '#ffe7a3', '#d97b00', 14);
    glowDot(ctx, this.nodes.sideDoor.x, this.nodes.sideDoor.y, 3.2, '#a3e8ff', '#1a8cd9', 10);
  }

  drawFront(ctx, timeSec) {
    // 觀察暖燈光束
    if (this.lamp.on) {
      const lx = this.lamp.xNorm * this.w;
      const ly = this.lamp.yNorm * this.h;
      const rad = Math.min(this.w, this.h) * 0.28;
      ctx.save();
      const grad = ctx.createRadialGradient(lx, ly, 12, lx, ly, rad);
      grad.addColorStop(0, 'rgba(255, 224, 138, 0.34)');
      grad.addColorStop(0.55, 'rgba(255, 178, 72, 0.14)');
      grad.addColorStop(1, 'rgba(255, 150, 40, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(lx, ly, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Wet Glass 徑向薄霧蒸發層
    for (const f of this.glassFog) {
      ctx.save();
      const grad = ctx.createRadialGradient(f.x, f.y, 10, f.x, f.y, f.r);
      grad.addColorStop(0, `rgba(210, 245, 255, ${f.alpha * f.life})`);
      grad.addColorStop(1, 'rgba(210, 245, 255, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 噴霧水珠
    for (const d of this.mistDrops) {
      ctx.save();
      ctx.globalAlpha = d.life * 0.72;
      ctx.fillStyle = '#c9f2ff';
      ctx.shadowColor = '#66d6ff';
      ctx.shadowBlur = 5;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 敲擊玻璃震波
    for (const k of this.knockRings) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, k.alpha);
      ctx.strokeStyle = this.theme === 'crystal' ? '#8ef5ff' : '#ffd86b';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = ctx.strokeStyle;
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(k.x, k.y, k.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}
