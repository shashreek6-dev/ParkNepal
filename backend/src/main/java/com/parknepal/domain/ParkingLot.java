package com.parknepal.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "parking_lots")
public class ParkingLot {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private String osmId;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private double lat;
    @Column(nullable = false) private double lng;
    @Column(nullable = false) private String category = "PARKING";
    private String osmFee;
    private Integer capacity;
    @Column(nullable = false) private boolean hasWorkers;
    private Instant lastSeenAt;

    public Long getId() { return id; }
    public String getOsmId() { return osmId; }
    public void setOsmId(String v) { osmId = v; }
    public String getName() { return name; }
    public void setName(String v) { name = v; }
    public double getLat() { return lat; }
    public void setLat(double v) { lat = v; }
    public double getLng() { return lng; }
    public void setLng(double v) { lng = v; }
    public String getCategory() { return category; }
    public void setCategory(String v) { category = v; }
    public String getOsmFee() { return osmFee; }
    public void setOsmFee(String v) { osmFee = v; }
    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer v) { capacity = v; }
    public boolean isHasWorkers() { return hasWorkers; }
    public void setHasWorkers(boolean v) { hasWorkers = v; }
    public Instant getLastSeenAt() { return lastSeenAt; }
    public void setLastSeenAt(Instant v) { lastSeenAt = v; }
}
