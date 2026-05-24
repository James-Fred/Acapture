/* ══════════════════════════════════════════
   filmstrip.js — Film Strip Canvas Builder & Print/Export
   ══════════════════════════════════════════ */

/* ── Strip state ── */
const stripState = {
  layout:    '4x1',
  width:     400,
  height:    1200,
  photos:    [],      // array of dataURL strings (or null for empty slots)
  design:    'minimal-black', // minimal-black, pink-pop, blue-stripes, acapture
  showHoles:   true,
  showWatermark: true,
  caption:   'ACapture',
};

let photoSlotCount = 4;

/* ── Layout definitions ── */
const LAYOUTS = {
  '2x1': { cols: 1, rows: 2, defaultW: 400,  defaultH: 900  },
  '3x1': { cols: 1, rows: 3, defaultW: 400,  defaultH: 1200 },
  '4x1': { cols: 1, rows: 4, defaultW: 400,  defaultH: 1500 },
  '2x2': { cols: 2, rows: 2, defaultW: 800,  defaultH: 900  },
  '3x2': { cols: 2, rows: 3, defaultW: 800,  defaultH: 1200 },
  '4x2': { cols: 2, rows: 4, defaultW: 800,  defaultH: 1500 },
  '2x4-dup': { cols: 2, rows: 4, defaultW: 800,  defaultH: 1500, duplicate: true },
};

/* ── Init film strip UI ── */
function initFilmStrip() {
  // Layout buttons
  document.querySelectorAll('.layout-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.layout-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const layout = btn.dataset.layout;
      stripState.layout = layout;
      const def = LAYOUTS[layout];
      // Set default dimensions for this layout
      document.getElementById('fs-width').value  = def.defaultW;
      document.getElementById('fs-height').value = def.defaultH;
      stripState.width  = def.defaultW;
      stripState.height = def.defaultH;
      rebuildPhotoSlots();
    });
  });

  // Size inputs
  document.getElementById('fs-width').addEventListener('input', e => {
    stripState.width = parseInt(e.target.value) || 400;
  });
  document.getElementById('fs-height').addEventListener('input', e => {
    stripState.height = parseInt(e.target.value) || 1200;
  });

  // Preset sizes
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const w = parseInt(btn.dataset.w);
      const h = parseInt(btn.dataset.h);
      document.getElementById('fs-width').value  = w;
      document.getElementById('fs-height').value = h;
      stripState.width  = w;
      stripState.height = h;
    });
  });

  // Style controls
  const chkHoles = document.getElementById('chk-holes');
  if (chkHoles) chkHoles.addEventListener('change', e => { stripState.showHoles = e.target.checked; });
  
  const chkWatermark = document.getElementById('chk-watermark');
  if (chkWatermark) chkWatermark.addEventListener('change', e => { stripState.showWatermark = e.target.checked; });
  
  const stripCaption = document.getElementById('strip-caption');
  if (stripCaption) stripCaption.addEventListener('input', e => { stripState.caption = e.target.value; });

  // Generate button
  document.getElementById('btn-generate-strip').addEventListener('click', generateFilmStrip);

  // Download button
  document.getElementById('btn-download-strip').addEventListener('click', downloadStrip);

  // Print button
  document.getElementById('btn-print-strip').addEventListener('click', printStrip);

  rebuildPhotoSlots();
}

/* ── Rebuild photo slot UI ── */
function rebuildPhotoSlots() {
  const layout = LAYOUTS[stripState.layout];
  const total  = layout.duplicate ? layout.rows : (layout.cols * layout.rows);
  photoSlotCount = total;

  // Extend or trim photos array
  while (stripState.photos.length < total) stripState.photos.push(null);
  stripState.photos = stripState.photos.slice(0, total);

  const container = document.getElementById('photo-slots');
  container.innerHTML = '';
  container.style.gridTemplateColumns = `repeat(${Math.min(3, total)}, 1fr)`;

  for (let i = 0; i < total; i++) {
    const slot = document.createElement('div');
    slot.className = 'photo-slot' + (stripState.photos[i] ? ' has-photo' : '');
    slot.dataset.index = i;

    if (stripState.photos[i]) {
      const img = document.createElement('img');
      img.src = stripState.photos[i];
      img.alt = `Slot ${i+1}`;
      slot.appendChild(img);

      const removeBtn = document.createElement('div');
      removeBtn.className = 'slot-remove';
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', e => {
        e.stopPropagation();
        stripState.photos[i] = null;
        rebuildPhotoSlots();
      });
      slot.appendChild(removeBtn);
    } else {
      const num = document.createElement('span');
      num.className = 'slot-num';
      num.textContent = i + 1;
      slot.appendChild(num);
    }

    slot.addEventListener('click', () => {
      if (!stripState.photos[i]) openGalleryPickerForSlot(i);
    });

    container.appendChild(slot);
  }
}

/* ── Open file picker for a specific slot ── */
function openGalleryPickerForSlot(slotIndex) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      stripState.photos[slotIndex] = ev.target.result;
      rebuildPhotoSlots();
      showToast(`Photo added to slot ${slotIndex + 1}`, 'success');
    };
    reader.readAsDataURL(file);
  };
  input.click();
}

