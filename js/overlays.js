/* ══════════════════════════════════════════
   overlays.js — Stickers, Text & Frame Overlays
   ══════════════════════════════════════════ */

const EMOJI_STICKERS = [
  '😊','😂','🥰','😎','🤩','😜','🥳','😇',
  '❤️','💕','💖','💫','⭐','🌟','✨','🔥',
  '🎉','🎊','🎈','🎀','🌈','🦋','🌸','🌺',
  '👑','💎','🍭','🧁','🎵','🎶','📸','🖤',
];

const DECO_STICKERS = [
  '🌙','☀️','🌈','⚡','💥','🌊','❄️','🍃',
  '🎭','🎪','🎠','🎡','🎢','🏆','🎯','🎲',
  '🦄','🐝','🦋','🌻','🌹','🍀','🎋','🎍',
  '💠','🔮','🧿','🪬','🫧','🌀','💫','🔯',
];

/* ── Active overlays state ── */
const overlayState = {
  stickers: [],       // { id, emoji, x, y, size, rotation }
  texts: [],          // { id, text, x, y, font, size, color }
  frame: 'none',
  dateStamp: false,
  showLogo: true,
};

let overlayIdCounter = 0;

/* ── Populate sticker grids ── */
function initStickerGrids() {
  const emojiGrid = document.getElementById('sticker-grid-emoji');
  const decoGrid  = document.getElementById('sticker-grid-deco');

  EMOJI_STICKERS.forEach(emoji => {
    const btn = document.createElement('button');
    btn.className = 'sticker-item';
    btn.textContent = emoji;
    btn.title = `Add ${emoji}`;
    btn.addEventListener('click', () => addSticker(emoji));
    emojiGrid.appendChild(btn);
  });

  DECO_STICKERS.forEach(emoji => {
    const btn = document.createElement('button');
    btn.className = 'sticker-item';
    btn.textContent = emoji;
    btn.title = `Add ${emoji}`;
    btn.addEventListener('click', () => addSticker(emoji));
    decoGrid.appendChild(btn);
  });

  /* Sticker category tabs */
  document.querySelectorAll('.sticker-cat').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.sticker-cat').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const cat = btn.dataset.cat;
      document.getElementById('sticker-grid-emoji').classList.toggle('hidden', cat !== 'emoji');
      document.getElementById('sticker-grid-text').classList.toggle('hidden', cat !== 'text');
      document.getElementById('sticker-grid-deco').classList.toggle('hidden',  cat !== 'deco');
    });
  });

  /* Text overlay add button */
  document.getElementById('btn-add-text').addEventListener('click', addTextOverlay);

  /* Date stamp toggle */
  document.getElementById('chk-date').addEventListener('change', e => {
    overlayState.dateStamp = e.target.checked;
    updateLiveOverlays();
  });
  document.getElementById('chk-logo').addEventListener('change', e => {
    overlayState.showLogo = e.target.checked;
    updateLiveOverlays();
  });

  /* Frame selection */
  document.querySelectorAll('.frame-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.frame-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      overlayState.frame = btn.dataset.frame;
      updateLiveOverlays();
    });
  });
}

/* ── Add a sticker ── */
function addSticker(emoji) {
  const id = ++overlayIdCounter;
  overlayState.stickers.push({
    id,
    emoji,
    x: 0.5 + (Math.random()-0.5)*0.3,
    y: 0.5 + (Math.random()-0.5)*0.3,
    size: 0.08,
    rotation: (Math.random()-0.5)*30,
  });
  showToast(`${emoji} sticker added!`, 'info');
  updateLiveOverlays();
}

/* ── Add text overlay ── */
function addTextOverlay() {
  const input = document.getElementById('overlay-text-input');
  const text = input.value.trim();
  if (!text) { showToast('Please enter some text first', 'error'); return; }

  const id = ++overlayIdCounter;
  overlayState.texts.push({
    id,
    text,
    x: 0.5,
    y: 0.85,
    font: document.getElementById('overlay-font').value,
    size: parseInt(document.getElementById('overlay-font-size').value),
    color: document.getElementById('overlay-text-color').value,
  });
  input.value = '';
  showToast(`Text "${text}" added!`, 'info');
  updateLiveOverlays();
}

/* ── Clear all overlays ── */
function clearOverlays() {
  overlayState.stickers = [];
  overlayState.texts = [];
  updateLiveOverlays();
}

/* ── Draw all overlays onto a canvas context ── */
function drawOverlaysOnCanvas(ctx, w, h, logoImg) {
  // Draw stickers
  overlayState.stickers.forEach(s => {
    const x = s.x * w;
    const y = s.y * h;
    const size = s.size * Math.min(w, h);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(s.rotation * Math.PI / 180);
    ctx.font = `${size}px serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.emoji, 0, 0);
    ctx.restore();
  });

  // Draw text overlays
  overlayState.texts.forEach(t => {
    const x = t.x * w;
    const y = t.y * h;
    ctx.save();
    ctx.font = `bold ${t.size}px '${t.font}', sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Shadow
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 6;
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, x, y);
    ctx.restore();
  });

  // Date stamp
  if (overlayState.dateStamp) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });
    const stamp = `${dateStr} ${timeStr}`;
    const fontSize = Math.max(10, w * 0.022);
    ctx.save();
    ctx.font = `bold ${fontSize}px 'Inter', sans-serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.shadowColor = 'rgba(0,0,0,0.8)';
    ctx.shadowBlur = 4;
    ctx.fillText(stamp, w - fontSize*0.5, h - fontSize*0.5);
    ctx.restore();
  }

  // ACapture watermark
  if (overlayState.showLogo) {
    const fontSize = Math.max(9, w * 0.018);
    ctx.save();
    ctx.font = `bold ${fontSize}px 'Outfit', sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.shadowColor = 'rgba(0,0,0,0.7)';
    ctx.shadowBlur = 3;
    ctx.fillText('ACapture', fontSize*0.5, h - fontSize*0.4);
    ctx.restore();
  }
}

