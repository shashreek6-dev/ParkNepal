package com.parknepal.repo;

import com.parknepal.domain.ParkingLot;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ParkingLotRepository extends JpaRepository<ParkingLot, Long> {

    Optional<ParkingLot> findByOsmId(String osmId);

    /** Hand-written PostGIS query (GiST-indexed) - this is the "parking near me" search. */
    @Query(nativeQuery = true, value = """
        SELECT l.id, l.osm_id, l.name, l.lat, l.lng, l.category, l.osm_fee, l.capacity, l.has_workers, l.last_seen_at
        FROM parking_lots l
        WHERE ST_DWithin(CAST(l.geom AS geography),
                         CAST(ST_SetSRID(ST_MakePoint(:lng, :lat), 4326) AS geography),
                         :radius)
        """)
    List<ParkingLot> findNearby(@Param("lat") double lat, @Param("lng") double lng, @Param("radius") double radiusMeters);
}
