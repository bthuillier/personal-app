# Personal App

A personal collection management app for tracking music albums and guitar gear. Built with a Scala/Tapir backend and a React/TypeScript frontend.

## What it does

- **Music Wishlist** — Add albums you want, track their status through Wanted → Ordered → Received
- **Album Collection** — Browse your owned albums with search, sort, and filter by format/year
- **Guitar Gear** — Manage guitars (with string change history), amplifiers, and pedals

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Scala 3, Tapir, Netty, Cats Effect, FS2, Circe |
| Frontend | React 19, TypeScript, Vite, TailwindCSS v4, TanStack Query, React Router |
| UI | shadcn/ui, Lucide icons, OKLch color themes |
| API Contract | OpenAPI 3.1 (auto-generated from Tapir endpoints) |
| Persistence | File-based JSON (no external database) |

## Project Structure

```
personal-app/
├── backend/                  # Scala API server (port 8080)
│   ├── App.scala             # Entry point, server setup
│   ├── album-inventory/      # Music domain (albums, wishlist, event bus)
│   ├── guitar-gear/          # Gear domain (guitars, amps, pedals)
│   ├── filedb/               # File-backed JSON tables
│   ├── http/                 # Shared endpoint base and error responses
│   ├── json/                 # Git commits of data changes
│   └── utils/                # Id generation
├── frontend/                 # React SPA
│   ├── src/
│   │   ├── api/              # Typed API client (generated from OpenAPI)
│   │   ├── features/         # One folder per domain (music, gear)
│   │   ├── pages/            # App-level pages (home, 404, error)
│   │   └── components/       # Reusable UI components
│   └── ...
├── openapi.yaml              # Auto-generated OpenAPI spec
├── generateOpenApi.scala     # Script to regenerate the spec
└── .env                      # Environment variables
```

## Prerequisites

- **Scala CLI** — [install](https://scala-cli.virtuslab.org/install)
- **Node.js 22** (see `.nvmrc`)
- **pnpm** — `npm install -g pnpm`

## Getting Started

### Quick start (one command)

With a `.env` file in place (see below), build the frontend and run everything from the backend:

```bash
just run
```

Then open `http://localhost:8080` — the backend serves both the API (under `/api`) and the built frontend (with SPA fallback to `index.html`). The frontend build directory can be overridden with the `FRONTEND_DIST` env var (defaults to `frontend/dist`).

### Development setup (hot reload)

### 1. Set up environment

Create a `.env` file at the project root:

```env
DB_BASE_PATH=/path/to/your/data/directory
```

The backend stores JSON files in this directory. It will be created if it doesn't exist.

### 2. Start the backend

```bash
scala-cli run . --main-class App
```

The API server starts on `http://localhost:8080`.

### 3. Start the frontend

```bash
cd frontend
pnpm install
pnpm dev
```

The dev server starts on `http://localhost:5173` and proxies `/api` requests to the backend.

### 4. Open the app

Navigate to `http://localhost:5173`.

## Docker

Build a self-contained image (builds the frontend and packages the backend as an assembly jar, served together on port 8080):

```bash
just docker-build        # or: docker build -t personal-app .
```

Run it with your data repository mounted at `/data`:

```bash
just docker-run
# or manually:
docker run --rm -p 8080:8080 -v /path/to/your/data-repo:/data personal-app
```

Every data change is committed to git, so `DB_BASE_PATH` must live inside a git repository. The container initializes one at `/data` on first run if none is found. If your data directory is a subdirectory of the repo (e.g. `repo/db`), mount the repo root and point the app at the subdirectory with `-e DB_BASE_PATH=/data/db` — `just docker-run` figures this out automatically from `$DB_BASE_PATH` in `.env`.

### Run it as a persistent service

To keep the app running automatically whenever Docker is running (including after a reboot, once Docker Desktop relaunches):

```bash
just redeploy
```

This rebuilds the image, removes any previous instance, and starts a detached container named `personal-app` with `--restart unless-stopped`. The container stays up across Docker/host restarts and only stops if you stop it explicitly. Re-run `just redeploy` whenever you want the **latest build** live — a running container keeps using the image it was created with, so it won't pick up code changes on its own.

```bash
just docker-logs   # tail logs
just docker-stop   # stop and remove the service
```

## API

All endpoints are documented in `openapi.yaml`. To regenerate it after changing backend endpoints:

```bash
scala-cli run . --main-class generateOpenApi
```

Or via [just](https://github.com/casey/just):

```bash
just generate-openapi
```

To regenerate the frontend TypeScript types from the spec:

```bash
cd frontend
pnpm generate-api
```

### Endpoints

All API endpoints are prefixed with `/api`, so the backend can also serve the frontend static files at the root path.

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/wishlist/albums` | List Wishlist Albums |
| POST | `/api/wishlist/albums` | Add Album to Wishlist |
| POST | `/api/wishlist/albums/{id}/received` | Confirm Album Received |
| POST | `/api/wishlist/albums/{id}/order` | Order Album |
| PUT | `/api/wishlist/albums/{id}/format` | Update Wishlist Album Format |
| GET | `/api/albums` | List Albums |
| POST | `/api/albums` | Create Album |
| GET | `/api/albums/{albumId}` | Get Album By ID |
| POST | `/api/albums/{albumId}/genres` | Add Genre To Album |
| DELETE | `/api/albums/{albumId}/genres` | Remove Genre From Album |
| POST | `/api/albums/{albumId}/review` | Review Album |
| PUT | `/api/albums/{albumId}/details` | Update Album Details |
| GET | `/api/guitars` | List Guitars |
| GET | `/api/guitars/{id}/events` | Get Guitar Events |
| POST | `/api/guitars/{id}/commands` | Handle Guitar Command |
| POST | `/api/guitars/{id}/string-recommendation` | Recommend Strings |
| GET | `/api/amplifiers` | List Amplifiers |
| GET | `/api/amplifiers/{id}/events` | Get Amplifier Events |
| POST | `/api/amplifiers/{id}/commands` | Handle Amplifier Command |
| GET | `/api/guitar-pedals` | List Guitar Pedals |
| GET | `/api/guitar-pedals/{id}/events` | Get Guitar Pedal Events |
| POST | `/api/guitar-pedals/{id}/commands` | Handle Guitar Pedal Command |

## Data Storage

No external database. All data is stored as JSON files under `$DB_BASE_PATH`:

```
$DB_BASE_PATH/
├── music-inventory/
│   ├── wishlist/              # One JSON file per wishlist album (<id>.json)
│   └── albums/                # One JSON file per owned album (<id>.json)
└── guitar-gear/
    ├── guitar/                # One JSON file per guitar
    ├── guitar-amp/            # One JSON file per amplifier
    └── guitar-pedal/          # One JSON file per pedal
```

Files are loaded into memory at startup: restart the backend after editing them by hand. Every change made through the app is committed to the git repository containing `$DB_BASE_PATH`, but never pushed.
