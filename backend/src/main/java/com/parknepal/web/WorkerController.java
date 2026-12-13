package com.parknepal.web;

import com.parknepal.domain.Device;
import com.parknepal.domain.ParkingLot;
import com.parknepal.repo.DeviceRepository;
import com.parknepal.repo.ParkingLotRepository;
import com.parknepal.security.DeviceAuthFilter;
import com.parknepal.security.TicketVerifier;
import com.parknepal.service.EventSyncService;
import com.parknepal.service.LotService;
import com.parknepal.service.SseHub;
import com.parknepal.web.Dto.*;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

/** API used by the worker phones. Every call is authenticated by DeviceAuthFilter. */
@RestController
@RequestMapping("/api/worker")
public class WorkerController {
    private final DeviceRepository devices;
    private final ParkingLotRepository lots;
    private final LotService lotService;
    private final EventSyncService sync;
    private final SseHub hub;

    public WorkerController(DeviceRepository devices, ParkingLotRepository lots, LotService lotService,
                            EventSyncService sync, SseHub hub) {
        this.devices = devices; this.lots = lots; this.lotService = lotService; this.sync = sync; this.hub = hub;
    }

    @GetMapping("/me")
    public MeResponse me(@RequestAttribute(DeviceAuthFilter.ATTR) Device d) {
        ParkingLot lot = lots.findById(d.getLotId()).orElseThrow();
        return new MeResponse(d.getDeviceId(), lot.getId(), lot.getName(), lot.getCapacity(), d.getPublicKeyHex() != null);
    }

    /** "I'm alive" - a tiny request every ~30 s. The server stores last_seen_at. */
    @PostMapping("/heartbeat")
    public ResponseEntity<Void> heartbeat(@RequestAttribute(DeviceAuthFilter.ATTR) Device d) {
        lotService.touch(d.getLotId());
        hub.publishCurrent(d.getLotId());
        return ResponseEntity.noContent().build();
    }

    /** Uploads the phone's offline outbox. Safe to call repeatedly with the same events. */
    @PostMapping("/events/sync")
    public SyncResponse syncEvents(@RequestAttribute(DeviceAuthFilter.ATTR) Device d, @Valid @RequestBody SyncRequest body) {
        return sync.sync(d, body);
    }

    /** Public keys of every phone in this lot, so any phone can verify any ticket while offline. */
    @GetMapping("/keys")
    public List<KeyInfo> keys(@RequestAttribute(DeviceAuthFilter.ATTR) Device d) {
        return devices.findByLotId(d.getLotId()).stream()
                .filter(x -> x.getPublicKeyHex() != null)
                .map(x -> new KeyInfo(x.getDeviceId(), x.getPublicKeyHex()))
                .toList();
    }

    /** The phone uploads its signing public key once. It cannot be replaced afterwards. */
    @PutMapping("/public-key")
    public ResponseEntity<Void> setPublicKey(@RequestAttribute(DeviceAuthFilter.ATTR) Device d,
                                             @Valid @RequestBody PublicKeyRequest body) {
        if (d.getPublicKeyHex() != null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Key already registered");
        try {
            byte[] k = TicketVerifier.fromHex(body.publicKeyHex());
            if (k.length != 65 || k[0] != 0x04) throw new IllegalArgumentException();
        } catch (IllegalArgumentException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Expected an uncompressed P-256 public key (130 hex chars)");
        }
        d.setPublicKeyHex(body.publicKeyHex());
        devices.save(d);
        return ResponseEntity.noContent().build();
    }
}
