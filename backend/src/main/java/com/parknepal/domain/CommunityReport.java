package com.parknepal.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "community_reports")
public class CommunityReport {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false) private Long lotId;
    @Column(nullable = false) private String reporterId;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private FeeLabel label;
    private Integer bikePrice;
    private Integer carPrice;
    @Column(nullable = false) private Instant createdAt = Instant.now();

    protected CommunityReport() {}
    public CommunityReport(Long lotId, String reporterId, FeeLabel label, Integer bikePrice, Integer carPrice) {
        this.lotId = lotId; this.reporterId = reporterId; this.label = label; this.bikePrice = bikePrice; this.carPrice = carPrice;
    }
    public Long getLotId() { return lotId; }
    public String getReporterId() { return reporterId; }
    public FeeLabel getLabel() { return label; }
    public Integer getBikePrice() { return bikePrice; }
    public Integer getCarPrice() { return carPrice; }
    public Instant getCreatedAt() { return createdAt; }
}
