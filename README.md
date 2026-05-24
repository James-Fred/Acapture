# 📸 ACapture — Browser-Based Photobooth

> A premium, fully client-side photobooth web app inspired by Life4Cuts — no backend, no installs, just your browser and camera.

![ACapture Logo](assets/logo.png)

---

## ✨ Features

### 🎞️ Capture Modes
| Mode | Description |
|---|---|
| **Single** | Classic single-shot capture |
| **Strip 2** | Manually capture 2 photos → generates a 2×1 film strip |
| **Strip 3** | Manually capture 3 photos → generates a 3×1 film strip |
| **Strip 4** | Manually capture 4 photos → generates a 4×1 film strip |

Each strip mode lets you take photos **at your own pace** — click the capture button between each shot. After the final shot, the app automatically assembles a beautiful film strip and presents a **Download or Retake** review screen.

---

### 🎨 Filters
10 real-time CSS/Canvas filters applied live to the camera feed:

`Raw` · `Vintage` · `Noir` · `Duotone` · `Glitch` · `Y2K` · `Dreamy` · `Cinematic` · `Golden` · `Neon`

---

### 🖼️ Strip Designs
Choose a strip background design before building your strip. Each design renders unique backgrounds, colors, and typography:

| Design | Style |
|---|---|
| **Minimal Black** | Sleek black with sharp white borders |
| **Pink Pop** | Bright pink with scattered polka dots |
| **Blue Stripes** | Pastel blue with vertical stripes and star accents |
| **ACapture Signature** | Dark crimson gradient — the brand aesthetic |

---

### 🛠️ Film Strip Builder
A full manual strip editor where you can:
- Choose any **layout** (2×1, 3×1, 4×1, 2×2, 3×2, 4×2)
- Set a **custom canvas size** or pick from presets (Classic, Large, Poster, Square/IG)
- Upload photos to individual **photo slots** from your device
- Toggle the **ACapture watermark**
- **Generate**, **Download as JPG**, or **Print** the strip

Every generated strip features:
- The **ACapture logo** centered at the bottom
- The **capture date** displayed below the logo

---

### ⚙️ Technical Details

**Stack:** Vanilla HTML5 · CSS3 · JavaScript (ES2022) — zero dependencies, zero frameworks.

| File | Role |
|---|---|
| `index.html` | App shell, UI layout, all view panels |
| `css/style.css` | Full design system: tokens, components, animations |
| `js/app.js` | App init, navigation, splash screen, theme toggle |
| `js/camera.js` | Camera stream, capture logic, strip mode sequencing, review flow |
| `js/filmstrip.js` | Canvas-based strip builder & renderer, download/print |
| `js/filters.js` | Real-time CSS filter engine for live preview & baked captures |
| `js/gallery.js` | In-browser gallery using LocalStorage |
| `js/overlays.js` | Live on-screen overlays (logo watermark) |

**Key Browser APIs used:**
- `getUserMedia` — camera access
- `Canvas 2D API` — filter baking, filmstrip rendering, custom design drawing
- `LocalStorage` — persisted photo gallery
- `Blob` / `createObjectURL` — client-side download
- `window.print()` — print-to-paper support

---

## 🚀 Getting Started

No build step required. Just open `index.html` in a modern browser.

```bash
git clone https://github.com/James-Fred/Acapture.git
cd Acapture
# Open index.html in your browser
```

> **Note:** Camera access requires HTTPS or `localhost`. If running locally without a server, use VS Code Live Server or any static HTTP server.

---

## 📱 Responsive Design

- **Desktop:** Wide camera view with left and right sidebars for controls and overlays
- **Mobile:** Full-screen camera with collapsible panels, touch-friendly capture button

---

## 🗺️ Roadmap

- [ ] QR code download for mobile
- [ ] More Strip Designs (Retro, Pastel, Holographic)
- [ ] Custom text overlay on strips
- [ ] Timer-based auto-capture for Strip modes

---

## 📄 License

MIT License — free to use, fork, and build upon.

---

*Built with ❤️ using nothing but a browser.*
