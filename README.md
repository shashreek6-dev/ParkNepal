# ParkNepal

A parking finder for Nepal: drivers see nearby parking, whether it is **free or paid** (and how sure we are), and
**live availability** where parking staff use the app. Staff issue and scan **QR tickets that work with no internet**.

## Architecture

```
 Driver app ─┐                                   ┌─ OpenStreetMap (Overpass API)
 (React Native, iOS + Android)                    │
 Worker app ─┴── HTTPS ──►  Spring Boot API ──────┤
 (React Native, offline-first:                    │
  SQLite outbox, signed QR tickets)               └─ PostgreSQL + PostGIS
```

| Part | Where | Notes |
|---|---|---|
| Trust engine (free/paid) | `backend/.../trust/TrustEngine.java` | Weighted votes with time decay. Pure Java, unit tested |
| Signed tickets | `mobile/src/lib/ticket.ts` + `backend/.../security/TicketVerifier.java` | ECDSA P-256, byte-compatible |
| Offline log + sync | `mobile/src/db/localDb.ts`, `mobile/src/sync/syncService.ts` | Rows marked synced only after the server replies |
| Idempotent merge | `backend/.../service/EventSyncService.java`, `repo/EventStore.java` | `INSERT ... ON CONFLICT DO NOTHING` |
| Heartbeat + LIVE/STALE/UNKNOWN | `WorkerController#heartbeat`, `LotService#availabilityOf` | Thresholds in `application.yml` |
| OSM import | `OsmIngestionService.java` | `POST /api/admin/ingest` |
| Printer abstraction | `mobile/src/printer/TicketPrinter.ts` | Plug in hardware after the survey |

## Run the backend

Requires JDK 17+, Maven, Docker.

```bash
docker compose up -d                 # PostgreSQL + PostGIS
cd backend
mvn test                             # trust engine + ticket signature tests
mvn spring-boot:run                  # API on :8080, Swagger UI at /swagger-ui.html
```

Pair a worker phone with the demo lot (id 4). The `apiKey` is shown once:

```bash
curl -X POST localhost:8080/api/admin/devices \
  -H "X-Admin-Key: dev-admin-key" -H "Content-Type: application/json" \
  -d '{"lotId":4,"workerName":"Ram"}'
```

Import real parking spots from OpenStreetMap (use sparingly, the public Overpass server has fair-use limits):

```bash
curl -X POST "localhost:8080/api/admin/ingest?lat=27.7154&lng=85.3123&radius=1500" -H "X-Admin-Key: dev-admin-key"
```

## Run the mobile app

See `mobile/SETUP.md`.

## Status: what has and has not been verified

Verified in the build sandbox (no network, so no Maven or Expo):
- `TrustEngine` and `TicketVerifier` compiled and executed with 14 passing checks.
- A ticket signed with the same wire format (P-256, SHA-256, raw r||s, uncompressed key) verifies in Java.
- All backend Java type-checks against API stand-ins; all mobile TypeScript type-checks in strict mode against stand-ins.
- Pure mobile logic (hex, fees, payload/QR format, driver labels) executed: 13 passing checks.

**Not yet run: the Spring application against a real database, the Expo app on a phone, and the `@noble/curves` signing call itself.**
Expect small fixes on first run (dependency versions, one or two API details). Test the phone-to-Java signature round trip first.

## Known limitations (good material for the report)

- A phone's occupancy count only includes events from that phone until it syncs; two offline phones do not see each other.
- Worker auth is a device id + API key. Upgrade path: Spring Security + JWT.
- Driver app polls every 20 s. Upgrade path: the `/api/lots/{id}/stream` SSE endpoint already exists.
- Map is Leaflet in a WebView (free, no key). Upgrade path: MapLibre React Native with an Expo dev build.
- Fee rates are placeholders in `mobile/src/config.ts`. Reporter weights are all 1.0 (no reputation yet).
- OpenStreetMap data is ODbL: keep the attribution visible.
