/* ══════════════════════════════════════════
   app.js — ACapture Main Bootstrap
   ══════════════════════════════════════════ */

/* ══ Canvas roundRect polyfill (Safari / older Chrome) ══ */
(function patchRoundRect() {
  if (typeof CanvasRenderingContext2D !== 'undefined' &&
      !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h, r) {
      if (Array.isArray(r)) r = r[0];
      r = Math.min(r || 0, Math.abs(w) / 2, Math.abs(h) / 2);
      this.beginPath();
      this.moveTo(x + r, y);
      this.arcTo(x + w, y,     x + w, y + h, r);
      this.arcTo(x + w, y + h, x,     y + h, r);
      this.arcTo(x,     y + h, x,     y,     r);
      this.arcTo(x,     y,     x + w, y,     r);
      this.closePath();
      return this;
    };
  }
})();

/* ══ Toast notification system ══ */
function showToast(message, type = 'info', duration = 3000) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fadeout');
    setTimeout(() => toast.remove(), 350);
  }, duration);
}
window.showToast = showToast;

/* ══ Photo snapped — corner preview flash ══ */
function showCapturePreview(dataURL) {
  const existing = document.getElementById('capture-preview-thumb');
  if (existing) existing.remove();

  const thumb = document.createElement('div');
  thumb.id = 'capture-preview-thumb';
  thumb.style.cssText = `
    position: fixed; bottom: 80px; right: 24px; z-index: 800;
    width: 90px; height: 68px; border-radius: 10px; overflow: hidden;
    border: 2px solid #C41E3A; box-shadow: 0 4px 20px rgba(0,0,0,0.7), 0 0 16px rgba(196,30,58,0.4);
    animation: thumbIn 0.35s cubic-bezier(0.34,1.56,0.64,1);
    cursor: pointer;
  `;

  const style = document.createElement('style');
  style.textContent = `
    @keyframes thumbIn {
      from { opacity:0; transform: scale(0.5) translateY(20px); }
      to   { opacity:1; transform: scale(1) translateY(0); }
    }
    @keyframes thumbOut {
      to { opacity:0; transform: scale(0.8) translateY(10px); }
    }
  `;
  document.head.appendChild(style);

  const img = document.createElement('img');
  img.src = dataURL;
  img.style.cssText = 'width:100%;height:100%;object-fit:cover;display:block;';
  thumb.appendChild(img);

  document.body.appendChild(thumb);
  setTimeout(() => {
    thumb.style.animation = 'thumbOut 0.3s ease forwards';
    setTimeout(() => thumb.remove(), 300);
  }, 2800);
}
window.showCapturePreview = showCapturePreview;

/* ══ Download utility ══ */
function downloadPhoto(dataURL, filename) {
  const a = document.createElement('a');
  a.href = dataURL;
  a.download = filename;
  a.click();
}
window.downloadPhoto = downloadPhoto;

/* ══ View switcher ══ */
function switchView(viewName) {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.classList.toggle('active', tab.dataset.view === viewName);
  });
  document.querySelectorAll('.view').forEach(view => {
    const isTarget = view.id === `view-${viewName}`;
    view.classList.toggle('active', isTarget);
    view.style.display = isTarget ? 'flex' : 'none';
  });
}
window.switchView = switchView;

/* ══ Nav tab click handlers ══ */
function initNavigation() {
  document.querySelectorAll('.nav-tab').forEach(tab => {
    tab.addEventListener('click', () => switchView(tab.dataset.view));
  });
}

/* ══ Theme toggle ══ */
function initTheme() {
  const btn   = document.getElementById('btn-theme');
  const saved = localStorage.getItem('acapture_theme') || 'dark';
  if (saved === 'light') document.documentElement.setAttribute('data-theme', 'light');

  btn.addEventListener('click', () => {
    const isDark = !document.documentElement.getAttribute('data-theme');
    const next   = isDark ? 'light' : 'dark';
    if (next === 'dark') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', 'light');
    }
    localStorage.setItem('acapture_theme', next);
    showToast(next === 'light' ? '☀️ Light mode on' : '🌙 Dark mode on', 'info', 1500);
  });
}

/* ══ Splash screen ══ */
function initSplash() {
  // Floating particles
  const container = document.getElementById('splash-particles');
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('div');
    p.className = 'splash-particle';
    const size = Math.random() * 10 + 4;
    p.style.cssText = `
      width:${size}px; height:${size}px;
      left:${Math.random() * 100}%;
      bottom:${Math.random() * 30}%;
      animation-delay:${Math.random() * 3}s;
      animation-duration:${2 + Math.random() * 3}s;
    `;
    container.appendChild(p);
  }

  // Dismiss splash after load bar completes
  setTimeout(() => {
    const splash = document.getElementById('splash-screen');
    const app    = document.getElementById('app');
    splash.classList.add('fade-out');
    app.classList.remove('hidden');
    switchView('booth');
    setTimeout(() => splash.remove(), 700);
  }, 2200);
}

