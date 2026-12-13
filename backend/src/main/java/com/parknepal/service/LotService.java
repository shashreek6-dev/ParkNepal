package com.parknepal.service;

import com.parknepal.config.AppProperties;
import com.parknepal.domain.*;
import com.parknepal.repo.CommunityReportRepository;
import com.parknepal.repo.EventStore;
import com.parknepal.repo.ParkingLotRepository;
import com.parknepal.trust.TrustEngine;
import com.parknepal.trust.TrustEngine.Vote;
import com.parknepal.web.Dto.LotView;
import com.parknepal.web.Dto.ReportRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

/** Builds the driver-facing view of a lot: fee label (trust engine) + availability (heartbeat age). */
@Service
public class LotService {
    private final ParkingLotRepository lots;
    private final CommunityReportRepository reports;
    private final EventStore events;
    private final AppProperties props;
    private final TrustEngine engine;

    public LotService(ParkingLotRepository lots, CommunityReportRepository reports, EventStore events, AppProperties props) {
        this.lots = lots; this.reports = reports; this.events = events; this.props = props;
        this.engine = new TrustEngine(props.trust().verifiedConfidence(), props.trust().verifiedMinWeight());
    }

    @Transactional(readOnly = true)
    public List<LotView> nearby(double lat, double lng, double radiusMeters) {
        return lots.findNearby(lat, lng, radiusMeters).stream()
                .map(l -> view(l, Geo.haversineMeters(lat, lng, l.getLat(), l.getLng())))
                .sorted(Comparator.comparing(LotView::distanceMeters))
                .toList();
    }

    @Transactional(readOnly = true)
    public LotView get(long id) {
        return view(find(id), null);
    }

    @Transactional
    public LotView addReport(long lotId, ReportRequest r) {
        ParkingLot lot = find(lotId);
        Instant dayAgo = Instant.now().minus(Duration.ofDays(1));
        if (reports.existsByLotIdAndReporterIdAndCreatedAtAfter(lotId, r.reporterId(), dayAgo)) {
            throw new ResponseStatusException(HttpStatus.TOO_MANY_REQUESTS, "One report per spot per day");
        }
        reports.save(new CommunityReport(lotId, r.reporterId(), r.label(), r.bikePrice(), r.carPrice()));
        return view(lot, null);
    }

    /** Records "worker device is alive" (used by heartbeat and by every sync). */
    @Transactional
    public void touch(long lotId) {
        lots.findById(lotId).ifPresent(l -> l.setLastSeenAt(Instant.now()));
    }

    public AvailabilityState availabilityOf(Instant lastSeen, Instant now) {
        if (lastSeen == null) return AvailabilityState.UNKNOWN;
        long secs = Duration.between(lastSeen, now).getSeconds();
        if (secs < props.availability().liveSeconds()) return AvailabilityState.LIVE;
        if (secs < props.availability().staleMinutes() * 60) return AvailabilityState.STALE;
        return AvailabilityState.UNKNOWN;
    }

    private LotView view(ParkingLot lot, Double distance) {
        Instant now = Instant.now();
        var t = props.trust();

        List<Vote> votes = new ArrayList<>();
        boolean hasOsm = false;
        if ("yes".equalsIgnoreCase(lot.getOsmFee())) {
            votes.add(new Vote(FeeLabel.PAID, t.osmPriorWeight(), now, t.osmHalfLifeDays())); hasOsm = true;
        } else if ("no".equalsIgnoreCase(lot.getOsmFee())) {
            votes.add(new Vote(FeeLabel.FREE, t.osmPriorWeight(), now, t.osmHalfLifeDays())); hasOsm = true;
        }
        List<CommunityReport> reps = reports.findByLotId(lot.getId());
        for (CommunityReport r : reps) votes.add(new Vote(r.getLabel(), 1.0, r.getCreatedAt(), t.halfLifeDays()));
        TrustEngine.Result res = engine.evaluate(votes, now);
        String source = !reps.isEmpty() ? (hasOsm ? "COMMUNITY+OSM" : "COMMUNITY") : (hasOsm ? "OSM" : "NONE");

        AvailabilityState state = AvailabilityState.NOT_TRACKED;
        Long occupied = null, free = null;
        if (lot.isHasWorkers()) {
            state = availabilityOf(lot.getLastSeenAt(), now);
            occupied = events.countOccupied(lot.getId());
            if (lot.getCapacity() != null) free = Math.max(0L, lot.getCapacity() - occupied);
        }
        return new LotView(lot.getId(), lot.getName(), lot.getLat(), lot.getLng(), lot.getCategory(),
                res.label(), res.status(), res.confidence(), source,
                lot.isHasWorkers(), lot.getCapacity(), state, free, occupied, lot.getLastSeenAt(), distance);
    }

    private ParkingLot find(long id) {
        return lots.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Lot not found"));
    }
}