/* ── Add photo to next empty slot ── */
function addPhotoToStripSlot(photo) {
  const idx = stripState.photos.findIndex(p => p === null);
  if (idx === -1) {
    showToast('All strip slots are full!', 'error');
    return;
  }
  stripState.photos[idx] = photo.dataURL;
  rebuildPhotoSlots();
  showToast(`Photo added to strip slot ${idx + 1}`, 'success');
}

/* ══════════════════════════════════════════
   ── GENERATE FILM STRIP ──
   ══════════════════════════════════════════ */
async function generateFilmStrip() {
  const layout    = LAYOUTS[stripState.layout];
  const cols      = layout.cols;
  const rows      = layout.rows;
  const W         = stripState.width;
  const H         = stripState.height;
  const design    = stripState.design;

  const canvas = document.getElementById('strip-canvas');
  canvas.width  = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  /* ── Background Design ── */
  let stripClr = '#111111';
  let borderClr = '#333333';
  let fontClr = 'rgba(255,255,255,0.55)';
  let accentClr = 'rgba(255,255,255,0.15)';
  const borderW = Math.max(3, W * 0.02);

  if (design === 'minimal-black') {
    stripClr = '#0a0a0a';
    borderClr = '#ffffff';
    fontClr = '#ffffff';
    accentClr = '#ffffff';
    ctx.fillStyle = stripClr;
    ctx.fillRect(0, 0, W, H);
    // Draw white border around the whole strip
    ctx.strokeStyle = borderClr;
    ctx.lineWidth = borderW * 1.5;
    ctx.strokeRect(borderW, borderW, W - borderW*2, H - borderW*2);
  } 
  else if (design === 'pink-pop') {
    stripClr = '#ffb3c6';
    borderClr = '#ff8fab';
    fontClr = '#fb6f92';
    accentClr = '#fb6f92';
    ctx.fillStyle = stripClr;
    ctx.fillRect(0, 0, W, H);
    // Draw fun polka dots
    ctx.fillStyle = 'rgba(251, 111, 146, 0.2)';
    for(let i=0; i<50; i++) {
      ctx.beginPath();
      ctx.arc(Math.random()*W, Math.random()*H, Math.random()*W*0.05, 0, Math.PI*2);
      ctx.fill();
    }
  }
  else if (design === 'blue-stripes') {
    stripClr = '#a2d2ff';
    borderClr = '#bde0fe';
    fontClr = '#cdb4db';
    accentClr = '#ffafcc';
    ctx.fillStyle = stripClr;
    ctx.fillRect(0, 0, W, H);
    // Draw vertical stripes
    ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
    const stripeW = W * 0.05;
    for(let x=0; x<W; x+=stripeW*2) {
      ctx.fillRect(x, 0, stripeW, H);
    }
    // Draw some stars
    ctx.fillStyle = '#ffafcc';
    ctx.font = `${W*0.06}px serif`;
    ctx.fillText('⭐', W*0.1, H*0.05);
    ctx.fillText('⭐', W*0.9, H*0.08);
    ctx.fillText('✨', W*0.8, H*0.95);
  }
  else if (design === 'acapture') {
    stripClr = '#0d0d14';
    borderClr = '#8B0000'; // Crimson
    fontClr = '#C41E3A';
    accentClr = '#C41E3A';
    // Dark linear gradient
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, '#0d0d14');
    grad.addColorStop(1, '#1a0505');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    // Crimson border
    ctx.strokeStyle = borderClr;
    ctx.lineWidth = borderW;
    ctx.strokeRect(borderW/2, borderW/2, W-borderW, H-borderW);
  }

  // Dimensions
  const leftHoleZone = 0;
  const rightHoleZone = 0;

  // Footer area for caption/watermark
  const footerH   = Math.max(40, H * 0.08); // larger bottom gap for Life4Cuts style
  const headerH   = Math.max(20, H * 0.03);

  const contentW  = W - leftHoleZone - rightHoleZone - borderW*2;
  const contentH  = H - headerH - footerH - borderW*2;

  const cellW     = contentW / cols;
  const cellPad   = Math.max(6, W * 0.035); // thicker frames around photos
  const cellH     = contentH / rows;

  // (Perforation holes removed for clean look)

  /* ── Draw each photo cell ── */
  const photoPromises = stripState.photos.map((dataURL, i) => {
    if (!dataURL) return Promise.resolve(null);
    return new Promise(resolve => {
      const img = new Image();
      img.onload  = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = dataURL;
    });
  });

  const images = await Promise.all(photoPromises);

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const idx  = row * cols + col;
      const photoIdx = layout.duplicate ? row : idx;
      const img  = images[photoIdx];
      const cellX = borderW + leftHoleZone + col * cellW + cellPad;
      const cellY = borderW + headerH + row * cellH + cellPad;
      const drawW = cellW - cellPad * 2;
      const drawH = cellH - cellPad * 2;

      // Cell border / background
      ctx.fillStyle = design === 'minimal-black' ? '#ffffff' : (design === 'acapture' ? '#1a0505' : 'rgba(255,255,255,0.8)');
      ctx.beginPath();
      ctx.roundRect(cellX, cellY, drawW, drawH, Math.max(2, drawW * 0.02));
      ctx.fill();
      
      if (design === 'acapture') {
        ctx.strokeStyle = '#8B0000';
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      if (img) {
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cellX, cellY, drawW, drawH, Math.max(2, drawW * 0.02));
        ctx.clip();

        // Cover fit
        const scale = Math.max(drawW / img.width, drawH / img.height);
        const sw = img.width  * scale;
        const sh = img.height * scale;
        const sx = cellX + (drawW - sw) / 2;
        const sy = cellY + (drawH - sh) / 2;
        ctx.drawImage(img, sx, sy, sw, sh);
        ctx.restore();
      } else {
        // Empty slot placeholder
        ctx.save();
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.roundRect(cellX, cellY, drawW, drawH, Math.max(2, drawW*0.02));
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(255,255,255,0.1)';
        ctx.font = `${drawH * 0.25}px serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('📷', cellX + drawW/2, cellY + drawH/2);
        ctx.restore();
      }

      // (Cell badges removed for clean look)
    }
  }

  /* ── Footer: Logo + Date ── */
  const footerY = H - borderW - footerH;
  
  // Draw Logo (ACapture)
  ctx.save();
  const logoSize = Math.max(14, footerH * 0.4);
  ctx.font = `bold ${logoSize}px 'Outfit', sans-serif`;
  ctx.textAlign = 'center'; 
  ctx.textBaseline = 'bottom';
  ctx.fillStyle = fontClr;
  ctx.fillText('ACapture', W/2, footerY + footerH * 0.55);
  ctx.restore();

  // Draw Date
  const now = new Date();
  const dateStr = now.toLocaleDateString('en-US', { year:'numeric', month:'2-digit', day:'2-digit' }).replace(/\//g, '.');
  ctx.save();
  const dateSize = Math.max(8, footerH * 0.2);
  ctx.font = `bold ${dateSize}px 'Inter', sans-serif`;
  ctx.textAlign = 'center'; 
  ctx.textBaseline = 'top';
  ctx.fillStyle = fontClr;
  ctx.globalAlpha = 0.7;
  ctx.fillText(dateStr, W/2, footerY + footerH * 0.65);
  ctx.restore();

  /* ── Decorative header line ── */
  if (design !== 'minimal-black' && design !== 'pink-pop' && design !== 'blue-stripes') {
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0,   'transparent');
    grad.addColorStop(0.2, accentClr);
    grad.addColorStop(0.8, accentClr);
    grad.addColorStop(1,   'transparent');
    ctx.strokeStyle = grad;
    ctx.lineWidth   = Math.max(1, headerH * 0.3);
    ctx.beginPath();
    ctx.moveTo(borderW, borderW + headerH / 2);
    ctx.lineTo(W - borderW, borderW + headerH / 2);
    ctx.stroke();
    ctx.restore();
  }

  /* ── Show canvas, hide placeholder ── */
  canvas.classList.remove('hidden');
  document.getElementById('strip-placeholder').style.display = 'none';
  document.getElementById('btn-download-strip').classList.remove('hidden');
  document.getElementById('btn-print-strip').classList.remove('hidden');

  showToast('🎞️ Film strip generated!', 'success');
}

/* ── Download the strip as JPG ── */
function downloadStrip() {
  const canvas = document.getElementById('strip-canvas');
  canvas.toBlob(blob => {
    if (!blob) { showToast('Nothing to download yet', 'error'); return; }
    const url = URL.createObjectURL(blob);
    const a   = document.createElement('a');
    a.href     = url;
    a.download = `acapture_strip_${Date.now()}.jpg`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('📥 Strip downloaded!', 'success');
  }, 'image/jpeg', 0.95);
}

/* ── Print the strip ── */
function printStrip() {
  const canvas = document.getElementById('strip-canvas');
  const dataURL = canvas.toDataURL('image/jpeg', 0.95);
  const W = stripState.width;
  const H = stripState.height;

  // Calculate print dimensions (96dpi base → mm: px * 25.4 / 96)
  const wMM = Math.round(W * 25.4 / 96);
  const hMM = Math.round(H * 25.4 / 96);

  const win = window.open('', '_blank', 'width=800,height=600');
  win.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>ACapture — Print Film Strip</title>
      <style>
        @page { size: ${wMM}mm ${hMM}mm; margin: 0; }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { width: ${wMM}mm; height: ${hMM}mm; overflow: hidden; }
        img { width: 100%; height: 100%; object-fit: contain; display: block; }
      </style>
    </head>
    <body>
      <img src="${dataURL}" onload="window.print(); window.close();" />
    </body>
    </html>
  `);
  win.document.close();
}

window.initFilmStrip = initFilmStrip;
window.generateFilmStrip = generateFilmStrip;
window.downloadStrip = downloadStrip;
window.printStrip = printStrip;
window.addPhotoToStripSlot = addPhotoToStripSlot;
window.rebuildPhotoSlots = rebuildPhotoSlots;