/* ══ Keyboard shortcuts ══ */
function initKeyboardShortcuts() {
  document.addEventListener('keydown', e => {
    if (e.target.matches('input,textarea,select')) return;

    // [F] — cycle filter
    if (e.code === 'KeyF') {
      const filterKeys = Object.keys(FILTERS);
      const cur = window._currentFilter || 'none';
      const next = filterKeys[(filterKeys.indexOf(cur) + 1) % filterKeys.length];
      applyLiveFilter(next);
    }

    // [B] — go to booth
    if (e.code === 'KeyB') switchView('booth');

    // [S] — go to film strip
    if (e.code === 'KeyS') switchView('filmstrip');

    // [Esc] — close lightbox / picker modal
    if (e.code === 'Escape') {
      const modal = document.getElementById('picker-modal');
      if (modal) modal.remove();
    }
  });
}

/* ══ Pulsing camera glow ══ */
function initAmbientGlow() {
  const wrapper = document.getElementById('camera-wrapper');
  if (!wrapper) return;
  let phase = 0;
  setInterval(() => {
    phase = (phase + 1) % 2;
    wrapper.style.boxShadow = phase
      ? '0 0 60px rgba(139,0,0,0.3), 0 0 120px rgba(139,0,0,0.08), 0 4px 24px rgba(0,0,0,0.8)'
      : '0 0 30px rgba(139,0,0,0.15), 0 0 60px rgba(139,0,0,0.05), 0 4px 24px rgba(0,0,0,0.8)';
  }, 2000);
}

/* ══ Responsive sidebar height ══ */
function initSidebarScroll() {
  const resize = () => {
    const h = window.innerHeight - 60 - 40;
    document.querySelectorAll('.booth-sidebar').forEach(sb => {
      sb.style.maxHeight = `${h}px`;
    });
  };
  resize();
  window.addEventListener('resize', resize);
}

/* ══ Floating help tooltip ══ */
function initHelpTooltip() {
  const help = document.createElement('div');
  help.id = 'help-fab';
  help.style.cssText = `
    position:fixed; bottom:24px; left:24px; z-index:700;
    width:40px; height:40px; border-radius:50%;
    background:rgba(139,0,0,0.85); border:1px solid rgba(196,30,58,0.5);
    display:flex; align-items:center; justify-content:center;
    color:#fff; font-size:1.1rem; cursor:pointer;
    box-shadow:0 4px 16px rgba(139,0,0,0.4);
    transition:all 0.2s;
    backdrop-filter:blur(8px);
  `;
  help.textContent = '?';
  help.title = 'Keyboard shortcuts';

  const tip = document.createElement('div');
  tip.style.cssText = `
    position:fixed; bottom:72px; left:24px; z-index:700;
    background:rgba(13,13,20,0.95); border:1px solid rgba(255,255,255,0.08);
    border-radius:12px; padding:14px 18px; font-size:0.75rem;
    color:#9A97A8; line-height:2; display:none; min-width:220px;
    box-shadow:0 8px 32px rgba(0,0,0,0.6); backdrop-filter:blur(12px);
  `;
  tip.innerHTML = `
    <div style="color:#F0EEF5;font-weight:700;margin-bottom:6px;font-family:Outfit,sans-serif;">⌨️ Shortcuts</div>
    <div><kbd style="background:rgba(255,255,255,0.08);padding:1px 6px;border-radius:4px;color:#C41E3A;">Space</kbd> — Capture photo</div>
    <div><kbd style="background:rgba(255,255,255,0.08);padding:1px 6px;border-radius:4px;color:#C41E3A;">F</kbd> — Cycle filter</div>
    <div><kbd style="background:rgba(255,255,255,0.08);padding:1px 6px;border-radius:4px;color:#C41E3A;">B</kbd> — Booth view</div>
    <div><kbd style="background:rgba(255,255,255,0.08);padding:1px 6px;border-radius:4px;color:#C41E3A;">S</kbd> — Strip builder</div>
    <div><kbd style="background:rgba(255,255,255,0.08);padding:1px 6px;border-radius:4px;color:#C41E3A;">Esc</kbd> — Close dialogs</div>
  `;

  let tipVisible = false;
  help.addEventListener('click', () => {
    tipVisible = !tipVisible;
    tip.style.display = tipVisible ? 'block' : 'none';
    help.style.background = tipVisible
      ? 'rgba(196,30,58,0.95)'
      : 'rgba(139,0,0,0.85)';
  });
  document.addEventListener('click', e => {
    if (!help.contains(e.target) && !tip.contains(e.target)) {
      tipVisible = false;
      tip.style.display = 'none';
      help.style.background = 'rgba(139,0,0,0.85)';
    }
  });

  document.body.appendChild(tip);
  document.body.appendChild(help);
}

/* ══ Main boot ══ */
document.addEventListener('DOMContentLoaded', () => {
  // 1. Canvas polyfill already applied above

  // 2. Splash
  initSplash();

  // 3. Navigation
  initNavigation();

  // 4. Theme
  initTheme();

  // 5. Stickers / overlays panel
  initStickerGrids();

  // 6. Film strip builder
  initFilmStrip();

  // 7. Camera (requests permission — do last)
  initCamera();

  // 8. Polish
  initKeyboardShortcuts();
  initAmbientGlow();
  initSidebarScroll();
  initHelpTooltip();

  console.log('%c📸 ACapture loaded!', 'color:#C41E3A;font-weight:900;font-size:1.4rem;font-family:Outfit,sans-serif;');
  console.log('%c[Space] Capture · [F] Filter · [B] Booth · [S] Strip · [Esc] Close', 'color:#666;font-size:0.85rem;');
});
