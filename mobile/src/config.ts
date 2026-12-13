// ---- EDIT THESE ----
// While testing on a real phone, "localhost" means the phone itself. Use your computer's LAN IP.
export const API_BASE_URL = 'http://192.168.1.10:8080';
export const DEFAULT_CENTER = { lat: 27.7172, lng: 85.324 };   // Kathmandu, used if location permission is denied

export const HEARTBEAT_MS = 30_000;     // worker phone -> "I'm alive"
export const POLL_MS = 20_000;          // driver app refresh (swap for SSE later, see README)
export const SYNC_BATCH = 200;          // events per upload request

// PLACEHOLDER tariff (Rs per started hour). Real rates differ per lot: load them from the server later.
export const RATES = { BIKE: 20, CAR: 40 } as const;
export const GRACE_MINUTES = 10;
export const USE_MOCK_DATA = true;