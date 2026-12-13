package com.parknepal.web;

import com.parknepal.service.LotService;
import com.parknepal.service.SseHub;
import com.parknepal.web.Dto.LotView;
import com.parknepal.web.Dto.ReportRequest;
import jakarta.validation.Valid;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;

/** Public, read-mostly API used by the driver app. No login needed. */
@RestController
@RequestMapping("/api/lots")
public class LotController {
    private final LotService lots;
    private final SseHub hub;

    public LotController(LotService lots, SseHub hub) { this.lots = lots; this.hub = hub; }

    @GetMapping("/nearby")
    public List<LotView> nearby(@RequestParam double lat, @RequestParam double lng,
                                @RequestParam(defaultValue = "1500") double radius) {
        return lots.nearby(lat, lng, Math.min(radius, 10_000));
    }

    @GetMapping("/{id}")
    public LotView get(@PathVariable long id) { return lots.get(id); }

    /** A driver says "this spot is free / paid". Feeds the trust engine. */
    @PostMapping("/{id}/reports")
    public LotView report(@PathVariable long id, @Valid @RequestBody ReportRequest body) {
        LotView view = lots.addReport(id, body);
        hub.publishCurrent(id);
        return view;
    }

    /** Live updates (Server-Sent Events): the driver app listens here for count/status changes. */
    @GetMapping(path = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream(@PathVariable long id) { return hub.subscribe(id); }
}
