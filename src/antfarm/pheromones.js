// 雙費洛蒙網格與手繪軌跡系統
// 三條 Float32Array 通道：toFood（覓食快揮發）、toHome（歸巢慢揮發）、alarm（警戒極快揮發）

const DECAY_PER_SEC = {
  toFood: 0.96,
  toHome: 0.985,
  alarm: 0.82,
};

const CHANNEL_STYLE = {
  toFood: { color: '#ffe073', glow: '#ff9d2e', threshold: 0.08, maxRadius: 4.8 },
  toHome: { color: '#6ef0ff', glow: '#1494d4', threshold: 0.08, maxRadius: 3.6 },
  alarm: { color: '#ff5959', glow: '#d9162b', threshold: 0.06, maxRadius: 6.2 },
};

export class PheromoneGrid {
  constructor(cellSize = 10) {
    this.cellSize = cellSize;
    this.w = 1280;
    this.h = 760;
    this.cols = Math.ceil(this.w / cellSize);
    this.rows = Math.ceil(this.h / cellSize);
    const len = this.cols * this.rows;
    this.channels = {
      toFood: new Float32Array(len),
      toHome: new Float32Array(len),
      alarm: new Float32Array(len),
    };
  }

  resize(w, h) {
    const newW = Math.max(100, Math.round(w));
    const newH = Math.max(100, Math.round(h));
    const newCols = Math.ceil(newW / this.cellSize);
    const newRows = Math.ceil(newH / this.cellSize);
    if (newCols === this.cols && newRows === this.rows) {
      this.w = newW;
      this.h = newH;
      return;
    }

    const len = newCols * newRows;
    const nextChannels = {
      toFood: new Float32Array(len),
      toHome: new Float32Array(len),
      alarm: new Float32Array(len),
    };

    const copyCols = Math.min(this.cols, newCols);
    const copyRows = Math.min(this.rows, newRows);
    for (const key of ['toFood', 'toHome', 'alarm']) {
      const src = this.channels[key];
      const dst = nextChannels[key];
      for (let r = 0; r < copyRows; r++) {
        const sOff = r * this.cols;
        const dOff = r * newCols;
        for (let c = 0; c < copyCols; c++) {
          dst[dOff + c] = src[sOff + c];
        }
      }
    }

    this.w = newW;
    this.h = newH;
    this.cols = newCols;
    this.rows = newRows;
    this.channels = nextChannels;
  }

  clear() {
    this.channels.toFood.fill(0);
    this.channels.toHome.fill(0);
    this.channels.alarm.fill(0);
  }

  _grid(kind) {
    return this.channels[kind] || this.channels.toFood;
  }

  deposit(kind, x, y, amount = 0.35) {
    const arr = this._grid(kind);
    const c = Math.floor(x / this.cellSize);
    const r = Math.floor(y / this.cellSize);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return;
    const idx = r * this.cols + c;
    const next = arr[idx] + amount;
    arr[idx] = next > 1.25 ? 1.25 : next;
  }

  paintTrail(x, y, radius = 22, kind = 'toFood', strength = 0.85) {
    const arr = this._grid(kind);
    const cs = this.cellSize;
    const minC = Math.max(0, Math.floor((x - radius) / cs));
    const maxC = Math.min(this.cols - 1, Math.floor((x + radius) / cs));
    const minR = Math.max(0, Math.floor((y - radius) / cs));
    const maxR = Math.min(this.rows - 1, Math.floor((y + radius) / cs));
    const r2 = radius * radius;

    for (let r = minR; r <= maxR; r++) {
      const cy = (r + 0.5) * cs;
      const dy = cy - y;
      for (let c = minC; c <= maxC; c++) {
        const cx = (c + 0.5) * cs;
        const dx = cx - x;
        const d2 = dx * dx + dy * dy;
        if (d2 > r2) continue;
        const falloff = 1 - Math.sqrt(d2) / radius;
        const idx = r * this.cols + c;
        const next = arr[idx] + strength * falloff;
        if (next > arr[idx]) arr[idx] = Math.min(1.25, next);
      }
    }
  }

