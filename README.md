# doctor-image

A privacy-first, self-hosted image processing platform built with **Next.js**, **React**, **TypeScript**, **Tailwind CSS**, **Framer Motion**, and **Sharp**. Convert, compress, resize, crop, rotate, clean metadata, and watermark images — 100% on your own server, with zero third-party processing APIs.

> **Privacy first:** uploaded images never leave your infrastructure. Files are processed in memory, never stored permanently, and temporary files are automatically deleted.

---

**Live website:** https://doctor-image.developerrafsan.com/

**Support:** developer.rafsanx@gmail.com

## Features

### Convert
10 output formats: PNG, JPG, WebP, AVIF, TIFF, GIF, HEIC, SVG, BMP, ICO — with quality control.

### Compress
Compress with quality presets (100 / 90 / 80 / 70 / 60 / 50 / 30 / 10) and see live estimates for original size, compressed size, saved percentage, and estimated download size.

### Resize
Resize by width, height, or percentage. Maintain or remove aspect ratio with fit methods (contain, cover, fill).

### Crop
Manual crop, center crop, square crop, and social media presets (OG card, square post, story).

### Rotate
90°, 180°, 270° rotation plus horizontal/vertical flip.

### Metadata
Inspect EXIF, GPS, and camera information. Strip all metadata, remove GPS only, or remove camera info only — surgically for JPEG, wholesale for other formats.

### Watermark
Text and image watermarks with opacity, 9 position presets, padding, and scale control.

### Batch Processing
Upload up to 500 files by default in sequential chunks, convert/compress/resize them all, and download a ZIP.

### Image Sequence Optimizer
Upload frame sequences (`frame_0001.png`, `frame_0002.png`…), convert to WebP/AVIF/JPG, rename sequentially with natural ordering, and export as ZIP.

### Preview
Before/after comparison with a draggable slider.

### Drag & Drop
Drag-and-drop, click-to-browse, and clipboard paste (`⌘V`) uploads.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16 (App Router, Turbopack) |
| Language | TypeScript |
| UI | React 19, Tailwind CSS 4, Framer Motion, lucide-react |
| Image processing | Sharp (libvips) |
| EXIF | exifr + piexifjs |
| ZIP | jszip |
| Deployment | Docker (multi-stage, standalone output) |

---

## Install & Run (npm global CLI)

> Designed for macOS, Windows, and Linux. Requires **Node.js 20.9+**.

```bash
npm install -g doctor-image
doctor-image
```

The `-g` flag (short for `--global`) is required to make `doctor-image` available from any directory. The npm website’s default `npm i doctor-image` installs it locally, not globally.

That's it — the server starts, your browser opens automatically, and you get a
local link (`http://localhost:3000`) to use the app.

Useful options:

```bash
doctor-image --port 8080     # run on a specific port
doctor-image --host 0.0.0.0  # share over your local network
doctor-image --no-open       # start without opening the browser
```

The installation builds the local runtime; if npm skips lifecycle scripts, the first CLI run builds it instead. Both use your platform’s installed Sharp binaries. Run `doctor-image --help` for options.

Upgrade with `npm update -g doctor-image`. The legacy `nanopi-doctor-image` package has been retired; install the new package name to use this release.

---

## One Source, Two Deliverables

This repo is both a **website** (deployed on Vercel) and an **npm package**
(the global `doctor-image` CLI). You only ever update code here — two channels
consume the same source:

| Channel | Where it runs | How it updates |
|---|---|---|
| Website | Vercel | `git push` to `main` → Vercel auto-deploys |
| npm CLI | Users' own machines | `npm publish` → users get it via `npm install -g doctor-image` |

### Update workflow

```bash
# 1. Make your changes, then bump the version (required for npm)
npm version patch        # or minor / major — updates package.json + package-lock.json

# 2. Push to git → Vercel deploys the website automatically
git push origin main

# 3. Publish to npm (manual) → the npm CLI updates for everyone
npm publish
```

