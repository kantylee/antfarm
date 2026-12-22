// AntFarm 完整階級與生態狀態機：
// 蟻后核心室產卵、育嬰室成長羽化、倒掛蜜罐儲蜜蟻膨脹、覓食工蟻雙觸角費洛蒙採樣＋近距鎖定、
// 巨顎兵蟻與雙巢偵察對峙、物種圖鑑編組

import { ANT_SPECIES_MAP, drawAnt, drawBrood, drawReplete } from './species.js';
import { glowDot } from './glow-draw.js';

function normalizeAngle(a) {
  let r = a;
  while (r > Math.PI) r -= Math.PI * 2;
  while (r < -Math.PI) r += Math.PI * 2;
  return r;
}

export class AntColony {
  constructor(habitat, foods, pheromones, callbacks = {}) {
    this.habitat = habitat;
    this.foods = foods;
    this.pheromones = pheromones;
    this.cb = callbacks;

    this.queen = null;
    this.ants = [];
    this.enemies = [];
    this.repletes = [];
    this.brood = [];
    this.sparks = [];

    this.foodStores = 6;
    this.eggTimer = 4.5;
    this.skirmishWins = 0;

    this.speciesPool = ['honeypot', 'leafcutter', 'army', 'weaver', 'ghost'];
    this._seedColony();
  }

