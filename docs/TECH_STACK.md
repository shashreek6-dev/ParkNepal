# Complete tech stack

| Layer | Choice | Why |
|---|---|---|
| Mobile apps (driver + worker) | React Native with Expo, TypeScript | One codebase for iOS and Android; keeps the React skills planned from the start |
| Local (offline) storage | SQLite via `expo-sqlite` | The worker's append-only event log works with no internet |
| Secrets on the phone | `expo-secure-store` (Keychain / Keystore) | Holds the private signing key and device credentials |
| Ticket crypto | `@noble/curves` (ECDSA P-256) + `@noble/hashes` | Open source, pure JS, runs in React Native |
| QR | `react-native-qrcode-svg` (generate), `expo-camera` (scan) | Open source |
| Map | Leaflet + OpenStreetMap tiles in a `react-native-webview` | Free, no API key; MapLibre RN is the native upgrade |
| Location | `expo-location` | "Near me" |
| Backend | Java 17, Spring Boot 3 (Web, Data JPA, Validation) | Chosen language; strong typing for the parts that must be exact |
| ORM | Hibernate via Spring Data JPA | Lots, devices, reports |
| Hand-written SQL | `JdbcTemplate` + native PostGIS queries | Event log (idempotent insert, derived occupancy) and "near me" search |
| Database | PostgreSQL 16 + PostGIS | Spatial index for nearby search |
| Migrations | Flyway | Versioned schema |
| Live updates | Server-Sent Events (Spring `SseEmitter`) | Plain HTTP, no extra protocol |
| API docs | springdoc-openapi (Swagger UI) | Self-documenting API |
| Parking data | OpenStreetMap via Overpass API | Open data (ODbL); no billing card needed |
| Tests | JUnit 5 (backend); Jest or Vitest can be added for mobile | Trust engine and signatures are unit tested |
| Dev tooling | VS Code, IntelliJ IDEA, Git + GitHub, Trello, Docker, Postman | Supervisors added as collaborators |

## Decisions recorded for the report

| Decision | Reason |
|---|---|
| No PWA (supervisor meeting 5) | Native iOS and Android UI needed; PWA capabilities are more limited |
| React Native instead of Flutter or native Kotlin/Swift | Reuses React; one codebase for both platforms |
| OpenStreetMap instead of Google Maps | Open source, no international billing card, data may be stored (ODbL) |
| Java backend instead of Supabase / Node | Chosen language; the trust engine and sync logic are the project's own engineering |
| Event log instead of a stored counter | Offline phones can merge events safely; counts are derived |
| Heartbeat timestamp instead of socket state | Survives restarts; gives an exact "offline for N minutes" |
