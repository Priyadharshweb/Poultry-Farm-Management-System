package com.poultry.repository;

import com.poultry.entity.Flock;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface FlockRepository extends JpaRepository<Flock, Long> {

    /** SELECT ... FOR UPDATE: serialises concurrent bird-count changes on one flock. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select f from Flock f where f.flockId = :id")
    Optional<Flock> findByIdForUpdate(@Param("id") Long id);

    boolean existsByFlockCode(String flockCode);
    boolean existsByFlockCodeAndFlockIdNot(String flockCode, Long flockId);
    boolean existsByShed_ShedIdAndStatus(Long shedId, String status);
    boolean existsByShed_ShedIdAndStatusAndFlockIdNot(Long shedId, String status, Long flockId);
    Optional<Flock> findByShed_ShedIdAndStatus(Long shedId, String status);
}
