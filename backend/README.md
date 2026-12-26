# Backend

Scala 3 API server built with Tapir, Cats Effect, and file-based JSON persistence.

## Tech Stack

Versions are declared in [`project.scala`](../project.scala).

- **Scala 3** with Scala CLI
- **Tapir** — typed HTTP endpoints with automatic OpenAPI generation
- **Netty** — HTTP server (port 8080)
- **Cats Effect** — functional IO runtime
- **FS2** — streaming and event bus (pub/sub via topics)
- **Circe** — JSON encoding/decoding
- **JGit** — commits every data change (8.x requires Java 25+)

## Architecture

### Domain Modules

```
backend/
├── App.scala                          # Server bootstrap, CORS, static frontend
├── ExceptionHandler.scala             # JSON responses for unexpected errors
├── album-inventory/
│   ├── AlbumInventory.scala           # Module wiring
│   ├── album/                         # Owned album collection
│   │   ├── Album.scala                # PartialAlbum, AlbumFormat, Review, Rating
│   │   ├── AlbumService.scala         # File-backed service with in-memory cache
│   │   ├── Albums.scala               # Tapir endpoint definitions
│   │   └── errors.scala
│   ├── wishlist/
│   │   ├── WishlistAlbum.scala        # Album + status (Wanted → Ordered → Received)
│   │   ├── WishlistService.scala      # Add, order, receive; publishes an event on receive
│   │   └── AlbumWishlists.scala       # Tapir endpoint definitions
│   └── eventbus/
│       └── EventBus.scala             # FS2 topic-based pub/sub
├── guitar-gear/
│   ├── GuitarGear.scala               # Module wiring
│   ├── guitar/                        # Guitars: model, commands, events, service, endpoints
│   ├── amplifier/                     # Amplifiers (same layout)
│   ├── pedal/                         # Pedals (same layout)
│   └── strings/                       # String tension and gauge recommendations
├── filedb/
│   └── FileDB.scala                   # JSON tables: one directory per table, one file per entity
├── http/                              # Base /api endpoint, shared error responses
├── json/
│   └── GitCommitter.scala             # Commits changed files to the data repository
└── utils/
    └── GenerateId.scala               # Deterministic ids
```

### Key Patterns

**File-based persistence** — Each entity is one JSON file, loaded into memory at startup and committed to git on every change. No database needed. The `DB_BASE_PATH` env var controls where data is stored, and must be inside a git repository.

**Event-driven workflow** — When a wishlist album is marked as "Received", the wishlist service publishes an event via an FS2 topic. The album service subscribes to this topic and automatically adds the album to the collection.

**Tapir endpoints** — All routes are defined as typed Tapir endpoint descriptions. This enables:
- Automatic request/response validation
- OpenAPI spec generation (`generateOpenApi.scala`)
- Type-safe server logic binding

**Event history (gear)** — Guitars, amplifiers and pedals keep a list of events (e.g., `StringsChanged`, `DescriptionUpdated`). Each command updates the current state and appends an event; the state is stored, not rebuilt from events.

## Running

```bash
# From project root
scala-cli run . --main-class App
```

Server starts on `http://localhost:8080` with CORS enabled for all origins.

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DB_BASE_PATH` | Directory for JSON data files (inside a git repository) | `data` |
| `FRONTEND_DIST` | Built frontend to serve at the root path | `frontend/dist` |

## OpenAPI Generation

The backend defines all endpoints in Tapir. To regenerate `openapi.yaml`:

```bash
scala-cli run . --main-class generateOpenApi
```

This produces the OpenAPI 3.1 spec at the project root, which the frontend uses to generate typed API clients.

## Testing

```bash
scala-cli test .
```

Service tests run against temporary directories with a real git repository.
