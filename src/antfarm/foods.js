// 5 款餌料落地、拆解份量 bitesLeft、擴散氣味光環與近距採樣防繞圈

import { FOOD_TYPES } from '../shared/config.js';
import { glowDot, glowStroke } from './glow-draw.js';

export class FoodSystem {
  constructor() {
    this.items = [];
    this.maxItems = 28;
  }

  clear() {
    this.items = [];
  }

  spawn(x, count = 1, foodType = 'honey_drop', habitat) {
    const spec = FOOD_TYPES[foodType] || FOOD_TYPES.honey_drop;
    const n = Math.max(1, Math.min(8, Math.round(count)));
    const margin = 44;
    const maxX = Math.max(margin + 20, (habitat?.w || 1280) - margin);

    for (let i = 0; i < n; i++) {
      if (this.items.length >= this.maxItems) {
        this.items.shift();
      }
      const jitter = (Math.random() - 0.5) * (n > 1 ? 56 : 18);
      const px = Math.max(margin, Math.min(maxX, x + jitter));
      const startY = Math.max(18, (habitat?.surfaceY || 180) - 90 - Math.random() * 45);
      const bites = spec.isLeaf ? 6 : spec.isProtein ? 6 : 5;
      this.items.push({
        id: `food-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type: spec.id,
        spec,
        x: px,
        y: startY,
        vy: 30 + Math.random() * 25,
        vx: (Math.random() - 0.5) * 18,
        landed: false,
        bitesLeft: bites,
        maxBites: bites,
        scentRadius: 150,
        bornAt: performance.now() / 1000,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  update(dt, habitat) {
    const surfaceY = habitat?.surfaceY ?? 182;
    for (let i = this.items.length - 1; i >= 0; i--) {
      const f = this.items[i];
      if (!f.landed) {
        f.vy += 420 * dt;
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        const groundY = habitat?.getSurfaceY ? habitat.getSurfaceY(f.x) : surfaceY;
        if (f.y >= groundY - 4) {
          f.y = groundY - 4;
          f.vy = 0;
          f.vx = 0;
          f.landed = true;
        }
      }
      if (f.bitesLeft <= 0) {
        this.items.splice(i, 1);
      }
    }
  }

  // 供工蟻近距偵測食物與避免繞圈的氣味梯度採樣
  sampleScentAt(x, y) {
    let total = 0;
    let nearest = null;
    let nearestDist = Infinity;

    for (const f of this.items) {
      if (!f.landed || f.bitesLeft <= 0) continue;
      const dx = f.x - x;
      const dy = f.y - y;
      const dist = Math.hypot(dx, dy);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearest = f;
      }
      if (dist < f.scentRadius) {
        const s = 1 - dist / f.scentRadius;
        total += s * s;
      }
    }

    return { strength: total, nearest, dist: nearestDist };
  }

  takeBite(food) {
    if (!food || food.bitesLeft <= 0) return null;
    food.bitesLeft -= 1;
    return { ...food.spec, foodType: food.type };
  }

  getCount() {
    return this.items.length;
  }

  draw(ctx, timeSec) {
    for (const f of this.items) {
      const sp = f.spec;
      const ratio = Math.max(0.28, f.bitesLeft / f.maxBites);
      const pulse = 0.85 + 0.15 * Math.sin(timeSec * 3.1 + f.phase);

      // 擴散香氣光環
      if (f.landed) {
        const ringT = (timeSec * 0.45 + f.phase) % 1;
        ctx.save();
        ctx.strokeStyle = sp.core;
        ctx.globalAlpha = (1 - ringT) * 0.24;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(f.x, f.y, 12 + ringT * 38, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.scale(0.8 + ratio * 0.35, 0.8 + ratio * 0.35);

      if (sp.isLeaf) {
        ctx.save();
        ctx.fillStyle = sp.core;
        ctx.globalAlpha = 0.34;
        ctx.shadowColor = sp.glow;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.moveTo(-12, 2);
        ctx.quadraticCurveTo(-2, -13, 13, -6);
        ctx.quadraticCurveTo(8, 8, -12, 2);
        ctx.fill();
        ctx.restore();
        glowStroke(ctx, sp.core, sp.glow, 1.5, 9, (c) => {
          c.moveTo(-12, 2);
          c.quadraticCurveTo(-2, -13, 13, -6);
          c.quadraticCurveTo(8, 8, -12, 2);
          c.moveTo(-9, 1);
          c.lineTo(9, -4.5);
        });
      } else if (sp.isCrystal) {
        ctx.rotate(0.2);
        ctx.save();
        ctx.fillStyle = sp.core;
        ctx.globalAlpha = 0.36;
        ctx.shadowColor = sp.glow;
        ctx.shadowBlur = 14;
        ctx.fillRect(-7.5, -7.5, 15, 15);
        ctx.restore();
        glowStroke(ctx, sp.core, sp.glow, 1.5, 10, (c) => {
          c.rect(-7.5, -7.5, 15, 15);
        });
        glowDot(ctx, -2.5, -2.5, 1.8, '#ffffff', sp.glow, 6);
      } else if (sp.isProtein) {
        ctx.save();
        ctx.fillStyle = sp.core;
        ctx.globalAlpha = 0.36;
        ctx.shadowColor = sp.glow;
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.ellipse(0, 0, 9.5, 6.8, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        glowStroke(ctx, sp.core, sp.glow, 1.5, 9, (c) => {
          c.ellipse(0, 0, 9.5, 6.8, -0.25, 0, Math.PI * 2);
        });
      } else {
        // 琥珀花蜜 / 螢光藍甘露（圓潤發光液滴）
        const r = 8.5 * pulse;
        ctx.save();
        const grad = ctx.createRadialGradient(-2.5, -3, 1.2, 0, 0, r * 1.35);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.45, sp.core);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.globalAlpha = 0.72;
        ctx.shadowColor = sp.glow;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        glowStroke(ctx, sp.core, sp.glow, 1.4, 9, (c) => {
          c.arc(0, 0, r * 0.78, 0, Math.PI * 2);
        });
      }

      ctx.restore();
    }
  }
}
