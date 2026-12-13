package com.parknepal.repo;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.sql.Timestamp;
import java.time.Instant;

/** The append-only entry/exit log. Plain SQL on purpose: this is the part that must be exact. */
@Repository
public class EventStore {
    private final JdbcTemplate jdbc;

    public EventStore(JdbcTemplate jdbc) { this.jdbc = jdbc; }

    /**
     * Idempotent insert. Returns false when the row was ignored because the same event_id was
     * already stored (a retry) or the ticket already has this entry/exit (a double scan).
     */
    public boolean insertIfAbsent(String eventId, long lotId, String ticketId, String type,
                                  Instant occurredAt, String deviceId, String vehicleType) {
        int rows = jdbc.update("""
            INSERT INTO parking_events (event_id, lot_id, ticket_id, type, occurred_at, device_id, vehicle_type)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT DO NOTHING
            """, eventId, lotId, ticketId, type, Timestamp.from(occurredAt), deviceId, vehicleType);
        return rows == 1;
    }

    /**
     * Vehicles currently inside = tickets that have NO exit event. Because it is derived from the
     * log, events that arrive late or out of order (an exit before its entry) still count correctly.
     */
    public long countOccupied(long lotId) {
        Long n = jdbc.queryForObject("""
            SELECT COUNT(*) FROM (
              SELECT ticket_id FROM parking_events WHERE lot_id = ?
              GROUP BY ticket_id
              HAVING SUM(CASE WHEN type = 'EXIT' THEN 1 ELSE 0 END) = 0
            ) t
            """, Long.class, lotId);
        return n == null ? 0 : n;
    }
}
