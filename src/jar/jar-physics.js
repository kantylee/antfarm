// 3D 糖蜜餵食罐物理模擬：
// 支援傾倒角度積分、超過 pourThresholdDeg 時依 pourCooldownMs 釋放餌料回傳 { count, angleDeg }，
// 立起（小於 refillAngleDeg）時依 refillRate 自動補滿存量。

import { JAR_CONFIG } from '../shared/config.js';

export function jarRadiusAt(y) {
  if (y < -1.12) return 0.72;
  if (y < 0.52) return 0.80;
  if (y < 0.86) {
    const t = (y - 0.52) / (0.86 - 0.52);
    return 0.80 - t * 0.34;
  }
  return 0.46;
}

export class HoneyJarPhysics {
  constructor() {
    this.capacity = JAR_CONFIG.capacity;
    this.remaining = this.capacity;
    this.angleDeg = 0;
    this.lidAngle = 0;
    this.particles = [];
    this.falling = [];
    this.pourCooldownMs = 0;
    this.pourTimerMs = 0;
    this.refillAccumulator = 0;
    this.grainScale = 1.0;
    this.isLeaf = false;
    this.isCrystal = false;
    this.resetFull();
  }

  setFoodProfile(spec = {}) {
    this.isLeaf = Boolean(spec.isLeaf);
    this.isCrystal = Boolean(spec.isCrystal);
    if (spec.isLeaf) this.grainScale = 1.18;
    else if (spec.isProtein) this.grainScale = 1.12;
    else if (spec.isCrystal) this.grainScale = 1.04;
    else if (spec.isGlowDew) this.grainScale = 0.94;
    else this.grainScale = 1.0;
  }

  resetFull() {
    this.remaining = this.capacity;
    this.particles = [];
    this.falling = [];
    this.pourCooldownMs = 0;
    this.pourTimerMs = 0;
    this.refillAccumulator = 0;

    const cols = 6;
    for (let i = 0; i < this.capacity; i++) {
      this.particles.push(this._makeParticle(i, cols, true));
    }
  }

  _makeParticle(index, cols = 6, packed = false) {
    const row = Math.floor(index / cols);
    const col = index % cols;
    const baseY = packed ? -1.02 + row * 0.24 : 0.34 + Math.random() * 0.24;
    const y = Math.min(0.42, baseY + (Math.random() - 0.5) * 0.04);
    const rLimit = jarRadiusAt(y) - 0.14;
    const frac = cols > 1 ? (col / (cols - 1)) * 2 - 1 : 0;
    const x = packed
      ? frac * rLimit * 0.82 + (Math.random() - 0.5) * 0.06
      : (Math.random() - 0.5) * 0.58;
    return {
      x,
      y,
      z: (Math.random() - 0.5) * 0.54,
      vx: packed ? 0 : (Math.random() - 0.5) * 0.35,
      vy: packed ? 0 : -0.65,
      r: (0.095 + Math.random() * 0.022) * this.grainScale,
      spin: Math.random() * Math.PI * 2,
      spinVel: (Math.random() - 0.5) * 2.4,
    };
  }

  get fillRatio() {
    return Math.max(0, Math.min(1, this.remaining / Math.max(1, this.capacity)));
  }

  step(dt, tiltDeg = 0) {
    const h = Math.min(0.05, Math.max(0, dt));
    const dtMs = h * 1000;
    const clampedAngle = Math.max(-JAR_CONFIG.maxAngleDeg, Math.min(JAR_CONFIG.maxAngleDeg, tiltDeg));
    this.angleDeg = clampedAngle;

    const absTilt = Math.abs(clampedAngle);
    const rad = (clampedAngle * Math.PI) / 180;
    const gx = Math.sin(rad) * 10.5;
    const gy = -Math.cos(rad) * 10.5;

    // 傾斜開蓋動畫
    const targetLid = absTilt > 22 ? Math.min(1.48, ((absTilt - 22) / 56) * 1.48) : 0;
    this.lidAngle += (targetLid - this.lidAngle) * Math.min(1, h * 11);

    // 立起時自動補滿存量
    if (absTilt <= JAR_CONFIG.refillAngleDeg && this.remaining < this.capacity) {
      this.refillAccumulator += h * JAR_CONFIG.refillRate;
      while (this.refillAccumulator >= 1 && this.remaining < this.capacity) {
        this.refillAccumulator -= 1;
        this.remaining += 1;
        if (this.particles.length < this.capacity) {
          this.particles.push(this._makeParticle(this.particles.length, 6, false));
        }
      }
    } else if (absTilt > JAR_CONFIG.refillAngleDeg) {
      this.refillAccumulator = 0;
    }

    // 罐內粒子重力與速度積分
    const ps = this.particles;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.vx = (p.vx + gx * h) * 0.965;
      p.vy = (p.vy + gy * h) * 0.965;
      p.x += p.vx * h;
      p.y += p.vy * h;
      p.spin += p.spinVel * h;
    }

