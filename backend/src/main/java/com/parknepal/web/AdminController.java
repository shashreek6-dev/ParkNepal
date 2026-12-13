package com.parknepal.web;

import com.parknepal.config.AppProperties;
import com.parknepal.domain.Device;
import com.parknepal.domain.ParkingLot;
import com.parknepal.repo.DeviceRepository;
import com.parknepal.repo.ParkingLotRepository;
import com.parknepal.security.DeviceAuthFilter;
import com.parknepal.security.TicketVerifier;
import com.parknepal.service.OsmIngestionService;
import com.parknepal.web.Dto.DeviceCreateRequest;
import com.parknepal.web.Dto.DeviceCreateResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Map;

/** Back-office endpoints, protected by the X-Admin-Key header (set ADMIN_KEY in the environment). */
@RestController
@RequestMapping("/api/admin")
public class AdminController {
    private static final SecureRandom RANDOM = new SecureRandom();
    private final AppProperties props;
    private final DeviceRepository devices;
    private final ParkingLotRepository lots;
    private final OsmIngestionService ingestion;

    public AdminController(AppProperties props, DeviceRepository devices, ParkingLotRepository lots, OsmIngestionService ingestion) {
        this.props = props; this.devices = devices; this.lots = lots; this.ingestion = ingestion;
    }

    /** Creates a worker phone credential. The apiKey is shown ONCE - only its hash is stored. */
    @PostMapping("/devices")
    public DeviceCreateResponse createDevice(@RequestHeader(value = "X-Admin-Key", required = false) String adminKey,
                                             @Valid @RequestBody DeviceCreateRequest body) {
        requireAdmin(adminKey);
        ParkingLot lot = lots.findById(body.lotId()).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found"));
        String deviceId = "dev-" + randomHex(4);
        String apiKey = randomHex(24);
        devices.save(new Device(deviceId, lot.getId(), body.workerName(), DeviceAuthFilter.sha256Hex(apiKey)));
        lot.setHasWorkers(true);
        lots.save(lot);
        return new DeviceCreateResponse(deviceId, apiKey, lot.getId());
    }

    /** Pulls parking features around a point from OpenStreetMap (Overpass) into our database. */
    @PostMapping("/ingest")
    public Map<String, Object> ingest(@RequestHeader(value = "X-Admin-Key", required = false) String adminKey,
                                      @RequestParam double lat, @RequestParam double lng,
                                      @RequestParam(defaultValue = "1500") int radius) throws Exception {
        requireAdmin(adminKey);
        int n = ingestion.ingest(lat, lng, Math.min(radius, 5000));
        return Map.of("imported", n);
    }

    private void requireAdmin(String key) {
        boolean ok = key != null && MessageDigest.isEqual(
                key.getBytes(StandardCharsets.UTF_8), props.adminKey().getBytes(StandardCharsets.UTF_8));
        if (!ok) throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Bad admin key");
    }

    private static String randomHex(int bytes) {
        byte[] b = new byte[bytes];
        RANDOM.nextBytes(b);
        return TicketVerifier.toHex(b);
    }
}
