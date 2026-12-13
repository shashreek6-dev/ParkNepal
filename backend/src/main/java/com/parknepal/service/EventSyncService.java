package com.parknepal.service;

import com.parknepal.domain.Device;
import com.parknepal.domain.EventType;
import com.parknepal.repo.DeviceRepository;
import com.parknepal.repo.EventStore;
import com.parknepal.security.TicketVerifier;
import com.parknepal.web.Dto.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** Receives the offline event log from a worker phone, validates it and merges it idempotently. */
@Service
public class EventSyncService {
    private final DeviceRepository devices;
    private final EventStore store;
    private final LotService lotService;
    private final SseHub hub;

    public EventSyncService(DeviceRepository devices, EventStore store, LotService lotService, SseHub hub) {
        this.devices = devices; this.store = store; this.lotService = lotService; this.hub = hub;
    }

    @Transactional
    public SyncResponse sync(Device caller, SyncRequest req) {
        List<String> accepted = new ArrayList<>(), duplicates = new ArrayList<>();
        List<Rejection> rejected = new ArrayList<>();
        Map<String, Device> signers = new HashMap<>();
        long lotId = caller.getLotId();

        for (SyncEvent e : req.events()) {
            try {
                TicketVerifier.Ticket t = TicketVerifier.parse(e.ticketPayload());
                if (t.lotId() != lotId) { rejected.add(new Rejection(e.eventId(), "ticket belongs to another lot")); continue; }
                if (!t.ticketId().equals(e.ticketId())) { rejected.add(new Rejection(e.eventId(), "ticket id mismatch")); continue; }

                // The ticket may have been signed by ANOTHER phone of the same lot (entry on A, exit on B).
                Device signer = signers.computeIfAbsent(t.deviceId(), id -> devices.findById(id).orElse(null));
                if (signer == null || signer.getLotId() != lotId || signer.getPublicKeyHex() == null) {
                    rejected.add(new Rejection(e.eventId(), "unknown ticket signer")); continue;
                }
                if (!TicketVerifier.verify(e.ticketPayload(), e.ticketSignature(), signer.getPublicKeyHex())) {
                    rejected.add(new Rejection(e.eventId(), "invalid signature")); continue;
                }
                EventType type = EventType.valueOf(e.type());
                boolean inserted = store.insertIfAbsent(e.eventId(), lotId, t.ticketId(), type.name(),
                        Instant.ofEpochSecond(e.occurredAt()), caller.getDeviceId(), t.vehicleType());
                (inserted ? accepted : duplicates).add(e.eventId());
            } catch (IllegalArgumentException ex) {
                rejected.add(new Rejection(e.eventId(), "malformed event"));
            }
        }
        lotService.touch(lotId);
        hub.publishCurrent(lotId);
        return new SyncResponse(accepted, duplicates, rejected);
    }
}
