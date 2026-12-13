package com.parknepal.repo;

import com.parknepal.domain.CommunityReport;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;

public interface CommunityReportRepository extends JpaRepository<CommunityReport, Long> {
    List<CommunityReport> findByLotId(Long lotId);
    boolean existsByLotIdAndReporterIdAndCreatedAtAfter(Long lotId, String reporterId, Instant after);
}
