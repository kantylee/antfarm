// 雙層發光線稿繪圖工具（專為 AntFarm 發光蟻巢打造）
// 外層柔和流光光暈 + 內層高亮度核心線，針對純黑底與全息鏡像模式最佳化

export const GLOW_PALETTE = {
  amber: { core: '#ffda75', glow: '#d97b00' },
  honey: { core: '#ffe694', glow: '#e08e12' },
  emerald: { core: '#72ffad', glow: '#14a657' },
  cyan: { core: '#7cf4ff', glow: '#0f96d6' },
  indigo: { core: '#a8b8ff', glow: '#3f5be0' },
  violet: { core: '#d99eff', glow: '#8b2ee6' },
  crimson: { core: '#ff7a70', glow: '#d11f2e' },
  silver: { core: '#eef8ff', glow: '#7eb6e6' },
  sand: { core: '#e8b976', glow: '#8c531c' },
  soil: { core: '#8d5b34', glow: '#40220f' },
};

export function glowStroke(ctx, core, glow, lineWidth = 1.8, blur = 10, drawPath) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const baseAlpha = ctx.globalAlpha;

  // 外層柔和光暈
  ctx.globalAlpha = baseAlpha * 0.6;
  ctx.strokeStyle = glow || core;
  ctx.lineWidth = lineWidth * 2.4;
  ctx.shadowColor = glow || core;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  drawPath(ctx);
  ctx.stroke();

  // 內層高亮度核心線
  ctx.globalAlpha = baseAlpha;
  ctx.strokeStyle = core;
  ctx.lineWidth = lineWidth;
  ctx.shadowColor = core;
  ctx.shadowBlur = blur * 0.42;
  ctx.beginPath();
  drawPath(ctx);
  ctx.stroke();

  ctx.restore();
}

export function glowLine(ctx, x1, y1, x2, y2, core, glow, lineWidth = 1.6, blur = 8) {
  glowStroke(ctx, core, glow, lineWidth, blur, (c) => {
    c.moveTo(x1, y1);
    c.lineTo(x2, y2);
  });
}

export function glowCircle(ctx, x, y, r, core, glow, lineWidth = 1.6, blur = 8) {
  glowStroke(ctx, core, glow, lineWidth, blur, (c) => {
    c.arc(x, y, Math.max(0.5, r), 0, Math.PI * 2);
  });
}

export function glowDot(ctx, x, y, r = 2.2, core = '#ffffff', glow = '#ffd86b', blur = 8) {
  ctx.save();
  const baseAlpha = ctx.globalAlpha;

  ctx.globalAlpha = baseAlpha * 0.55;
  ctx.fillStyle = glow || core;
  ctx.shadowColor = glow || core;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.5, r * 1.65), 0, Math.PI * 2);
  ctx.fill();

  ctx.globalAlpha = baseAlpha;
  ctx.fillStyle = core;
  ctx.shadowColor = core;
  ctx.shadowBlur = blur * 0.42;
  ctx.beginPath();
  ctx.arc(x, y, Math.max(0.4, r), 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}