> npm won't let you publish the same version twice, so always `npm version
> patch|minor|major` before `npm publish`. The `postinstall` build is skipped
> automatically on Vercel (only the npm CLI path builds a local runtime), so
> deploys stay fast.

---

## Quick Start

### Local development

```bash
npm install
npm run dev
```

Open http://localhost:3000

### Production build

```bash
npm run build
npm start
```

### Docker

```bash
docker compose up --build
```

Open http://localhost:3000

---

## Installation Guide

1. **Prerequisites:** Node.js 20.9+, npm. For HEIC support install `libheif` on your OS (see [Sharp installation](https://sharp.pixelplumbing.com/install)).
2. **Clone & install:**
   ```bash
   git clone https://github.com/developer-rafsan/Nanopi-Doctor-Image.git doctor-image
   cd doctor-image
   npm install
   ```
3. **Configure environment** (all optional):
   ```bash
   cp .env.example .env.local
   ```
4. **Run:**
   ```bash
   npm run dev    # development
   npm run build && npm start   # production
   ```

---

## Folder Structure

```
src/
├── app/                      # Next.js App Router
│   ├── api/                  # Route handlers (processing endpoints)
│   │   ├── convert/          #    POST /api/convert
│   │   ├── compress/         #    POST /api/compress
│   │   ├── resize/           #    POST /api/resize
│   │   ├── crop/             #    POST /api/crop
│   │   ├── rotate/           #    POST /api/rotate
│   │   ├── metadata/         #    POST /api/metadata
│   │   ├── strip-metadata/   #    POST /api/strip-metadata
│   │   ├── watermark/        #    POST /api/watermark
│   │   ├── batch/            #    POST /api/batch
│   │   ├── sequence/         #    POST /api/sequence
│   │   └── health/           #    GET  /api/health
│   ├── tools/                # Feature pages (convert, compress, …)
│   ├── layout.tsx
│   ├── page.tsx              # Home / dashboard
│   └── globals.css           # Tailwind + glassmorphism design system
├── components/
│   ├── ui/                   # Button, Slider, Select, SegmentedControl, Toggle, Spinner
│   ├── dropzone.tsx          # Drag & drop + paste upload
│   ├── file-list.tsx         # Uploaded file list
│   ├── compare-slider.tsx    # Before/after comparison
│   ├── result-panel.tsx      # Processed result + stats + download
│   ├── tool-shell.tsx        # Shared tool page layout
│   └── navbar.tsx / footer.tsx
├── hooks/
│   ├── use-theme.tsx         # Dark/light theme provider
│   ├── use-uploaded-files.ts # Uploaded file state management
│   ├── use-process-image.ts  # Client-side API orchestration + downloads
│   ├── use-paste-upload.ts   # Clipboard paste handler
├── lib/                      # Client-safe utilities
│   ├── constants.ts          # Formats, size limits, quality presets
│   ├── file.ts               # Magic-byte detection, validation, sanitization
│   ├── format.ts             # Byte/percent formatting
│   └── cn.ts                 # className merge helper
├── server/                   # Server-only logic (never shipped to browser)
│   ├── image.ts              # Sharp processing primitives
│   ├── exif.ts               # EXIF parse + surgical metadata removal
│   ├── security.ts           # Rate limiting, client IP, temp IDs
│   ├── temp.ts               # Temp file lifecycle + auto-cleanup
│   ├── request.ts            # FormData parsing + validation
│   ├── response.ts           # Binary/attachment responses
│   ├── runner.ts             # Shared processing helpers
│   └── zip.ts                # ZIP creation
└── types/                    # Shared TypeScript types
```

> **Important:** `src/server/*` runs only on the server. Do not import it from client components.

---

## Architecture

```
Browser (React / Framer Motion)
        │  uploads FormData (File)      ─────┐
        ▼                                     │
Next.js Route Handler (src/app/api/*)
        │                                     │
        ├─ parseUpload()  ──  validation, rate limiting, magic-byte check
        │
        ▼
src/server/image.ts  (Sharp pipeline)
        │  convert / compress / resize / crop / rotate / watermark
        │  processed Buffer (in-memory)
        ▼
src/server/response.ts
        │  binary response with X-Image-* headers (or ZIP via jszip)
        ▼
Browser  ── createObjectURL → live preview + before/after slider + download
```

- **No permanent storage.** Processing happens on `Buffer`s in memory.
- **Temp files only** for large/batch flows, cleaned by a background interval (`startTempCleanupInterval`) and on-demand (`/api/health` triggers cleanup).
- **Security:** magic-byte validation, extension/mime cross-checking, per-IP rate limiting, size limits, randomized temp filenames, path-traversal guards.

---

## API Documentation

All endpoints expect `multipart/form-data`.

| Endpoint | Method | Files | Form fields | Response |
|---|---|---|---|---|
| `/api/convert` | POST | `file` | `format` (png\|jpeg\|webp\|avif\|tiff\|gif\|heif\|bmp\|ico), `quality` (1–100) | Binary image + `X-Image-*` headers |
| `/api/compress` | POST | `file` | `quality` (1–100) | Binary image |
| `/api/resize` | POST | `file` | `width`, `height`, `percentage`, `fit` (contain\|cover\|fill\|inside\|outside), `maintainAspectRatio` (true/false) | Binary image |
| `/api/crop` | POST | `file` | `preset` (manual\|center\|square\|social), `width`, `height`, `left`, `top` | Binary image |
| `/api/rotate` | POST | `file` | `angle` (0\|90\|180\|270), `flipH`, `flipV` (true/false) | Binary image |
| `/api/metadata` | POST | `file` | — | JSON metadata + structured EXIF/GPS/camera |
| `/api/strip-metadata` | POST | `file` | `mode` (all\|gps\|camera) | Binary image |
| `/api/watermark` | POST | `file` (+ optional `watermark`) | `text`, `fontSize`, `fontColor`, `opacity` (0–1), `position`, `padding`, `scale` | Binary image |
| `/api/batch` | POST | `files` (multi) | `operation` (convert\|compress\|resize), `format`, `quality`, `width` | Binary ZIP (or single image for 1 file) |
| `/api/sequence` | POST | `files` (multi) | `operation` (webp\|avif\|jpeg), `quality` | Binary ZIP |
| `/api/health` | GET | — | — | JSON health/status |

**Success (single file):** binary body with headers:
- `Content-Type`: `image/<format>`
- `Content-Disposition`: `attachment; filename="out.png"`
- `X-Image-Width`, `X-Image-Height`, `X-Image-Original-Size`

**Error:** JSON
```json
{ "ok": false, "error": { "code": "INVALID_FILE", "message": "..." } }
```

Error codes: `INVALID_UPLOAD`, `INVALID_FILE`, `UNSUPPORTED_FORMAT`, `FILE_TOO_LARGE`, `TOO_MANY_FILES`, `RATE_LIMITED`, `TIMEOUT`, `PROCESSING_FAILED`, `INTERNAL`.

### Example

```bash
curl -X POST http://localhost:3000/api/convert \
  -F "file=@photo.png" \
  -F "format=webp" \
  -F "quality=80" \
  -o photo.webp
```

---

## Deployment Guide

### Docker (recommended)

```bash
docker compose up -d --build
```

The Dockerfile uses a multi-stage build with the standalone Next.js output. The container runs as a non-root user, is read-only, mounts a `tmpfs` for temporary files, and enforces a memory limit.

### Bare metal / VPS

```bash
npm ci
npm run build
node .next/standalone/server.js
```

(or `npm start` — for the standalone server, also copy `.next/static` next to the standalone output, or use a reverse proxy like Nginx/Caddy.)

### Reverse proxy (Nginx)

```nginx
server {
    server_name images.example.com;
    client_max_body_size 2g;   # must exceed MAX_UPLOAD_SIZE
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

### Scaling / concurrency

The app is stateless. Scale horizontally behind a load balancer; each instance manages its own temp files. For heavy AVIF/HEIC load, run dedicated workers. Set `MAX_UPLOAD_SIZE`, `RATE_LIMIT_PER_MINUTE` per your infra.

---

## Environment Variables

| Variable | Default | Description |
|---|---|---|
| `NEXT_PUBLIC_BASE_URL` | `http://localhost:3000` | Base URL for metadata/OG tags |
| `MAX_UPLOAD_SIZE` | `2048` | Max MB per file (2GB; server validation + browser UI, read at runtime via `/api/config`) |
| `MAX_UPLOAD_FILES` | `500` | Max files per request (server validation + browser UI, read at runtime via `/api/config`) |
| `NEXT_PUBLIC_BATCH_CHUNK_FILES` | `25` | Batch/sequence uploads are split client-side into chunk requests; max files per chunk |
| `NEXT_PUBLIC_BATCH_CHUNK_MB` | `2.5` | Max total bytes per chunk request (keeps each request under Vercel's 4.5MB payload limit) |
| `MAX_ROUTE_DURATION` | `300` | Upload processing timeout (seconds) for batch/sequence routes. Platform `maxDuration` is a static 300s per route (Next.js constraint; Vercel Hobby caps at 300) |
| `RATE_LIMIT_PER_MINUTE` | `1000` | Per-IP request limit (batch conversions send one request per file, so keep above your batch size) |
| `PROCESSING_TIMEOUT_MS` | `120000` | Request processing timeout |
| `TEMP_FILE_TTL_MS` | `600000` | Temp file retention |
| `TEMP_DIR` | `/tmp/doctor-image` | Temp storage directory |

---

## Security

- Magic-byte sniffing (real format detection, not just extensions)
- Extension ↔ MIME cross-validation
- Per-IP rate limiting with sliding window
- Maximum upload size and file-count enforcement
- Randomized temp filenames (crypto-random 128-bit)
- Path-traversal protection for all temp reads
- Automated temp-file cleanup (TTL + interval + on-demand)
- CSP-friendly headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`)

---

## Future Roadmap

- AI background removal & upscaling
- Image → PDF / PDF → images
- Video ↔ frame conversion
- Favicon & social media image generators
- QR code generator
- SVG optimizer & GIF optimizer

---

## License

MIT

### Hosted vs. self-hosted limits

The configured 2 GB per-file limit is not a capacity guarantee. Vercel Functions have a default 4.5 MB request-body and non-streamed response limit; multipart overhead counts toward it. Check your deployment settings before promising large uploads. For large batches, prefer the self-hosted runtime with appropriately sized memory, storage and proxy configuration. See [Vercel Function limits](https://vercel.com/docs/functions/limitations). Batch processing uses sequential chunks rather than processing all images simultaneously.

See [scaling and request admission](docs/scaling.md) for the bounded processing queue and optional self-hosted load balancer.
