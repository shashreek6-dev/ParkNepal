package com.parknepal.trust;

import com.parknepal.domain.FeeLabel;
import com.parknepal.domain.VerificationStatus;

import java.time.Duration;
import java.time.Instant;
import java.util.List;

/**
 * Decides whether a parking spot is FREE or PAID by treating every signal (the OSM tag, each
 * community report) as a weighted vote whose weight decays with age:
 *
 *     score(label) = SUM( weight * 0.5 ^ (ageInDays / halfLifeDays) )
 *
 * The winner needs a large enough share of the total (confidence) AND enough total weight
 * before it is shown as VERIFIED. Otherwise it stays UNVERIFIED.
 */
public class TrustEngine {

    public record Vote(FeeLabel label, double weight, Instant at, double halfLifeDays) {}

    /** label is null when there is no evidence at all, or when FREE and PAID are exactly tied. */
    public record Result(FeeLabel label, VerificationStatus status, double confidence, double totalWeight) {}

    private final double verifiedConfidence;
    private final double verifiedMinWeight;

    public TrustEngine(double verifiedConfidence, double verifiedMinWeight) {
        this.verifiedConfidence = verifiedConfidence;
        this.verifiedMinWeight = verifiedMinWeight;
    }

    public static double decayedWeight(Vote v, Instant now) {
        double ageDays = Math.max(0, Duration.between(v.at(), now).toSeconds() / 86400.0);
        return v.weight() * Math.pow(0.5, ageDays / v.halfLifeDays());
    }

    public Result evaluate(List<Vote> votes, Instant now) {
        double free = 0, paid = 0;
        for (Vote v : votes) {
            double w = decayedWeight(v, now);
            if (v.label() == FeeLabel.FREE) free += w; else paid += w;
        }
        double total = free + paid;
        if (total < 1e-9) return new Result(null, VerificationStatus.UNKNOWN, 0, 0);

        FeeLabel best = free > paid ? FeeLabel.FREE : (paid > free ? FeeLabel.PAID : null);
        double confidence = Math.max(free, paid) / total;
        boolean verified = best != null && confidence >= verifiedConfidence && total >= verifiedMinWeight;
        return new Result(best, verified ? VerificationStatus.VERIFIED : VerificationStatus.UNVERIFIED, confidence, total);
    }
}
