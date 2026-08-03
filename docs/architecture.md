# Architecture

## Overview

doctor-image is a server-rendered Next.js application. The browser is a thin client that
uploads `multipart/form-data` to Route Handlers; every byte of image processing happens on
your own server using **Sharp (libvips)**. No image ever touches a third-party service.

## High-level flow

```mermaid
flowchart LR
    U[User] -->|Drag & drop / paste| B[Browser UI<br/>React + Framer Motion]
    B -->|POST multipart/form-data| R[Route Handler<br/>src/app/api/*]

    subgraph Server
        R --> P[parseUpload<br/>validate + rate-limit]
        P --> S[Sharp pipeline<br/>src/server/image.ts]
        S --> E{EXIF ops?}
        E -->|yes| X[exifr + piexifjs<br/>src/server/exif.ts]
        S --> Z{Many files?}
        Z -->|yes| J[jszip ZIP<br/>src/server/zip.ts]
    end

    S -->|in-memory Buffer| RESP[Binary response<br/>X-Image-* headers]
    J -->|zip bytes| RESP
    RESP --> B
    B -->|object URL| C[Before/After slider<br/>download]
```

## Processing pipeline

```mermaid
sequenceDiagram
    participant Client
    participant API as Route Handler
    participant Request as parseUpload
    participant Sharp
    participant Temp as temp.ts

    Client->>API: multipart file(s) + options
    API->>Request: parse form data
    Request->>Request: magic-byte sniff, size checks, rate limit
    Request->>Sharp: raw Buffer
    Sharp->>Sharp: convert / compress / resize / crop / rotate / watermark
    Sharp-->>Temp: (only batch) spill to tmpfs, random filename
    Sharp-->>API: processed Buffer (in memory)
    API-->>Client: binary + Content-Disposition + X-Image-* headers
    API->>Temp: schedule cleanup (TTL + interval)
```

## Module responsibilities

| Module | Responsibility |
|---|---|
| `lib/constants.ts` | Allowed formats, MIME map, size limits, quality presets |
| `lib/file.ts` | Magic-byte format detection, validation, filename sanitization |
| `server/image.ts` | Every Sharp transform, image info, watermark overlays |
| `server/exif.ts` | exifr parsing + piexifjs surgical tag removal (JPEG) |
| `server/security.ts` | Sliding-window per-IP rate limiter, crypto temp IDs |
| `server/temp.ts` | Temp lifecycle, path-traversal guard, background cleanup |
| `server/request.ts` | FormData → validated `ParsedUploadFile[]` + options |
| `server/response.ts` | Binary attachment responses with metadata headers |
| `server/runner.ts` | Shared per-file processing wrapper |
| `server/zip.ts` | jszip archives + filename dedup |
| `hooks/use-process-image.ts` | Client API calls, blob URLs, downloads |
| `components/*` | Reusable UI (dropzone, compare slider, result panel…) |

## Data flow decisions

- **Buffer-first:** single-file operations never touch disk. Processing is fully in-memory.
- **Binary responses:** results stream back as raw bytes with headers instead of base64,
  keeping memory and payloads small even for 100MB+ images.
- **Client-side preview:** the browser creates `URL.createObjectURL` from the response blob,
  enabling instant before/after comparison and downloads without server storage.
- **Surgical EXIF removal:** for JPEG, piexifjs rewrites the EXIF segment so that removing GPS
  preserves camera tags (and vice versa). Other formats are re-encoded, which strips metadata
  by design.

## Concurrency

The app is stateless: all state lives in per-request memory, the temp directory, or the
in-process rate-limit store. Scale horizontally behind a load balancer — each instance is
fully independent.
