/* ══════════════════════════════════════════
   camera.js — Webcam, Capture, Countdown & Multi-Shot
   ══════════════════════════════════════════ */

let _stream       = null;
let _currentFilter = 'none';
let _currentMode   = 'single';
let _countdown     = 0;   // seconds
let _mirrored      = false;
let _facingMode    = 'user';
let _capturing     = false;
let _stripQueue    = [];  // dataURLs collected for strip modes

/* ── Start camera ── */
async function startCamera() {
  try {
    if (_stream) stopCamera();
    const constraints = {
      video: { facingMode: _facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    };
    _stream = await navigator.mediaDevices.getUserMedia(constraints);
    const video = document.getElementById('video');
    video.srcObject = _stream;
    await video.play();

    document.getElementById('no-camera').classList.add('hidden');
    video.classList.remove('hidden');
    applyLiveFilter(_currentFilter);
    showToast('📷 Camera ready!', 'success');
  } catch (err) {
    console.error('Camera error:', err);
    document.getElementById('no-camera').classList.remove('hidden');
    document.getElementById('video').classList.add('hidden');
    showToast('Camera access denied. Please allow camera permissions.', 'error');
  }
}

/* ── Stop camera ── */
function stopCamera() {
  if (_stream) {
    _stream.getTracks().forEach(t => t.stop());
    _stream = null;
  }
}

/* ── Flip camera (front/rear) ── */
async function flipCamera() {
  _facingMode = _facingMode === 'user' ? 'environment' : 'user';
  await startCamera();
}

/* ── Toggle mirror ── */
function toggleMirror() {
  _mirrored = !_mirrored;
  const video = document.getElementById('video');
  video.classList.toggle('mirrored', _mirrored);
  const btn = document.getElementById('btn-mirror');
  btn.classList.toggle('active-btn', _mirrored);
}

/* ── Apply live CSS filter to video ── */
function applyLiveFilter(filterKey) {
  _currentFilter = filterKey;
  const video = document.getElementById('video');
  const cssFilter = getCSSFilter(filterKey);

  if (filterKey === 'glitch') {
    video.style.filter = getCSSFilter('glitch');
    video.classList.add('filter-glitch-active');
  } else {
    video.classList.remove('filter-glitch-active');
    video.style.filter = cssFilter;
  }

  // Update badge
  const badge = document.getElementById('badge-filter');
  badge.textContent = FILTERS[filterKey]?.label || 'Raw';

  // Update filter button active state
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.filter === filterKey);
  });
}

/* ── Trigger capture (handles countdown + mode) ── */
function triggerCapture() {
  if (_capturing) return;
  if (!_stream) { showToast('Enable camera first!', 'error'); return; }

  const cd = _countdown;
  if (cd > 0) {
    startCountdown(cd, doCapture);
  } else {
    doCapture();
  }
}

/* ── Countdown ── */
function startCountdown(seconds, callback) {
  _capturing = true;
  const overlay  = document.getElementById('countdown-overlay');
  const numEl    = document.getElementById('countdown-number');
  overlay.classList.remove('hidden');

  let remaining = seconds;
  numEl.textContent = remaining;
  numEl.style.animation = 'none';
  void numEl.offsetWidth;
  numEl.style.animation = '';

  const tick = () => {
    remaining--;
    if (remaining <= 0) {
      overlay.classList.add('hidden');
      callback();
      return;
    }
    numEl.textContent = remaining;
    numEl.style.animation = 'none';
    void numEl.offsetWidth;
    numEl.style.animation = 'countPop 1s cubic-bezier(0.34,1.56,0.64,1)';
    setTimeout(tick, 1000);
  };
  setTimeout(tick, 1000);
}

