CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE parking_lots (
  id           BIGSERIAL PRIMARY KEY,
  osm_id       VARCHAR(40) UNIQUE,
  name         VARCHAR(200) NOT NULL,
  lat          DOUBLE PRECISION NOT NULL,
  lng          DOUBLE PRECISION NOT NULL,
  category     VARCHAR(20) NOT NULL DEFAULT 'PARKING',   -- PARKING | MALL | MARKET
  osm_fee      VARCHAR(10),                               -- raw OSM tag: yes / no / null
  capacity     INTEGER,
  has_workers  BOOLEAN NOT NULL DEFAULT FALSE,
  last_seen_at TIMESTAMPTZ,                               -- last heartbeat or sync from a worker device
  geom         geometry(Point, 4326)
               GENERATED ALWAYS AS (ST_SetSRID(ST_MakePoint(lng, lat), 4326)) STORED
);
CREATE INDEX idx_parking_lots_geom ON parking_lots USING GIST (geom);

CREATE TABLE devices (
  device_id      VARCHAR(40) PRIMARY KEY,
  lot_id         BIGINT NOT NULL REFERENCES parking_lots(id),
  worker_name    VARCHAR(100) NOT NULL,
  api_key_hash   VARCHAR(64) NOT NULL,
  public_key_hex VARCHAR(130),                            -- uncompressed P-256 point, set once by the phone
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Append-only event log. Occupancy is DERIVED from this, never stored as a counter.
CREATE TABLE parking_events (
  event_id     VARCHAR(40) PRIMARY KEY,                   -- generated on the phone => safe to re-send
  lot_id       BIGINT NOT NULL REFERENCES parking_lots(id),
  ticket_id    VARCHAR(40) NOT NULL,
  type         VARCHAR(5) NOT NULL CHECK (type IN ('ENTRY', 'EXIT')),
  occurred_at  TIMESTAMPTZ NOT NULL,
  device_id    VARCHAR(40) NOT NULL,
  vehicle_type VARCHAR(10),
  received_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
-- A ticket can have at most one ENTRY and one EXIT: double scans become harmless no-ops.
CREATE UNIQUE INDEX ux_events_ticket_type ON parking_events (lot_id, ticket_id, type);

CREATE TABLE community_reports (
  id          BIGSERIAL PRIMARY KEY,
  lot_id      BIGINT NOT NULL REFERENCES parking_lots(id),
  reporter_id VARCHAR(64) NOT NULL,
  label       VARCHAR(10) NOT NULL CHECK (label IN ('FREE', 'PAID')),
  bike_price  INTEGER,
  car_price   INTEGER,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_reports_lot ON community_reports (lot_id);