  _seedColony() {
    this.ants = [];
    this.enemies = [];
    this.brood = [];
    this.repletes = [];
    this.sparks = [];

    const qc = this.habitat.chambers.queen;
    this.queen = {
      id: 'queen-0',
      caste: 'queen',
      species: ANT_SPECIES_MAP.honeypot,
      x: qc.x,
      y: qc.y + 4,
      heading: -0.1,
      speedNow: 0,
      phase: 0,
      state: 'laying',
    };

    // 倒掛發光蜜罐儲蜜蟻（在儲糧室天花板）
    const gr = this.habitat.chambers.granary;
    const repleteColors = [
      { core: '#ffe078', glow: '#d97a00' },
      { core: '#ffba52', glow: '#c95e00' },
      { core: '#7ef4ff', glow: '#1298d9' },
      { core: '#ffe99e', glow: '#d48a00' },
    ];
    for (let i = 0; i < 4; i++) {
      this.repletes.push({
        x: gr.x - gr.rx * 0.56 + i * (gr.rx * 0.38),
        y: gr.y - gr.ry + 8 + Math.abs(i - 1.5) * 4,
        fill: 0.42 + (i % 2) * 0.18,
        colorCore: repleteColors[i].core,
        colorGlow: repleteColors[i].glow,
        phase: i * 1.4,
      });
    }

    // 育嬰室初始卵幼繭
    const nr = this.habitat.chambers.nursery;
    for (let i = 0; i < 4; i++) {
      this.brood.push({
        stage: i === 0 ? 'pupa' : (i < 3 ? 'larva' : 'egg'),
        caste: i === 0 ? 'soldier' : 'worker',
        speciesId: this.speciesPool[i % this.speciesPool.length],
        progress: i === 0 ? 0.55 : Math.random() * 0.5,
        x: nr.x + (Math.random() - 0.5) * nr.rx * 0.9,
        y: nr.y + 6 + (Math.random() - 0.5) * 16,
        angle: (Math.random() - 0.5) * 1.2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    // 初始工蟻與兵蟻
    for (let i = 0; i < 12; i++) {
      const spId = this.speciesPool[i % this.speciesPool.length];
      this._spawnAnt(i < 3 ? 'soldier' : 'worker', spId, i < 6 ? 'surface' : 'hub');
    }
  }

  _spawnAnt(caste, speciesId, spawnWhere = 'nursery') {
    const sp = ANT_SPECIES_MAP[speciesId] || ANT_SPECIES_MAP.honeypot;
    let x = this.habitat.nodes.hub.x;
    let y = this.habitat.nodes.hub.y;
    let state = 'forage';

    if (spawnWhere === 'surface') {
      const ent = this.habitat.nodes.entrance;
      x = ent.x + (Math.random() - 0.5) * 160;
      y = this.habitat.getSurfaceY(x) - 2;
      state = 'forage';
    } else if (spawnWhere === 'nursery') {
      const nr = this.habitat.chambers.nursery;
      x = nr.x + (Math.random() - 0.5) * 26;
      y = nr.y + (Math.random() - 0.5) * 14;
      state = 'exitTunnel';
    }

    const ant = {
      id: `ant-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      caste,
      species: sp,
      x,
      y,
      heading: Math.random() * Math.PI * 2,
      speedNow: 24,
      phase: Math.random() * Math.PI * 2,
      state, // 'forage' | 'returnTunnel' | 'enterTunnel' | 'exitTunnel' | 'defend' | 'patrol'
      carrying: null,
      tintColor: null,
      path: [],
      pathIdx: 0,
      targetNode: 'entrance',
      depositTimer: 0,
      attacking: false,
      wanderDir: Math.random() < 0.5 ? -1 : 1,
      wanderTimer: 1 + Math.random() * 2,
    };

    if (state === 'exitTunnel') {
      const from = this.habitat.nearestNodeId(x, y);
      ant.path = this.habitat.findPath(from, Math.random() < 0.68 ? 'entrance' : 'sideDoor');
      ant.pathIdx = 0;
    }

    this.ants.push(ant);
    return ant;
  }

  triggerSkirmish() {
    if (this.enemies.length >= 4) return false;
    const count = 3 + (Math.random() < 0.45 ? 1 : 0);
    const startX = this.habitat.w - 46;
    for (let i = 0; i < count; i++) {
      const ex = startX - i * 26;
      const ey = this.habitat.getSurfaceY(ex) - 2;
      this.enemies.push({
        id: `enemy-${Date.now()}-${i}`,
        isEnemy: true,
        caste: 'soldier',
        species: ANT_SPECIES_MAP.fire,
        x: ex,
        y: ey,
        heading: Math.PI,
        speedNow: 54,
        phase: Math.random() * Math.PI * 2,
        hp: 3,
        attacking: false,
        hitCooldown: 0,
      });
    }

    // 巢口釋放赤紅 alarm 警戒波召喚兵蟻衝出地表
    const ent = this.habitat.nodes.entrance;
    this.pheromones.paintTrail(ent.x, ent.y, 48, 'alarm', 1.1);
    for (const a of this.ants) {
      if (a.caste === 'soldier' || this.ants.filter((x) => x.state === 'defend').length < 4) {
        if (!a.carrying) {
          a.state = 'defend';
          const from = this.habitat.nearestNodeId(a.x, a.y);
          if (a.y > this.habitat.getSurfaceY(a.x) + 12) {
            a.path = this.habitat.findPath(from, 'entrance');
            a.pathIdx = 0;
          } else {
            a.path = [];
          }
        }
      }
    }
    return true;
  }

  _spawnSpark(x, y, color = '#ffdd88') {
    for (let i = 0; i < 6; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 85;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        color,
        life: 1,
      });
    }
  }

  _moveAlongPath(ant, dt, speed) {
    if (!ant.path || ant.pathIdx >= ant.path.length) return true;
    const node = this.habitat.nodes[ant.path[ant.pathIdx]];
    if (!node) return true;
    const dx = node.x - ant.x;
    const dy = node.y - ant.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 10) {
      ant.pathIdx++;
      return ant.pathIdx >= ant.path.length;
    }
    const targetHeading = Math.atan2(dy, dx);
    ant.heading += normalizeAngle(targetHeading - ant.heading) * Math.min(1, dt * 10);
    ant.x += (dx / dist) * speed * dt;
    ant.y += (dy / dist) * speed * dt;
    ant.speedNow = speed;
    return false;
  }

  _depositCarryAtChamber(ant) {
    const food = ant.carrying;
    if (!food) return;
    ant.carrying = null;
    this.foodStores += 1;

    if (food.isLeaf) {
      const leveled = this.habitat.growFungus(1);
      if (leveled) {
        this.pheromones.paintTrail(this.habitat.chambers.fungus.x, this.habitat.chambers.fungus.y, 34, 'toHome', 0.8);
      }
    } else if (food.id === 'honey_drop' || food.id === 'glow_dew') {
      const rep = this.repletes[Math.floor(Math.random() * this.repletes.length)];
      if (rep) {
        rep.fill = Math.min(1, rep.fill + 0.14);
        rep.colorCore = food.core;
        rep.colorGlow = food.glow;
      }
    }

    const isFavorite = ant.species?.favoriteFood === food.id;
    this.cb.onHarvest?.({
      species: ant.species?.name || '工蟻',
      food: food.name || '餌料',
      isFavorite,
    });
  }

  update(dt, timeSec) {
    const w = this.habitat.w;
    const humBoost = 0.8 + (this.habitat.humidity / 100) * 0.9;

    // 蟻后微動與產卵
    if (this.queen) {
      const qc = this.habitat.chambers.queen;
      this.queen.x = qc.x + Math.sin(timeSec * 0.4) * 10;
      this.queen.y = qc.y + 4 + Math.cos(timeSec * 0.35) * 3;
      this.queen.heading = Math.sin(timeSec * 0.25) * 0.2;

      this.eggTimer -= dt * (this.foodStores > 4 ? 1.25 : 0.7);
      if (this.eggTimer <= 0 && this.brood.length < 14 && this.ants.length < 36) {
        this.eggTimer = 9 + Math.random() * 5;
        const nr = this.habitat.chambers.nursery;
        this.brood.push({
          stage: 'egg',
          caste: Math.random() < 0.24 ? 'soldier' : 'worker',
          speciesId: this.speciesPool[Math.floor(Math.random() * this.speciesPool.length)],
          progress: 0,
          x: nr.x + (Math.random() - 0.5) * nr.rx * 0.9,
          y: nr.y + 6 + (Math.random() - 0.5) * 16,
          angle: (Math.random() - 0.5) * 1.4,
          phase: Math.random() * Math.PI * 2,
        });
      }
    }

    // 育嬰室卵 / 幼蟲 / 繭成長與羽化
    for (let i = this.brood.length - 1; i >= 0; i--) {
      const b = this.brood[i];
      const rate = b.stage === 'egg' ? 0.055 : (b.stage === 'larva' ? 0.045 : 0.05);
      b.progress += rate * humBoost * dt;
      if (b.progress >= 1) {
        if (b.stage === 'egg') {
          b.stage = 'larva';
          b.progress = 0;
        } else if (b.stage === 'larva') {
          b.stage = 'pupa';
          b.progress = 0;
        } else {
          this.brood.splice(i, 1);
          const sp = ANT_SPECIES_MAP[b.speciesId] || ANT_SPECIES_MAP.honeypot;
          if (this.ants.length < 36) {
            this._spawnAnt(b.caste, b.speciesId, 'nursery');
          }
          this.cb.onHatch?.({ caste: b.caste, species: sp.name });
        }
      }
    }

    // 更新外來偵察蟻
    const ent = this.habitat.nodes.entrance;
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      e.hitCooldown = Math.max(0, e.hitCooldown - dt);
      const targetX = ent.x + 70;
      const dx = targetX - e.x;
      if (Math.abs(dx) > 14 && !e.attacking) {
        e.x += Math.sign(dx) * 44 * dt;
        e.heading = dx > 0 ? 0 : Math.PI;
        e.speedNow = 44;
      } else {
        e.speedNow = 10;
      }
      e.y = this.habitat.getSurfaceY(e.x) - 2;
      e.attacking = false;
    }

    // 更新每隻螞蟻
    for (const ant of this.ants) {
      const baseSpeed = (ant.species?.speed || 64) * (this.habitat.isDay ? 0.92 : 1.08);
      ant.attacking = false;
      ant.depositTimer = Math.max(0, ant.depositTimer - dt);

      // 對峙防衛模式
      if (ant.state === 'defend') {
        if (this.enemies.length === 0) {
          ant.state = 'forage';
          continue;
        }
        const sy = this.habitat.getSurfaceY(ant.x);
        if (ant.y > sy + 14) {
          this.pheromones.deposit('alarm', ant.x, ant.y, 0.08);
          this._moveAlongPath(ant, dt, baseSpeed * 1.25);
          continue;
        }
        let target = this.enemies[0];
        let bestD = Infinity;
        for (const e of this.enemies) {
          const d = Math.hypot(e.x - ant.x, e.y - ant.y);
          if (d < bestD) { bestD = d; target = e; }
        }
        const dx = target.x - ant.x;
        if (bestD > 16) {
          ant.x += Math.sign(dx) * baseSpeed * 1.22 * dt;
          ant.y = this.habitat.getSurfaceY(ant.x) - 2;
          ant.heading = dx >= 0 ? 0 : Math.PI;
          ant.speedNow = baseSpeed * 1.22;
        } else {
          ant.attacking = true;
          target.attacking = true;
          if (target.hitCooldown <= 0) {
            target.hp -= ant.caste === 'soldier' ? 1.5 : 1;
            target.hitCooldown = 0.42;
            target.x += Math.sign(dx || 1) * 14;
            this._spawnSpark((ant.x + target.x) * 0.5, ant.y - 6, ant.species?.palette.core || '#ffe078');
            this.cb.onClash?.();
            if (target.hp <= 0) {
              const idx = this.enemies.indexOf(target);
              if (idx >= 0) this.enemies.splice(idx, 1);
              this.skirmishWins += 1;
              this.cb.onSkirmish?.({ defender: ant.species?.name || '兵蟻', result: 'repelled' });
            }
          }
        }
        continue;
      }

      // 隧道走出
      if (ant.state === 'exitTunnel') {
        if (ant.depositTimer <= 0) {
          this.pheromones.deposit('toHome', ant.x, ant.y, 0.24);
          ant.depositTimer = 0.14;
        }
        const done = this._moveAlongPath(ant, dt, baseSpeed * 0.96);
        if (done) {
          ant.state = 'forage';
          ant.y = this.habitat.getSurfaceY(ant.x) - 2;
          ant.wanderDir = Math.random() < 0.5 ? -1 : 1;
        }
        continue;
      }

      // 帶食物歸巢
      if (ant.state === 'enterTunnel') {
        if (ant.depositTimer <= 0) {
          this.pheromones.deposit('toFood', ant.x, ant.y, 0.4);
          ant.depositTimer = 0.11;
        }
        const done = this._moveAlongPath(ant, dt, baseSpeed * 0.9);
        if (done) {
          this._depositCarryAtChamber(ant);
          ant.state = 'exitTunnel';
          const from = this.habitat.nearestNodeId(ant.x, ant.y);
          ant.path = this.habitat.findPath(from, Math.random() < 0.72 ? 'entrance' : 'sideDoor');
          ant.pathIdx = 0;
        }
        continue;
      }

      // 地表攜食回巢口
      if (ant.carrying) {
        const door = Math.abs(ant.x - this.habitat.nodes.sideDoor.x) < Math.abs(ant.x - ent.x) * 0.85
          ? this.habitat.nodes.sideDoor
          : ent;
        const dx = door.x - ant.x;
        ant.heading = dx >= 0 ? 0 : Math.PI;
        ant.x += Math.sign(dx) * baseSpeed * 0.92 * dt;
        ant.y = this.habitat.getSurfaceY(ant.x) - 2;
        ant.speedNow = baseSpeed * 0.92;
        if (ant.depositTimer <= 0) {
          this.pheromones.deposit('toFood', ant.x, ant.y, 0.45);
          ant.depositTimer = 0.1;
        }
        if (Math.abs(dx) < 16) {
          ant.state = 'enterTunnel';
          const fromId = door === ent ? 'entrance' : 'sideDoor';
          const dest = ant.carrying.isLeaf ? 'fungus' : (ant.carrying.isProtein ? 'queen' : 'granary');
          ant.path = this.habitat.findPath(fromId, dest);
          ant.pathIdx = 0;
        }
        continue;
      }

      // 地表覓食：近距食物強制鎖定 (< 26px 防繞圈) + 雙觸角費洛蒙採樣
      const scent = this.foods.sampleScentAt(ant.x, ant.y);
      if (scent.nearest && scent.dist < 26) {
        const taken = this.foods.takeBite(scent.nearest);
        if (taken) {
          ant.carrying = taken;
          if (ant.species?.id === 'ghost') {
            ant.tintColor = taken.core;
          }
          continue;
        }
      }

      if (scent.nearest && scent.dist < 175) {
        const dx = scent.nearest.x - ant.x;
        ant.wanderDir = dx >= 0 ? 1 : -1;
      } else {
        const sense = this.pheromones.sampleAntennae('toFood', ant.x, ant.y, ant.wanderDir > 0 ? 0 : Math.PI, 0.58, 28);
        if (sense.maxVal > 0.08) {
          if (sense.left > sense.right + 0.06 && ant.wanderDir > 0) ant.wanderDir = -1;
          else if (sense.right > sense.left + 0.06 && ant.wanderDir < 0) ant.wanderDir = 1;
        } else {
          ant.wanderTimer -= dt;
          if (ant.wanderTimer <= 0) {
            ant.wanderTimer = 1.6 + Math.random() * 2.4;
            if (Math.random() < 0.35) ant.wanderDir *= -1;
          }
        }
      }

      // 偶爾順路回巢巡檢
      if (Math.abs(ant.x - ent.x) < 14 && Math.random() < dt * 0.22) {
        ant.state = 'exitTunnel';
        ant.path = this.habitat.findPath('entrance', Math.random() < 0.5 ? 'nursery' : 'queen');
        ant.pathIdx = 0;
        continue;
      }

      ant.x += ant.wanderDir * baseSpeed * dt;
      if (ant.x < 32) { ant.x = 32; ant.wanderDir = 1; }
      if (ant.x > w - 32) { ant.x = w - 32; ant.wanderDir = -1; }
      ant.y = this.habitat.getSurfaceY(ant.x) - 2;
      ant.heading = ant.wanderDir > 0 ? 0 : Math.PI;
      ant.speedNow = baseSpeed;

      if (ant.depositTimer <= 0) {
        this.pheromones.deposit('toHome', ant.x, ant.y, 0.14);
        ant.depositTimer = 0.2;
      }
    }

    // 火花更新
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vy += 180 * dt;
      s.life -= 2.2 * dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }
  }

  addSpecies(speciesId) {
    if (!ANT_SPECIES_MAP[speciesId]) return { ok: false, reason: '未知物種' };
    if (this.ants.length >= 36) return { ok: false, reason: '蟻群已達上限 36 隻' };
    if (!this.speciesPool.includes(speciesId)) this.speciesPool.push(speciesId);
    const caste = speciesId === 'army' || speciesId === 'trapjaw' ? 'soldier' : 'worker';
    this._spawnAnt(caste, speciesId, 'surface');
    return { ok: true };
  }

  removeSpecies(speciesId) {
    const idx = this.ants.findIndex((a) => a.species?.id === speciesId);
    if (idx < 0) return false;
    this.ants.splice(idx, 1);
    return true;
  }

  applyPreset(ids) {
    if (!Array.isArray(ids) || ids.length === 0) return;
    this.speciesPool = ids.filter((id) => Boolean(ANT_SPECIES_MAP[id]));
    this._seedColony();
  }

  getSpeciesCounts() {
    const counts = {};
    for (const a of this.ants) {
      const id = a.species?.id;
      if (!id) continue;
      counts[id] = (counts[id] || 0) + 1;
    }
    return counts;
  }

  pickInspectableAt(x, y, radius = 34) {
    if (this.queen && Math.hypot(this.queen.x - x, this.queen.y - y) < radius * 1.1) {
      return { kind: 'ant', data: this.queen };
    }
    let best = null;
    let bestD = radius;
    for (const a of this.ants) {
      const d = Math.hypot(a.x - x, a.y - y);
      if (d < bestD) { bestD = d; best = { kind: 'ant', data: a }; }
    }
    for (const e of this.enemies) {
      const d = Math.hypot(e.x - x, e.y - y);
      if (d < bestD) { bestD = d; best = { kind: 'enemy', data: e }; }
    }
    for (const r of this.repletes) {
      const d = Math.hypot(r.x - x, r.y + 18 - y);
      if (d < bestD) { bestD = d; best = { kind: 'replete', data: r }; }
    }
    return best;
  }

  getStats() {
    let workers = 0;
    let soldiers = 0;
    for (const a of this.ants) {
      if (a.caste === 'soldier') soldiers++;
      else workers++;
    }
    return {
      queen: this.queen ? 1 : 0,
      workers,
      soldiers,
      repletes: this.repletes.length,
      brood: this.brood.length,
      foodStores: this.foodStores,
      fungusLevel: this.habitat.fungusLevel,
      enemies: this.enemies.length,
      tempC: this.habitat.tempC,
      humidity: this.habitat.humidity,
      skirmishWins: this.skirmishWins,
    };
  }

  draw(ctx, timeSec) {
    // 倒掛蜜罐儲蜜蟻
    for (const r of this.repletes) {
      drawReplete(ctx, r, timeSec);
    }
    // 育嬰室卵幼繭
    for (const b of this.brood) {
      drawBrood(ctx, b, timeSec);
    }
    // 蟻后
    if (this.queen) {
      drawAnt(ctx, this.queen, timeSec);
    }
    // 蟻群
    for (const a of this.ants) {
      drawAnt(ctx, a, timeSec);
    }
    // 外來偵察蟻
    for (const e of this.enemies) {
      drawAnt(ctx, e, timeSec);
    }
    // 對峙火花
    for (const s of this.sparks) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, s.life);
      glowDot(ctx, s.x, s.y, 2.1, '#ffffff', s.color, 9);
      ctx.restore();
    }
  }
}