/* ── Actually capture ── */
async function doCapture() {
  _capturing = true;

  try {
    const mode = _currentMode;
    const shotCount = mode === 'strip2' ? 2 : mode === 'strip3' ? 3 : mode === 'strip4' ? 4 : 1;
    const isMulti   = shotCount > 1;

    // Helper to capture a single photo
    const captureOne = async (index) => {
      flashEffect();
      try {
        const dataURL = snapPhoto();
        _stripQueue.push(dataURL);
        if (isMulti) {
          showStripProgress(shotCount);
          updateStripProgress(_stripQueue.length, shotCount);
        }
        return dataURL;
      } catch (e) {
        showToast('Error snapping photo: ' + e.message, 'error');
        console.error(e);
        return null;
      }
    };

    if (mode === 'strip2' || mode === 'strip3' || mode === 'strip4') {
      // Manual multi-shot
      await captureOne(_stripQueue.length);
      
      _stripQueue = _stripQueue.filter(u => u !== null);
      
      if (_stripQueue.length >= shotCount) {
        // Finished the strip sequence
        setTimeout(() => hideStripProgress(), 1500);
        showReviewScreen(mode, shotCount, true);
      } else {
        // Wait for next manual trigger
        showToast(`Photo ${_stripQueue.length} of ${shotCount} captured. Press Space for next!`, 'info');
        _capturing = false;
        return; 
      }
    } 
    else {
      // Single
      _stripQueue = [];
      await captureOne(0);
      _stripQueue = _stripQueue.filter(u => u !== null);
      showReviewScreen(mode, 1, false);
    }

  } catch (err) {
    showToast('Capture error: ' + err.message, 'error');
    console.error(err);
  }

  _capturing = false;
}

/* ── Post-Capture Review Flow ── */
async function showReviewScreen(mode, shotCount, isMulti) {
  const reviewScreen = document.getElementById('review-screen');
  const reviewGrid   = document.getElementById('review-grid');
  
  reviewGrid.innerHTML = '';

  let downloadTarget = [];
  
  if (isMulti && (mode === 'strip2' || mode === 'strip3' || mode === 'strip4')) {
    // 1. Setup strip builder state
    const layoutKey = mode === 'strip2' ? '2x1' : mode === 'strip3' ? '3x1' : '4x1';
    document.querySelector(`[data-layout="${layoutKey}"]`)?.click(); // Auto-select layout
    
    // 2. Populate photos
    _stripQueue.forEach((dataURL, i) => {
      if (i < stripState.photos.length) stripState.photos[i] = dataURL;
    });
    rebuildPhotoSlots();
    
    // 3. Generate the strip
    await generateFilmStrip();
    
    // 4. Get the generated image
    const canvas = document.getElementById('strip-canvas');
    const stripDataURL = canvas.toDataURL('image/jpeg', 0.95);
    
    // 5. Display the single strip
    reviewGrid.style.gridTemplateColumns = '1fr';
    const img = document.createElement('img');
    img.src = stripDataURL;
    img.style.maxHeight = '75vh'; // keep it from stretching out of bounds
    reviewGrid.appendChild(img);
    
    downloadTarget = [{ url: stripDataURL, name: `acapture_strip_${Date.now()}.jpg` }];
  } else {
    // Single or Burst mode - show separate photos
    const len = _stripQueue.length;
    if (len === 1) reviewGrid.style.gridTemplateColumns = '1fr';
    else if (len === 2) reviewGrid.style.gridTemplateColumns = '1fr 1fr';
    else if (len === 3) reviewGrid.style.gridTemplateColumns = 'repeat(3, 1fr)';
    else if (len === 4) reviewGrid.style.gridTemplateColumns = '1fr 1fr';
    
    _stripQueue.forEach((dataURL, idx) => {
      const img = document.createElement('img');
      img.src = dataURL;
      reviewGrid.appendChild(img);
      downloadTarget.push({ url: dataURL, name: `acapture_photo_${Date.now()}_${idx}.jpg` });
    });
  }
  
  reviewScreen.classList.remove('hidden');

  // Handle Retake
  const btnRetake = document.getElementById('btn-retake');
  const onRetake = () => {
    reviewScreen.classList.add('hidden');
    _stripQueue = [];
    _capturing = false;
    cleanupListeners();
  };

  // Handle Save (Download to Device)
  const btnSaveDl = document.getElementById('btn-save-download');
  const onSaveDl = () => {
    reviewScreen.classList.add('hidden');

    downloadTarget.forEach(item => {
      downloadPhoto(item.url, item.name);
    });

    if (downloadTarget.length > 0) {
      showCapturePreview(downloadTarget[downloadTarget.length - 1].url);
    }

    showToast(`✅ Downloaded successfully!`, 'success');
    
    _stripQueue = [];
    _capturing = false;
    cleanupListeners();
  };

  const cleanupListeners = () => {
    btnRetake.removeEventListener('click', onRetake);
    btnSaveDl.removeEventListener('click', onSaveDl);
  };

  btnRetake.addEventListener('click', onRetake);
  btnSaveDl.addEventListener('click', onSaveDl);
}

