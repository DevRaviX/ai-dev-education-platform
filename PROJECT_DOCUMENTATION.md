# 🎬 AI Dev Education Platform — Complete Project Documentation

> An automated, AI-powered pipeline that generates, renders, and uploads YouTube Shorts and long-form educational content about coding and technology. The system orchestrates **Google Gemini** for scriptwriting, **Edge-TTS** for voiceovers, **Pexels** for background visuals, and **FFmpeg** for video compositing.

---

## 📑 Table of Contents

1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Architecture Overview](#architecture-overview)
4. [Directory Structure](#directory-structure)
5. [Environment Variables](#environment-variables)
6. [Backend Services](#backend-services)
7. [API Endpoints](#api-endpoints)
8. [Frontend](#frontend)
9. [Video Generation Pipeline (Detailed)](#video-generation-pipeline-detailed)
10. [Advanced Features](#advanced-features)
11. [Running the Project](#running-the-project)
12. [Known Notes & Gotchas](#known-notes--gotchas)

---

## Project Overview

This platform has two core modes:

| Mode | Description |
|------|-------------|
| **Shorts Pipeline** | Generates 30-90 second vertical YouTube Shorts with voiceovers, B-roll, and animated captions |
| **Long-Form Pipeline** | Generates longer educational content scripts for full lesson videos |

The platform also includes a **React frontend** for managing scripts, previewing videos, tracking job status, uploading to YouTube, and managing a video library.

---

## Tech Stack

### Backend
| Technology | Purpose |
|------------|---------|
| **Node.js + TypeScript** | Server runtime |
| **Express.js** | REST API framework |
| **MongoDB + Mongoose** | Data persistence (lessons, users, progress) |
| **Google Gemini 2.0 Flash** | Script generation, keyword generation, AI rewriting |
| **Edge-TTS** | Neural text-to-speech voiceover synthesis |
| **FFmpeg** | Video compositing, subtitle rendering, scene concatenation |
| **Pexels API** | Stock portrait video footage (9:16) |
| **BullMQ + Redis** | Background job queue for heavy FFmpeg rendering tasks |
| **YouTube Data API v3** | Automated video upload |
| **Helmet + CORS** | Security middleware |

### Frontend
| Technology | Purpose |
|------------|---------|
| **React + TypeScript** | UI framework |
| **CSS (Custom)** | Styling with dark mode, glassmorphism, animations |

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────┐
│                     React Frontend                  │
│  (Dashboard / Script Editor / Video Library)        │
└────────────────────────┬────────────────────────────┘
                         │ HTTP REST
┌────────────────────────▼────────────────────────────┐
│                   Express.js API                    │
│  /api/pipeline  /api/lessons  /api/users  etc.      │
└────────────┬───────────────────────┬────────────────┘
             │                       │
   ┌─────────▼──────────┐  ┌────────▼───────────┐
   │   Shorts Pipeline  │  │  Content Engine     │
   │   (Gemini Script)  │  │  (Lesson Gen)       │
   └─────────┬──────────┘  └────────┬────────────┘
             │                       │
    ┌────────▼────────┐              │
    │  BullMQ Queue   │              │
    │  (Redis)        │              │
    └────────┬────────┘              │
             │                       │
    ┌────────▼──────────────────────▼──────────────┐
    │            Shorts Worker                      │
    │  ScriptEngine → AudioEngine → VisualEngine   │
    │  → RenderEngine → YouTube Upload             │
    └───────────────────────────────────────────────┘
```

---

## Directory Structure

```
ai-dev-education-platform/
├── backend/
│   ├── src/
│   │   ├── app.ts                  # Express app entry point
│   │   ├── api/
│   │   │   ├── routes/
│   │   │   │   ├── pipeline.ts     # Core video pipeline routes
│   │   │   │   ├── lessons.ts      # Lesson CRUD
│   │   │   │   ├── users.ts        # Auth & user management
│   │   │   │   ├── progress.ts     # User progress tracking
│   │   │   │   ├── quiz.ts         # Quiz routes
│   │   │   │   ├── analytics.ts    # Event tracking
│   │   │   │   └── recommendations.ts
│   │   │   └── controllers/
│   │   ├── services/
│   │   │   ├── shorts/
│   │   │   │   ├── scriptEngine.ts   # Gemini AI scriptwriting (A/B Hooks)
│   │   │   │   ├── audioEngine.ts    # Edge-TTS voiceover + VTT subtitles
│   │   │   │   ├── visualEngine.ts   # Pexels video fetch + scene-specific regen
│   │   │   │   └── renderEngine.ts   # FFmpeg compositing + style presets
│   │   │   ├── contentEngine/
│   │   │   │   ├── topicDiscovery.ts # Trending topic detection
│   │   │   │   ├── lessonGenerator.ts
│   │   │   │   ├── scriptBuilder.ts
│   │   │   │   ├── videoRenderer.ts  # Canvas-based text overlays
│   │   │   │   └── youtubeUploader.ts
│   │   │   ├── long/
│   │   │   │   └── storyEngine.ts    # Long-form script generation
│   │   │   ├── analytics/
│   │   │   ├── recommendation/
│   │   │   ├── youtubeService.ts
│   │   │   └── aiService.ts
│   │   ├── workers/
│   │   │   ├── shortsWorker.ts       # Main pipeline orchestrator
│   │   │   ├── videoQueue.ts         # BullMQ queue + worker (Redis)
│   │   │   ├── scriptWorker.ts       # Script generation worker
│   │   │   └── topicWorker.ts        # Scheduled topic discovery
│   │   ├── models/
│   │   │   └── Lesson.ts             # MongoDB schema
│   │   ├── middleware/
│   │   │   └── auth.ts               # JWT verification
│   │   ├── config/
│   │   │   └── database.ts           # Mongoose connection
│   │   └── utils/
│   │       └── seedDatabase.ts
│   ├── temp_shorts_jobs/             # Working directory for in-progress renders
│   ├── public/
│   │   └── videos/                   # Served static video files
│   └── package.json
│
├── frontend/
│   └── src/
│       ├── pages/
│       │   ├── Dashboard.tsx         # Main control panel
│       │   ├── Lesson.tsx            # Lesson viewer
│       │   └── Profile.tsx           # User profile
│       ├── components/               # Shared UI components
│       ├── hooks/                    # Custom React hooks
│       ├── services/                 # API client services
│       └── types/                    # TypeScript types
│
└── PROJECT_DOCUMENTATION.md         # This file
```

---

## Environment Variables

Create a `.env` file in the `/backend` directory:

```env
# ── Server ────────────────────────────
PORT=3001
CORS_ORIGIN=http://localhost:3000

# ── Database ──────────────────────────
MONGODB_URI=mongodb://localhost:27017/ai-dev-platform

# ── AI & Content ──────────────────────
GEMINI_API_KEY=your_gemini_api_key_here
PEXELS_API_KEY=your_pexels_api_key_here

# ── Video Rendering ───────────────────
# Path to ffmpeg executable. Use 'ffmpeg' if it's on your PATH.
FFMPEG_PATH=/opt/homebrew/opt/ffmpeg-full/bin/ffmpeg

# ── Text-to-Speech ────────────────────
TTS_VOICE=en-US-GuyNeural
TTS_RATE=+15%

# ── Queue (BullMQ) ────────────────────
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# ── YouTube Upload (Optional) ─────────
YOUTUBE_CLIENT_ID=your_youtube_client_id
YOUTUBE_CLIENT_SECRET=your_youtube_client_secret
YOUTUBE_REDIRECT_URI=http://localhost:3001/auth/youtube/callback

# ── JWT Auth ──────────────────────────
JWT_SECRET=your_jwt_secret
```

> **Note:** YouTube credentials are only required if you want automated uploads. The pipeline runs fully without them (it will skip the upload step).

---

## Backend Services

### `scriptEngine.ts` — AI Scriptwriting
- **Model**: Google Gemini 2.0 Flash
- **Two-pass generation**: Writer Pass → Critic Pass → Rewriter Pass
- **Output**: Structured JSON with `title`, `hooks[]` (3 A/B variations), `body[]`, `cta`
- Each scene has `text` and a descriptive `keyword` for video search

### `audioEngine.ts` — Text-to-Speech
- Uses **Edge-TTS** (Microsoft Azure Neural Voices)
- Generates per-scene `.mp3` audio files and `.vtt` subtitle files
- Configurable voice and rate via environment variables

### `visualEngine.ts` — Background Visuals
- Searches **Pexels API** for portrait (9:16) HD videos matching the scene keyword
- Randomly picks from top 5 results for uniqueness across renders
- Two-stage fallback: keyword → "abstract technology background" → Vimeo asset
- Supports **scene-specific regeneration** via `generateSingleVisual()`

### `renderEngine.ts` — FFmpeg Video Compositing
- Applies **Zoompan** effect for cinematic movement on static backgrounds
- Renders subtitles from `.vtt` files with two style presets:

| Preset | Color | Position | Outline |
|--------|-------|----------|---------|
| `premium` | White `#FFFFFF` | Bottom-Center | 4px |
| `classic` | Gold/Yellow `#FFD93D` | Middle-Center | 3px |

- Supports **modular scene rendering** — individual scenes can be re-rendered without re-processing the whole video
- Concatenates all scenes into a final `.mp4`

### `shortsWorker.ts` — Pipeline Orchestrator
The main worker that sequences all services:
```
Script → Audio → Visuals → Render → (Upload)
```
- Writes real-time status to `status.json` in the job's working directory
- Each job gets a unique `jobId` (e.g., `job_interactive_1773385604875`)
- Supports `skipUpload` option for local preview

### `videoQueue.ts` — BullMQ Background Queue
- Offloads FFmpeg rendering to a **Redis-backed queue**
- `concurrency: 1` — ensures jobs run sequentially to prevent FFmpeg CPU overload
- Automatic retries on failure via BullMQ's built-in retry mechanism
- Listens on Redis at `127.0.0.1:6379` by default

---

## API Endpoints

### Pipeline Routes — `/api/pipeline`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/trigger` | Full automated pipeline (topic discovery → lesson → video) |
| `POST` | `/generate-script` | Step 1: Generate AI script for a topic |
| `POST` | `/generate-long-script` | Step 1 (long-form): Generate long-form script |
| `POST` | `/render-from-script` | Step 2: Render video from provided script (adds to queue) |
| `GET` | `/status/:jobId` | Poll the status of a rendering job |
| `POST` | `/upload-short` | Step 4: Upload a rendered video to YouTube |
| `POST` | `/swap-visual` | Swap B-roll for a specific scene & re-render |
| `GET` | `/library` | Get all generated video drafts |
| `DELETE` | `/library/:jobId` | Delete a video draft |
| `GET` | `/topics` | Preview trending topics |
| `GET` | `/test-render` | Quick test render |

#### `POST /api/pipeline/swap-visual` — Request Body
```json
{
  "jobId": "job_interactive_1234567890",
  "sceneIndex": 3,
  "keyword": "futuristic server room",
  "style": "premium"
}
```

#### `POST /api/pipeline/render-from-script` — Request Body
```json
{
  "topic": "UPI in 2026",
  "script": { ... ScriptOutput object ... }
}
```

### Lesson Routes — `/api/lessons`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/` | Fetch all lessons |
| `GET` | `/:id` | Fetch a single lesson |
| `POST` | `/` | Create a new lesson |
| `PUT` | `/:id` | Update a lesson |
| `DELETE` | `/:id` | Delete a lesson |

### User & Auth Routes — `/api/users`

| Method | Endpoint | Description |
|--------|----------|-------------|
| `POST` | `/register` | Register a new user |
| `POST` | `/login` | Login and receive JWT |
| `GET` | `/me` | Get authenticated user's profile |

---

## Frontend

Built with **React + TypeScript**, served on `http://localhost:3000`.

### Pages

| Page | Route | Description |
|------|-------|-------------|
| **Dashboard** | `/` | Main control panel — generate scripts, trigger renders, monitor jobs, view library |
| **Lesson** | `/lesson/:id` | View a specific lesson with video player and quiz |
| **Profile** | `/profile` | User profile and progress |

### Key Flows

**Interactive Video Generation Flow (from Dashboard):**
1. Enter a topic → click **Generate Script** → calls `POST /api/pipeline/generate-script`
2. Preview the 3 hook variations, select one → click **Render** → calls `POST /api/pipeline/render-from-script`
3. UI polls `GET /api/pipeline/status/:jobId` every few seconds with a progress bar
4. Video appears in the player (local preview) → optionally **Upload to YouTube**

---

## Video Generation Pipeline (Detailed)

```
Topic Input
    │
    ▼
┌── scriptEngine.ts ──────────────────────────────────┐
│  1. Writer Pass  (Gemini 2.0 Flash)                  │
│  2. Critic Pass  (Gemini – evaluates the script)     │
│  3. Rewriter     (Gemini – final optimized output)   │
│  Output: { title, hooks[3], body[], cta }            │
└──────────────────────────────────────────────────────┘
    │
    ▼
┌── audioEngine.ts ───────────────────────────────────┐
│  Edge-TTS → .mp3 + .vtt per scene                   │
│  Voice: en-US-GuyNeural, Rate: +15%                 │
└──────────────────────────────────────────────────────┘
    │
    ▼
┌── visualEngine.ts ──────────────────────────────────┐
│  Pexels API search (portrait, HD) → download .mp4   │
│  Fallback: "abstract technology background"          │
│  Fallback: Vimeo high-quality tech asset             │
└──────────────────────────────────────────────────────┘
    │
    ▼
┌── renderEngine.ts ──────────────────────────────────┐
│  Per scene: FFmpeg compositing                       │
│  - scale/crop to 1080x1920                          │
│  - zoompan effect (cinematic motion)                 │
│  - .vtt subtitle overlay (Premium White style)       │
│  - audio sync (-shortest flag)                       │
│  Concatenate: concat_list.txt → final .mp4           │
└──────────────────────────────────────────────────────┘
    │
    ▼
  Output: automated_short.mp4 (in temp_shorts_jobs/jobId/)
```

---

## Advanced Features

### 1. A/B Hook Testing
The AI generates **3 distinct hook variations** for every video. The frontend can display all three so the creator picks the strongest opener before committing to a full render.

```json
"hooks": [
  { "text": "AI just replaced 1000 developers overnight.", "keyword": "robot hand on keyboard" },
  { "text": "Your job title is about to become extinct.", "keyword": "futuristic office" },
  { "text": "The automation wave isn't coming. It's here.", "keyword": "server room neon" }
]
```

### 2. Scene-Specific Visual Regeneration ("Swap Clip")
A user can replace a single B-roll clip without re-generating the entire video:
- **Endpoint**: `POST /api/pipeline/swap-visual`
- Downloads new Pexels footage for just that scene
- Re-renders only that scene's FFmpeg command
- Re-concatenates the final video
- Saves significant render time (one 3s scene vs. full 90s render)

### 3. Caption Style Presets

```typescript
// In renderEngine.ts
const styles = {
    premium: "FontName=Arial,FontSize=32,PrimaryColour=&H00FFFFFF&,...,Alignment=2,MarginV=120",
    classic: "FontName=Arial,FontSize=32,PrimaryColour=&H003DD9FF&,...,Alignment=5,MarginV=0"
};
```

Pass `style: "classic"` or `style: "premium"` in the `swap-visual` or future `render-from-script` requests.

### 4. Background Queue (BullMQ + Redis)
- Rendering is **non-blocking** — the API responds immediately with a `jobId`
- The queue processes one job at a time to prevent CPU overload
- Supports job retries, dead-letter queue, and failure logging

---

## Running the Project

### Prerequisites
- **Node.js** v18+
- **MongoDB** running locally (or Atlas)
- **Redis** running locally (`brew install redis && brew services start redis`)
- **FFmpeg** installed (`brew install ffmpeg`)
- **Python + edge-tts** (`pip install edge-tts`)

### Backend
```bash
cd backend
npm install
cp .env.example .env   # Fill in your API keys
npm start              # or npm run dev for hot-reload
```

### Frontend
```bash
cd frontend
npm install
npm start
```

Backend runs on `http://localhost:3001`
Frontend runs on `http://localhost:3000`

### Quick Test
```bash
# Test the script generation endpoint
curl -X POST http://localhost:3001/api/pipeline/generate-script \
  -H "Content-Type: application/json" \
  -d '{"topic": "Why Python is dominating AI"}'

# Test a render using the given script jobId
curl -X POST http://localhost:3001/api/pipeline/render-from-script \
  -H "Content-Type: application/json" \
  -d '{"topic": "Python AI", "script": {...}}'

# Check job status
curl http://localhost:3001/api/pipeline/status/job_interactive_XXXXX
```

---

## Known Notes & Gotchas

| Issue | Detail |
|-------|--------|
| **edge-tts `--words-in-cue`** | Older versions don't support this flag. The audio engine uses standard syntax directly. |
| **FFmpeg path on macOS** | When installed via Homebrew, the full path is usually `/opt/homebrew/bin/ffmpeg`. Set `FFMPEG_PATH` in `.env`. |
| **Pexels portrait filter** | The API has fewer portrait results than landscape. The fallback search ensures videos are always found. |
| **Redis required for queue** | If Redis is not running, the `/render-from-script` endpoint will fail. Ensure `redis-server` is running. |
| **Temp job cleanup** | Jobs accumulate in `temp_shorts_jobs/`. Use `DELETE /api/pipeline/library/:jobId` or manually clean. |
| **VTT subtitle sync** | Subtitles are word-synced to the audio file. If a scene is very short (<1s), FFmpeg may drop it. |
| **YouTube OAuth** | The YouTube upload requires OAuth2 flow. Refresh tokens must be configured in `.env` for automated uploads. |
