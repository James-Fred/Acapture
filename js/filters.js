/* ══════════════════════════════════════════
   filters.js — CSS & Canvas Filter Definitions
   ══════════════════════════════════════════ */

const FILTERS = {
  none: {
    label: 'Raw',
    css: 'none',
    canvas: null,
  },
  vintage: {
    label: 'Vintage',
    css: 'sepia(0.65) contrast(1.1) brightness(0.95) saturate(0.8)',
    canvas: (ctx, w, h) => {
      // Sepia tone shift
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i+1], b = d[i+2];
        d[i]   = Math.min(255, r * 0.393 + g * 0.769 + b * 0.189);
        d[i+1] = Math.min(255, r * 0.349 + g * 0.686 + b * 0.168);
        d[i+2] = Math.min(255, r * 0.272 + g * 0.534 + b * 0.131);
      }
      ctx.putImageData(imageData, 0, 0);
      // Vignette
      applyVignette(ctx, w, h, 0.6);
    },
  },
  noir: {
    label: 'Noir',
    css: 'grayscale(1) contrast(1.35) brightness(0.88)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const avg = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
        const c = Math.min(255, avg * 1.35 * 0.88);
        d[i] = d[i+1] = d[i+2] = c;
      }
      ctx.putImageData(imageData, 0, 0);
      applyVignette(ctx, w, h, 0.8);
    },
  },
  duotone: {
    label: 'Duotone',
    css: 'grayscale(1) sepia(0.5) hue-rotate(280deg) saturate(3)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      const light = [255, 120, 140];  // crimson-pink
      const dark  = [40,  0,   60];   // deep purple
      for (let i = 0; i < d.length; i += 4) {
        const t = (0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2]) / 255;
        d[i]   = dark[0] + (light[0]-dark[0]) * t;
        d[i+1] = dark[1] + (light[1]-dark[1]) * t;
        d[i+2] = dark[2] + (light[2]-dark[2]) * t;
      }
      ctx.putImageData(imageData, 0, 0);
    },
  },
  glitch: {
    label: 'Glitch',
    css: 'contrast(1.2) saturate(1.5)',
    canvas: (ctx, w, h) => {
      // RGB channel split
      const imageData = ctx.getImageData(0, 0, w, h);
      const copy = new Uint8ClampedArray(imageData.data);
      const d = imageData.data;
      const shift = Math.floor(w * 0.02);
      for (let i = 0; i < d.length; i += 4) {
        const pixel = i / 4;
        const x = pixel % w;
        const y = Math.floor(pixel / w);
        // Red channel shift right
        const rPixel = y * w + Math.min(w-1, x + shift);
        d[i]   = copy[rPixel*4];
        // Blue channel shift left
        const bPixel = y * w + Math.max(0, x - shift);
        d[i+2] = copy[bPixel*4+2];
        // Scanlines
        if (y % 4 === 0) {
          d[i+3] = Math.max(0, d[i+3] - 60);
        }
      }
      ctx.putImageData(imageData, 0, 0);
      // Random horizontal glitch bars
      for (let j = 0; j < 5; j++) {
        const barY = Math.random() * h;
        const barH = Math.random() * 8 + 2;
        const barX = (Math.random() - 0.5) * 20;
        const barData = ctx.getImageData(0, barY, w, barH);
        ctx.putImageData(barData, barX, barY);
      }
    },
  },
  y2k: {
    label: 'Y2K',
    css: 'saturate(2.5) contrast(1.15) brightness(1.1) hue-rotate(10deg)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i]   = Math.min(255, d[i]   * 1.2);
        d[i+1] = Math.min(255, d[i+1] * 1.1);
        d[i+2] = Math.min(255, d[i+2] * 1.3);
      }
      ctx.putImageData(imageData, 0, 0);
      // Lens flare
      const grad = ctx.createRadialGradient(w*0.75, h*0.2, 0, w*0.75, h*0.2, w*0.3);
      grad.addColorStop(0, 'rgba(255,255,200,0.35)');
      grad.addColorStop(1, 'rgba(255,255,200,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
  },
  dreamy: {
    label: 'Dreamy',
    css: 'brightness(1.15) saturate(0.8) contrast(0.9) blur(0.5px)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i]   = Math.min(255, d[i]   * 0.85 + 50);
        d[i+1] = Math.min(255, d[i+1] * 0.85 + 40);
        d[i+2] = Math.min(255, d[i+2] * 0.9  + 60);
      }
      ctx.putImageData(imageData, 0, 0);
      // Soft glow overlay
      const grad = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w,h)*0.7);
      grad.addColorStop(0, 'rgba(200,180,255,0.12)');
      grad.addColorStop(1, 'rgba(180,200,255,0.25)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
  },
  cinematic: {
    label: 'Cinematic',
    css: 'contrast(1.25) saturate(0.85) brightness(0.9)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        // Teal shadows / orange highlights
        const lum = 0.299*d[i] + 0.587*d[i+1] + 0.114*d[i+2];
        const t = lum / 255;
        d[i]   = Math.min(255, d[i]   * (0.8 + 0.4*t));
        d[i+1] = Math.min(255, d[i+1] * (0.85 + 0.15*t));
        d[i+2] = Math.min(255, d[i+2] * (1.1  - 0.2*t));
      }
      ctx.putImageData(imageData, 0, 0);
      // Letterbox bars
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      const barH = h * 0.09;
      ctx.fillRect(0, 0, w, barH);
      ctx.fillRect(0, h-barH, w, barH);
    },
  },
  golden: {
    label: 'Golden Hour',
    css: 'sepia(0.3) saturate(1.5) brightness(1.1) hue-rotate(-15deg)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        d[i]   = Math.min(255, d[i]   * 1.15 + 20);
        d[i+1] = Math.min(255, d[i+1] * 1.05 + 5);
        d[i+2] = Math.max(0,   d[i+2] * 0.75);
      }
      ctx.putImageData(imageData, 0, 0);
      // Warm gradient overlay
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, 'rgba(255,200,100,0.12)');
      grad.addColorStop(1, 'rgba(200,80,0,0.08)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
  },
  neon: {
    label: 'Neon',
    css: 'saturate(3) brightness(0.75) contrast(1.4)',
    canvas: (ctx, w, h) => {
      const imageData = ctx.getImageData(0, 0, w, h);
      const d = imageData.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], g = d[i+1], b = d[i+2];
        // Boost neon channels
        d[i]   = Math.min(255, r * 0.4);
        d[i+1] = Math.min(255, g * 1.4);
        d[i+2] = Math.min(255, b * 1.6);
      }
      ctx.putImageData(imageData, 0, 0);
      // Neon glow overlay
      const grad = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, Math.max(w,h));
      grad.addColorStop(0, 'rgba(0,255,200,0.05)');
      grad.addColorStop(0.5, 'rgba(180,0,255,0.08)');
      grad.addColorStop(1, 'rgba(0,0,0,0.4)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    },
  },
};

/* ── Helper: Vignette ── */
function applyVignette(ctx, w, h, strength = 0.5) {
  const grad = ctx.createRadialGradient(w/2, h/2, Math.min(w,h)*0.35, w/2, h/2, Math.max(w,h)*0.75);
  grad.addColorStop(0, 'rgba(0,0,0,0)');
  grad.addColorStop(1, `rgba(0,0,0,${strength})`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);
}

/* ── Apply canvas filter to an image/canvas ── */
function applyCanvasFilter(sourceCanvas, filterKey) {
  const filter = FILTERS[filterKey];
  if (!filter || !filter.canvas) return sourceCanvas;

  const out = document.createElement('canvas');
  out.width  = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d');
  ctx.drawImage(sourceCanvas, 0, 0);
  filter.canvas(ctx, out.width, out.height);
  return out;
}

/* ── Get CSS filter string ── */
function getCSSFilter(filterKey) {
  return FILTERS[filterKey]?.css || 'none';
}

window.FILTERS = FILTERS;
window.applyCanvasFilter = applyCanvasFilter;
window.applyVignette = applyVignette;
window.getCSSFilter = getCSSFilter;