    // 簡易碰撞推開
    for (let iter = 0; iter < 2; iter++) {
      for (let i = 0; i < ps.length; i++) {
        const a = ps[i];
        for (let j = i + 1; j < ps.length; j++) {
          const b = ps[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const minD = (a.r + b.r) * 1.05;
          const d2 = dx * dx + dy * dy;
          if (d2 > 1e-6 && d2 < minD * minD) {
            const d = Math.sqrt(d2);
            const push = (minD - d) * 0.42;
            const nx = dx / d;
            const ny = dy / d;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
          }
        }
      }
    }

    // 瓶壁約束
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p.y < -1.08) {
        p.y = -1.08;
        if (p.vy < 0) p.vy *= -0.2;
      }
      if (p.y > 0.98) {
        p.y = 0.98;
        if (p.vy > 0) p.vy *= -0.18;
      }
      const rLim = Math.max(0.18, jarRadiusAt(p.y) - p.r * 0.85);
      if (p.x < -rLim) {
        p.x = -rLim;
        if (p.vx < 0) p.vx *= -0.24;
      } else if (p.x > rLim) {
        p.x = rLim;
        if (p.vx > 0) p.vx *= -0.24;
      }
    }

    // 傾倒釋放：超過 pourThresholdDeg 時依 pourCooldownMs 釋放餌料
    let count = 0;
    this.pourCooldownMs = Math.max(0, this.pourCooldownMs - dtMs);
    const canPour = absTilt >= JAR_CONFIG.pourThresholdDeg && this.remaining > 0 && this.lidAngle > 0.2;

    if (canPour) {
      const intensity = Math.min(1, (absTilt - JAR_CONFIG.pourThresholdDeg) / 55);
      const effectiveCooldown = JAR_CONFIG.pourCooldownMs * (1.0 - intensity * 0.42);
      this.pourTimerMs += dtMs;

      if (this.pourCooldownMs <= 0 && this.pourTimerMs >= effectiveCooldown) {
        this.pourTimerMs = 0;
        this.pourCooldownMs = Math.max(110, effectiveCooldown);

        const releaseBatch = absTilt > 78 && this.remaining >= 2 ? 2 : 1;
        for (let b = 0; b < releaseBatch && this.remaining > 0; b++) {
          this.remaining -= 1;
          count += 1;

          // 從最靠近瓶口的粒子釋放
          let removed = null;
          if (ps.length > 0) {
            let bestIdx = 0;
            let bestY = -Infinity;
            for (let i = 0; i < ps.length; i++) {
              if (ps[i].y > bestY) {
                bestY = ps[i].y;
                bestIdx = i;
              }
            }
            removed = ps.splice(bestIdx, 1)[0];
          }

          const dir = clampedAngle >= 0 ? 1 : -1;
          this.falling.push({
            x: dir * (0.18 + Math.random() * 0.14),
            y: 1.15,
            z: removed ? removed.z : (Math.random() - 0.5) * 0.35,
            vx: dir * (0.95 + Math.random() * 0.65),
            vy: 0.72 + Math.random() * 0.42,
            r: removed ? removed.r : 0.1 * this.grainScale,
            spin: Math.random() * Math.PI * 2,
            spinVel: dir * (2.5 + Math.random() * 2.2),
            age: 0,
            maxAge: 0.58,
          });
        }
      }
    } else {
      this.pourTimerMs = 0;
    }

    // 更新瓶口掉落粒子動畫
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.age += h;
      f.vx += gx * h * 0.52;
      f.vy += gy * h * 0.52;
      f.x += f.vx * h;
      f.y += f.vy * h;
      f.spin += f.spinVel * h;
      if (f.age >= f.maxAge) this.falling.splice(i, 1);
    }

    return {
      count,
      angleDeg: Math.round(clampedAngle),
    };
  }
}