  update(dt) {
    const clampedDt = Math.min(0.1, Math.max(0, dt));
    for (const key of ['toFood', 'toHome', 'alarm']) {
      const arr = this.channels[key];
      const factor = Math.pow(DECAY_PER_SEC[key], clampedDt);
      const minVal = key === 'alarm' ? 0.008 : 0.012;
      for (let i = 0; i < arr.length; i++) {
        const v = arr[i];
        if (v > 0) {
          const nv = v * factor;
          arr[i] = nv < minVal ? 0 : nv;
        }
      }
    }
  }

  sample(kind, x, y) {
    const arr = this._grid(kind);
    const c = Math.floor(x / this.cellSize);
    const r = Math.floor(y / this.cellSize);
    if (c < 0 || c >= this.cols || r < 0 || r >= this.rows) return 0;
    return arr[r * this.cols + c];
  }

  sampleAntennae(kind, x, y, heading, senseAngle = 0.58, senseDist = 22) {
    const lx = x + Math.cos(heading - senseAngle) * senseDist;
    const ly = y + Math.sin(heading - senseAngle) * senseDist;
    const cx = x + Math.cos(heading) * senseDist;
    const cy = y + Math.sin(heading) * senseDist;
    const rx = x + Math.cos(heading + senseAngle) * senseDist;
    const ry = y + Math.sin(heading + senseAngle) * senseDist;

    const left = this.sample(kind, lx, ly);
    const center = this.sample(kind, cx, cy);
    const right = this.sample(kind, rx, ry);
    const maxVal = Math.max(left, center, right);

    let bestDeltaAngle = 0;
    if (maxVal > 0.02) {
      if (center >= left && center >= right) {
        bestDeltaAngle = 0;
      } else if (left > right) {
        bestDeltaAngle = -senseAngle * 0.72;
      } else {
        bestDeltaAngle = senseAngle * 0.72;
      }
    }

    return { left, center, right, bestDeltaAngle, maxVal };
  }

  draw(ctx, timeSec, holoMode = false) {
    const cs = this.cellSize;
    const half = cs * 0.5;
    const pulse = 0.85 + 0.15 * Math.sin(timeSec * 5.2);
    const order = ['toHome', 'toFood', 'alarm'];

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';

    for (const key of order) {
      const arr = this.channels[key];
      const st = CHANNEL_STYLE[key];
      const thr = st.threshold;
      const isAlarm = key === 'alarm';

      // 外層光暈
      ctx.fillStyle = st.glow;
      for (let r = 0; r < this.rows; r++) {
        const y = r * cs + half;
        const rowOff = r * this.cols;
        for (let c = 0; c < this.cols; c++) {
          const v = arr[rowOff + c];
          if (v < thr) continue;
          const intensity = Math.min(1, v);
          const x = c * cs + half;
          const rad = st.maxRadius * (0.45 + 0.55 * intensity) * (isAlarm ? (0.9 + 0.25 * pulse) : 1);
          ctx.globalAlpha = intensity * (holoMode ? 0.36 : 0.26) * (isAlarm ? pulse : 1);
          ctx.beginPath();
          ctx.arc(x, y, rad * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 內層亮核點
      ctx.fillStyle = st.color;
      for (let r = 0; r < this.rows; r++) {
        const y = r * cs + half;
        const rowOff = r * this.cols;
        for (let c = 0; c < this.cols; c++) {
          const v = arr[rowOff + c];
          if (v < thr) continue;
          const intensity = Math.min(1, v);
          const x = c * cs + half;
          const rad = Math.max(1.1, st.maxRadius * 0.42 * intensity);
          ctx.globalAlpha = intensity * (holoMode ? 0.85 : 0.62) * (isAlarm ? pulse : 1);
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }
}
