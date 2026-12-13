package com.parknepal.repo;

import com.parknepal.domain.Device;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface DeviceRepository extends JpaRepository<Device, String> {
    List<Device> findByLotId(Long lotId);
}
