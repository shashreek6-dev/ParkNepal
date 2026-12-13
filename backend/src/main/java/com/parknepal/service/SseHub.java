package com.parknepal.service;

import com.parknepal.web.Dto.LotView;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.stream.Collectors;

/** Keeps the open driver connections (Server-Sent Events) per lot and pushes fresh state to them. */
@Component
public class SseHub {
    private final Map<Long, List<SseEmitter>> emitters = new ConcurrentHashMap<>();
    private final LotService lotService;

    public SseHub(LotService lotService) { this.lotService = lotService; }

    public SseEmitter subscribe(long lotId) {
        SseEmitter em = new SseEmitter(30L * 60 * 1000);   // client reconnects after 30 min
        emitters.computeIfAbsent(lotId, k -> new CopyOnWriteArrayList<>()).add(em);
        Runnable cleanup = () -> remove(lotId, em);
        em.onCompletion(cleanup);
        em.onTimeout(cleanup);
        em.onError(ex -> cleanup.run());
        send(lotId, em, lotService.get(lotId));
        return em;
    }

    /** Pushes the lot's current state to everyone watching it (no-op if nobody is). */
    public void publishCurrent(long lotId) {
        List<SseEmitter> list = emitters.get(lotId);
        if (list == null || list.isEmpty()) return;
        LotView view = lotService.get(lotId);
        for (SseEmitter em : list) send(lotId, em, view);
    }

    public Set<Long> activeLotIds() {
        return emitters.entrySet().stream().filter(e -> !e.getValue().isEmpty()).map(Map.Entry::getKey).collect(Collectors.toSet());
    }

    private void send(long lotId, SseEmitter em, LotView view) {
        try {
            em.send(SseEmitter.event().name("lot").data(view, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException ex) {
            remove(lotId, em);
        }
    }

    private void remove(long lotId, SseEmitter em) {
        List<SseEmitter> list = emitters.get(lotId);
        if (list != null) list.remove(em);
    }
}
