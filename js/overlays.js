/* ══════════════════════════════════════════
   overlays.js — Strip Designs, Date Stamp & Logo
   ══════════════════════════════════════════ */

/* ── Active overlays state ── */
const overlayState = {
  design: 'minimal-black', // The selected Strip Design
  dateStamp: false,
  showLogo: true,
};

/* ── Init Sidebar Controls ── */
function initStickerGrids() {
  /* Date stamp toggle */
  const chkDate = document.getElementById('chk-date');
  if (chkDate) {
    chkDate.addEventListener('change', e => {
      overlayState.dateStamp = e.target.checked;
      updateLiveOverlays();
    });
  }

  const chkLogo = document.getElementById('chk-logo');
  if (chkLogo) {
    chkLogo.addEventListener('change', e => {
      overlayState.showLogo = e.target.checked;
      updateLiveOverlays();
    });
  }

  /* Strip Design selection */
  document.querySelectorAll('.frame-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.frame-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      overlayState.design = btn.dataset.design;
      
      // Update the builder's state to match if they go to the manual tab
      if (typeof stripState !== 'undefined') {
        stripState.design = overlayState.design;
      }
    });
  });
}

/* ── Draw watermarks onto individual photo canvas ── */
function drawOverlaysOnCanvas(ctx, w, h) {
  // Date stamp
  if (overlayState.dateStamp) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });
    const stamp = `${dateStr} ${timeStr}`;
    const fontSize = Math.max(12, w * 0.025);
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

  // ACapture watermark (individual photos)
  if (overlayState.showLogo) {
    const fontSize = Math.max(12, w * 0.022);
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
  container.innerHTML = ''; // Clear out old

  // We no longer draw borders on the live video, but we can draw the Date Stamp / Logo
  
  if (overlayState.dateStamp) {
    const now = new Date();
    const dateStr = now.toLocaleDateString('en-US', { year:'numeric', month:'short', day:'numeric' });
    const timeStr = now.toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' });
    const el = document.createElement('div');
    el.className = 'live-stamp';
    el.textContent = `${dateStr} ${timeStr}`;
    container.appendChild(el);
  }

  if (overlayState.showLogo) {
    const el = document.createElement('div');
    el.className = 'live-logo';
    el.textContent = 'ACapture';
    container.appendChild(el);
  }
}

window.overlayState = overlayState;
window.initStickerGrids = initStickerGrids;
window.drawOverlaysOnCanvas = drawOverlaysOnCanvas;
window.updateLiveOverlays = updateLiveOverlays;