/* ── Snap a single frame from video ── */
function snapPhoto() {
  const video   = document.getElementById('video');
  const canvas  = document.getElementById('canvas-capture');
  const W = video.videoWidth;
  const H = video.videoHeight;
  
  if (!W || !H) {
    throw new Error("Video stream not ready");
  }

  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Mirror if needed
  if (_mirrored) {
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, W, H);
    ctx.restore();
  } else {
    ctx.drawImage(video, 0, 0, W, H);
  }

  // Apply canvas filter
  const filtered = applyCanvasFilter(canvas, _currentFilter);
  const outCtx   = canvas.getContext('2d');
  if (filtered !== canvas) {
    canvas.width  = filtered.width;
    canvas.height = filtered.height;
    outCtx.drawImage(filtered, 0, 0);
  }

  // Draw overlays
  if (typeof drawOverlaysOnCanvas === 'function') {
    drawOverlaysOnCanvas(outCtx, W, H);
  }

  // Using 0.8 quality to significantly reduce LocalStorage usage
  return canvas.toDataURL('image/jpeg', 0.8);
}

/* ── Flash effect ── */
function flashEffect() {
  const flash = document.getElementById('flash-overlay');
  flash.classList.remove('hidden', 'flash-anim');
  void flash.offsetWidth;
  flash.classList.add('flash-anim');
  setTimeout(() => flash.classList.add('hidden'), 600);
}

/* ── Strip progress UI ── */
function showStripProgress(total) {
  const prog  = document.getElementById('strip-progress');
  const dots  = document.getElementById('progress-dots');
  const label = document.getElementById('progress-label');
  dots.innerHTML = '';
  for (let i = 0; i < total; i++) {
    const dot = document.createElement('div');
    dot.className = 'prog-dot' + (i === 0 ? ' current' : '');
    dot.id = `pdot-${i}`;
    dots.appendChild(dot);
  }
  label.textContent = `Photo 1 of ${total}`;
  prog.classList.remove('hidden');
}

function updateStripProgress(done, total) {
  const label = document.getElementById('progress-label');
  for (let i = 0; i < total; i++) {
    const dot = document.getElementById(`pdot-${i}`);
    if (!dot) continue;
    dot.className = 'prog-dot' + (i < done ? ' done' : (i === done ? ' current' : ''));
  }
  label.textContent = done >= total ? `All ${total} photos captured!` : `Photo ${done + 1} of ${total}`;
}

function hideStripProgress() {
  document.getElementById('strip-progress').classList.add('hidden');
}

/* ── Init camera controls ── */
function initCamera() {
  // Enable camera button
  document.getElementById('btn-enable-camera').addEventListener('click', startCamera);

  // Capture button
  document.getElementById('btn-capture').addEventListener('click', triggerCapture);

  // Flip camera
  document.getElementById('btn-flip-camera').addEventListener('click', flipCamera);

  // Mirror
  document.getElementById('btn-mirror').addEventListener('click', toggleMirror);

  // Mode buttons
  document.querySelectorAll('.mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.mode-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      _currentMode = btn.dataset.mode;
      const badge = document.getElementById('badge-mode');
      badge.textContent = btn.querySelector('span') ? btn.querySelector('span').textContent : btn.dataset.mode;

      // Cancel any ongoing sequence if mode changed
      _stripQueue = [];
      hideStripProgress();

      // Sync strip layout when selecting strip modes
      if (_currentMode === 'strip2') {
        document.querySelector('[data-layout="2x1"]')?.click();
      } else if (_currentMode === 'strip3') {
        document.querySelector('[data-layout="3x1"]')?.click();
      } else if (_currentMode === 'strip4') {
        document.querySelector('[data-layout="4x1"]')?.click();
      }
    });
  });

  // Timer buttons
  document.querySelectorAll('.timer-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.timer-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      _countdown = parseInt(btn.dataset.timer);
    });
  });

  // Filter buttons
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => applyLiveFilter(btn.dataset.filter));
  });

  // Keyboard shortcut: Space = capture
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.target.matches('input,textarea,select')) {
      e.preventDefault();
      triggerCapture();
    }
  });

  // Auto-start camera
  startCamera();
}

window.startCamera    = startCamera;
window.stopCamera     = stopCamera;
window.initCamera     = initCamera;
window.triggerCapture = triggerCapture;
window.applyLiveFilter = applyLiveFilter;

// Expose current filter key for keyboard shortcut in app.js
Object.defineProperty(window, '_currentFilter', {
  get: () => _currentFilter,
  set: v => { _currentFilter = v; },
});
