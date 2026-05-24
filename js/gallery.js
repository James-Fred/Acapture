/* ══════════════════════════════════════════
   gallery.js — LocalStorage Photo Gallery
   ══════════════════════════════════════════ */

const GALLERY_KEY  = 'acapture_gallery';
const MAX_PHOTOS   = 50;

/* ── Load photos from storage ── */
function galleryLoad() {
  try {
    return JSON.parse(localStorage.getItem(GALLERY_KEY)) || [];
  } catch { return []; }
}

/* ── Save photos to storage ── */
function gallerySave(photos) {
  let saved = false;
  let maxAttempts = 15;
  while (!saved && photos.length > 0 && maxAttempts > 0) {
    try {
      localStorage.setItem(GALLERY_KEY, JSON.stringify(photos));
      saved = true;
    } catch (e) {
      // Storage full, remove the OLDEST photo (which is at the end of the array)
      photos.pop();
      maxAttempts--;
      if (photos.length === 0 || maxAttempts === 0) {
        showToast('Storage full — cannot save more photos.', 'error');
      } else {
        showToast('Storage limits reached — oldest photo removed to make space.', 'error', 4000);
      }
    }
  }
}

/* ── Add a photo (dataURL) ── */
function galleryAdd(dataURL, meta = {}) {
  const photos = galleryLoad();
  const entry = {
    id: Date.now() + Math.random().toString(36).slice(2),
    dataURL,
    ts: Date.now(),
    filter: meta.filter || 'none',
    frame:  meta.frame  || 'none',
  };
  photos.unshift(entry);
  if (photos.length > MAX_PHOTOS) photos.length = MAX_PHOTOS;
  gallerySave(photos);
  updateGalleryBadge();
  return entry;
}

/* ── Delete a photo by id ── */
function galleryDelete(id) {
  const photos = galleryLoad().filter(p => p.id !== id);
  gallerySave(photos);
  updateGalleryBadge();
  renderGallery();
}

/* ── Clear all photos ── */
function galleryClear() {
  localStorage.removeItem(GALLERY_KEY);
  updateGalleryBadge();
  renderGallery();
}

/* ── Update the badge count in nav ── */
function updateGalleryBadge() {
  const badge = document.getElementById('gallery-badge');
  const count = galleryLoad().length;
  badge.textContent = count;
  badge.style.display = count > 0 ? 'inline-flex' : 'none';
}

/* ── Render the gallery grid ── */
function renderGallery() {
  const grid  = document.getElementById('gallery-grid');
  const empty = document.getElementById('gallery-empty');
  const photos = galleryLoad();

  // Clear existing items (but keep the empty state element)
  Array.from(grid.children).forEach(el => {
    if (!el.id) el.remove();
  });

  if (photos.length === 0) {
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');

  photos.forEach(photo => {
    const item = document.createElement('div');
    item.className = 'gallery-item';
    item.dataset.id = photo.id;

    const img = document.createElement('img');
    img.src = photo.dataURL;
    img.alt = 'Captured photo';
    img.loading = 'lazy';

    const overlay = document.createElement('div');
    overlay.className = 'gallery-item-overlay';

    const actions = document.createElement('div');
    actions.className = 'gallery-item-actions';

    const viewBtn = document.createElement('button');
    viewBtn.textContent = '👁 View';
    viewBtn.addEventListener('click', e => { e.stopPropagation(); openLightbox(photo); });

    const dlBtn = document.createElement('button');
    dlBtn.textContent = '⬇ Save';
    dlBtn.addEventListener('click', e => { e.stopPropagation(); downloadPhoto(photo.dataURL, `acapture_${photo.id}.jpg`); });

    const stripBtn = document.createElement('button');
    stripBtn.textContent = '🎞 Strip';
    stripBtn.addEventListener('click', e => { e.stopPropagation(); addPhotoToStripSlot(photo); });

    const delBtn = document.createElement('button');
    delBtn.textContent = '🗑 Del';
    delBtn.className = 'del-btn';
    delBtn.addEventListener('click', e => { e.stopPropagation(); galleryDelete(photo.id); });

    actions.append(viewBtn, dlBtn, stripBtn, delBtn);

    const dateEl = document.createElement('div');
    dateEl.className = 'gallery-item-date';
    dateEl.textContent = new Date(photo.ts).toLocaleDateString('en-US', { month:'short', day:'numeric', hour:'2-digit', minute:'2-digit' });

    overlay.appendChild(actions);
    item.append(img, overlay, dateEl);
    grid.insertBefore(item, empty);
  });
}

/* ── Download helper ── */
function downloadPhoto(dataURL, filename) {
  const a = document.createElement('a');
  a.href = dataURL;
  a.download = filename;
  a.click();
  showToast('📥 Photo saved!', 'success');
}

/* ── Lightbox ── */
let _lightboxPhoto = null;
function openLightbox(photo) {
  _lightboxPhoto = photo;
  const lb = document.getElementById('lightbox');
  document.getElementById('lightbox-img').src = photo.dataURL;
  lb.classList.remove('hidden');
}
function closeLightbox() {
  document.getElementById('lightbox').classList.add('hidden');
  _lightboxPhoto = null;
}

function initGallery() {
  updateGalleryBadge();

  document.getElementById('btn-clear-gallery').addEventListener('click', () => {
    if (confirm('Delete all photos? This cannot be undone.')) galleryClear();
  });

  document.getElementById('btn-go-booth').addEventListener('click', () => {
    switchView('booth');
  });

  document.getElementById('btn-select-for-strip').addEventListener('click', () => {
    switchView('filmstrip');
    showToast('Open gallery photos in Film Strip → Select Photos', 'info');
  });

  // Lightbox controls
  document.getElementById('lightbox-backdrop').addEventListener('click', closeLightbox);
  document.getElementById('lb-close').addEventListener('click', closeLightbox);
  document.getElementById('lb-delete').addEventListener('click', () => {
    if (_lightboxPhoto) { galleryDelete(_lightboxPhoto.id); closeLightbox(); }
  });
  document.getElementById('lb-download').addEventListener('click', () => {
    if (_lightboxPhoto) downloadPhoto(_lightboxPhoto.dataURL, `acapture_${_lightboxPhoto.id}.jpg`);
  });
  document.getElementById('lb-add-strip').addEventListener('click', () => {
    if (_lightboxPhoto) { addPhotoToStripSlot(_lightboxPhoto); closeLightbox(); switchView('filmstrip'); }
  });
}

window.galleryAdd    = galleryAdd;
window.galleryDelete = galleryDelete;
window.galleryClear  = galleryClear;
window.galleryLoad   = galleryLoad;
window.renderGallery = renderGallery;
window.updateGalleryBadge = updateGalleryBadge;
window.downloadPhoto = downloadPhoto;
window.openLightbox  = openLightbox;
window.closeLightbox = closeLightbox;
window.initGallery   = initGallery;
