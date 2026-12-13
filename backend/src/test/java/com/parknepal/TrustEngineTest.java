package com.parknepal;

import com.parknepal.domain.FeeLabel;
import com.parknepal.domain.VerificationStatus;
import com.parknepal.trust.TrustEngine;
import com.parknepal.trust.TrustEngine.Vote;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class TrustEngineTest {
    private final Instant now = Instant.parse("2026-12-05T00:00:00Z");
    private final TrustEngine engine = new TrustEngine(0.7, 2.0);

    private Vote vote(FeeLabel l, long ageSeconds) { return new Vote(l, 1.0, now.minusSeconds(ageSeconds), 30); }

    @Test void noVotesIsUnknown() {
        assertEquals(VerificationStatus.UNKNOWN, engine.evaluate(List.of(), now).status());
    }

    @Test void osmTagAloneIsNeverVerified() {
        var r = engine.evaluate(List.of(new Vote(FeeLabel.PAID, 1.0, now, 100000)), now);
        assertEquals(FeeLabel.PAID, r.label());
        assertEquals(VerificationStatus.UNVERIFIED, r.status());
    }

    @Test void threeFreshAgreeingReportsVerify() {
        var r = engine.evaluate(List.of(vote(FeeLabel.FREE, 3600), vote(FeeLabel.FREE, 3600), vote(FeeLabel.FREE, 3600)), now);
        assertEquals(FeeLabel.FREE, r.label());
        assertEquals(VerificationStatus.VERIFIED, r.status());
    }

    @Test void conflictingReportsStayUnverified() {
        List<Vote> v = new ArrayList<>();
        for (int i = 0; i < 3; i++) v.add(vote(FeeLabel.FREE, 3600));
        for (int i = 0; i < 2; i++) v.add(vote(FeeLabel.PAID, 0));
        var r = engine.evaluate(v, now);                 // 60% < 70% confidence
        assertEquals(VerificationStatus.UNVERIFIED, r.status());
    }

    @Test void oldReportsLoseWeight() {
        long fourMonths = 120L * 86400;
        var r = engine.evaluate(List.of(vote(FeeLabel.FREE, fourMonths), vote(FeeLabel.FREE, fourMonths), vote(FeeLabel.FREE, fourMonths)), now);
        assertEquals(VerificationStatus.UNVERIFIED, r.status());
        assertTrue(r.totalWeight() < 0.3);
    }

    @Test void freshReportsOutvoteStaleOnes() {
        long fourMonths = 120L * 86400;
        var r = engine.evaluate(List.of(vote(FeeLabel.FREE, fourMonths), vote(FeeLabel.FREE, fourMonths), vote(FeeLabel.FREE, fourMonths),
                                        vote(FeeLabel.PAID, 0), vote(FeeLabel.PAID, 0)), now);
        assertEquals(FeeLabel.PAID, r.label());
    }

    @Test void exactTieHasNoLabel() {
        assertNull(engine.evaluate(List.of(vote(FeeLabel.FREE, 0), vote(FeeLabel.PAID, 0)), now).label());
    }
}
