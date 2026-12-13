package com.parknepal.web;

import com.parknepal.domain.AvailabilityState;
import com.parknepal.domain.FeeLabel;
import com.parknepal.domain.VerificationStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

/** Request/response shapes of the REST API. */
public final class Dto {
    private Dto() {}

    /** What the driver app sees for one parking spot. */
    public record LotView(Long id, String name, double lat, double lng, String category,
                          FeeLabel feeLabel, VerificationStatus verification, double confidence, String feeSource,
                          boolean hasWorkers, Integer capacity,
                          AvailabilityState availability, Long freeSpaces, Long occupied,
                          Instant lastSeenAt, Double distanceMeters) {}

    public record ReportRequest(@NotBlank String reporterId, @NotNull FeeLabel label,
                                Integer bikePrice, Integer carPrice) {}

    public record SyncEvent(@NotBlank String eventId, @NotBlank String ticketId, @NotBlank String type,
                            long occurredAt, @NotBlank String ticketPayload, @NotBlank String ticketSignature) {}
    public record SyncRequest(@NotNull @Size(max = 500) List<@Valid SyncEvent> events) {}
    public record Rejection(String eventId, String reason) {}
    public record SyncResponse(List<String> acceptedIds, List<String> duplicateIds, List<Rejection> rejected) {}

    public record DeviceCreateRequest(@NotNull Long lotId, @NotBlank String workerName) {}
    public record DeviceCreateResponse(String deviceId, String apiKey, Long lotId) {}
    public record PublicKeyRequest(@NotBlank String publicKeyHex) {}
    public record KeyInfo(String deviceId, String publicKeyHex) {}
    public record MeResponse(String deviceId, Long lotId, String lotName, Integer capacity, boolean hasPublicKey) {}
}
