-- SAMPLE rows so the app shows something on day one. Coordinates are approximate and the
-- fee/capacity values are made up. Replace with real data via POST /api/admin/ingest (OpenStreetMap).
INSERT INTO parking_lots (name, lat, lng, category, osm_fee, capacity, has_workers) VALUES
 ('Sample Lot - New Road',            27.7048, 85.3120, 'PARKING', 'yes', 60, FALSE),
 ('Sample Mall Parking - Durbar Marg', 27.7125, 85.3180, 'MALL',    NULL,  120, FALSE),
 ('Sample Roadside - Thamel',          27.7154, 85.3123, 'PARKING', 'no',  NULL, FALSE),
 ('DEMO Worker-Enabled Lot - Patan',   27.6735, 85.3250, 'PARKING', 'yes', 50, TRUE);
