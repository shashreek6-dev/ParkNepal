package com.parknepal.service;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/** Re-pushes lot state every 15 s so drivers see LIVE -> STALE -> UNKNOWN even when no events arrive. */
@Component
public class LiveStatusScheduler {
    private final SseHub hub;

    public LiveStatusScheduler(SseHub hub) { this.hub = hub; }

    @Scheduled(fixedDelay = 15000)
    public void tick() {
        for (Long id : hub.activeLotIds()) hub.publishCurrent(id);
    }
}
