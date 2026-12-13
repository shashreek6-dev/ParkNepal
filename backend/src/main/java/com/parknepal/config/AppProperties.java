package com.parknepal.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed view of the "parknepal.*" block in application.yml. */
@ConfigurationProperties(prefix = "parknepal")
public record AppProperties(String adminKey, Availability availability, Trust trust) {
    public record Availability(long liveSeconds, long staleMinutes) {}
    public record Trust(double halfLifeDays, double osmPriorWeight, double osmHalfLifeDays,
                        double verifiedConfidence, double verifiedMinWeight) {}
}
