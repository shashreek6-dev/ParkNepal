package com.parknepal.domain;

import jakarta.persistence.*;
import java.time.Instant;

/** One worker phone. The API key is stored only as a SHA-256 hash. */
@Entity
@Table(name = "devices")
public class Device {
    @Id private String deviceId;
    @Column(nullable = false) private Long lotId;
    @Column(nullable = false) private String workerName;
    @Column(nullable = false) private String apiKeyHash;
    private String publicKeyHex;
    @Column(nullable = false) private Instant createdAt = Instant.now();

    protected Device() {}
    public Device(String deviceId, Long lotId, String workerName, String apiKeyHash) {
        this.deviceId = deviceId; this.lotId = lotId; this.workerName = workerName; this.apiKeyHash = apiKeyHash;
    }
    public String getDeviceId() { return deviceId; }
    public Long getLotId() { return lotId; }
    public String getWorkerName() { return workerName; }
    public String getApiKeyHash() { return apiKeyHash; }
    public String getPublicKeyHex() { return publicKeyHex; }
    public void setPublicKeyHex(String v) { publicKeyHex = v; }
}