/* ── Live Preview Overlay Update ── */
function updateLiveOverlays() {
  const container = document.getElementById('live-overlays');
  if (!container) return;
  container.innerHTML = '';

  // 1. Frame
  if (overlayState.frame !== 'none') {
    const frameEl = document.createElement('div');
    frameEl.className = `live-frame frame-style-${overlayState.frame}`;
    
    // Custom styles for hearts/stars that match canvas
    if (overlayState.frame === 'hearts') {
      frameEl.style.border = '2vmin solid transparent';
      frameEl.style.borderImage = 'repeating-linear-gradient(45deg, #ff9a9e, #fad0c4 10px) 1';
    } else if (overlayState.frame === 'stars') {
      frameEl.style.border = '2vmin solid transparent';
      frameEl.style.borderImage = 'repeating-linear-gradient(45deg, #1a1a2e, #16213e 10px) 1';
    }
    
    container.appendChild(frameEl);
  }

  // 2. Stickers
  overlayState.stickers.forEach(s => {
    const el = document.createElement('div');
    el.className = 'live-overlay-item';
    el.textContent = s.emoji;
    el.style.left = `${s.x * 100}%`;
    el.style.top = `${s.y * 100}%`;
    el.style.transform = `translate(-50%, -50%) rotate(${s.rotation}deg)`;
    el.style.fontSize = `${s.size * 100}vmin`;
    container.appendChild(el);
  });

  // 3. Texts
  overlayState.texts.forEach(t => {
    const el = document.createElement('div');
    el.className = 'live-overlay-item';
    el.textContent = t.text;
    el.style.left = `${t.x * 100}%`;
    el.style.top = `${t.y * 100}%`;
    el.style.transform = `translate(-50%, -50%)`;
    el.style.fontFamily = t.font;
    el.style.fontSize = `${Math.max(12, t.size * 0.7)}px`;
    el.style.color = t.color;
    el.style.textShadow = '0 0 6px rgba(0,0,0,0.7)';
    el.style.fontWeight = 'bold';
    container.appendChild(el);
  });

  // 4. Date Stamp
  if (overlayState.dateStamp) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });
    const el = document.createElement('div');
    el.className = 'live-stamp';
    el.textContent = `${dateStr} ${timeStr}`;
    container.appendChild(el);
  }

  // 5. Logo
  if (overlayState.showLogo) {
    const el = document.createElement('div');
    el.className = 'live-logo';
    el.textContent = 'ACapture';
    container.appendChild(el);
  }
}

/* ── Draw frame onto canvas ── */
function drawFrameOnCanvas(ctx, w, h, frameKey) {
  switch(frameKey) {
    case 'polaroid': {
      const pad = w * 0.05;
      const padBottom = h * 0.15;
      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.fillStyle = '#fff';
      ctx.fillRect(pad, pad, w-2*pad, h-pad-padBottom);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = '#fff';
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      ctx.save();
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      // Polaroid white border
      ctx.save();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = w * 0.05;
      ctx.strokeRect(0, 0, w, h);
      ctx.lineWidth = w * 0.12;
      ctx.strokeRect(0, h - w*0.06, w, 0);
      ctx.restore();
      break;
    }
    case 'classic': {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = Math.max(3, w * 0.015);
      const m = Math.max(3, w * 0.015) / 2;
      ctx.strokeRect(m, m, w-m*2, h-m*2);
      ctx.restore();
      break;
    }
    case 'neon': {
      ctx.save();
      const lw = Math.max(4, w * 0.02);
      ctx.shadowBlur = 20;
      ctx.shadowColor = '#00ffcc';
      ctx.strokeStyle = '#00ffcc';
      ctx.lineWidth = lw;
      ctx.strokeRect(lw/2, lw/2, w-lw, h-lw);
      // Inner line
      ctx.shadowColor = '#ff00aa';
      ctx.strokeStyle = '#ff00aa';
      ctx.lineWidth = lw * 0.5;
      ctx.strokeRect(lw*1.5, lw*1.5, w-lw*3, h-lw*3);
      ctx.restore();
      break;
    }
    case 'hearts': {
      // Draw hearts around border
      drawBorderStickers(ctx, w, h, ['❤️','💕','💖','❤️','💖','💕']);
      break;
    }
    case 'stars': {
      drawBorderStickers(ctx, w, h, ['⭐','✨','🌟','⭐','✨','🌟']);
      break;
    }
    default: break;
  }
}

function drawBorderStickers(ctx, w, h, stickers) {
  const size = Math.max(20, w * 0.07);
  const positions = [
    {x: size*0.5, y: size*0.5},
    {x: w/2, y: size*0.5},
    {x: w - size*0.5, y: size*0.5},
    {x: size*0.5, y: h - size*0.5},
    {x: w/2, y: h - size*0.5},
    {x: w - size*0.5, y: h - size*0.5},
  ];
  ctx.font = `${size}px serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  positions.forEach((p, i) => {
    ctx.fillText(stickers[i % stickers.length], p.x, p.y);
  });
}

window.overlayState = overlayState;
window.initStickerGrids = initStickerGrids;
window.clearOverlays = clearOverlays;
window.drawOverlaysOnCanvas = drawOverlaysOnCanvas;
window.drawFrameOnCanvas = drawFrameOnCanvas;
window.updateLiveOverlays = updateLiveOverlays;
