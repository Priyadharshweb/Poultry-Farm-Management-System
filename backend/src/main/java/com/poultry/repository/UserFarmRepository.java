package com.poultry.repository;

import com.poultry.entity.UserFarm;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

/**
 * Deliberately extends Repository (not JpaRepository): no save()/delete() is exposed. Ownership rows are only
 * created by insertOwner(), a plain INSERT that fails with a unique-key error if the farm already has an owner.
 */
public interface UserFarmRepository extends Repository<UserFarm, Long> {

    @Query("select uf.farmId from UserFarm uf where uf.userId = :userId")
    List<Long> findFarmIdsByUserId(@Param("userId") Long userId);

    @Query("select uf.userId from UserFarm uf where uf.farmId = :farmId")
    Optional<Long> findOwnerId(@Param("farmId") Long farmId);

    @Query("select uf from UserFarm uf")
    List<UserFarm> findAllLinks();

    long countByUserId(Long userId);

    @Modifying
    @Query(value = "INSERT INTO user_farms (farm_id, user_id) VALUES (:farmId, :userId)", nativeQuery = true)
    int insertOwner(@Param("farmId") Long farmId, @Param("userId") Long userId);

    /** The farm's ownership row, locked (SELECT ... FOR UPDATE) until the surrounding transaction ends. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select uf from UserFarm uf where uf.farmId = :farmId")
    Optional<UserFarm> lockByFarmId(@Param("farmId") Long farmId);

    /**
     * Moves the farm from one owner to another. The farm_id primary key means this changes the ONE existing row;
     * a second owner can never appear. Returns 1 if the farm still belonged to fromUserId, otherwise 0.
     */
    @Modifying
    @Query(value = "UPDATE user_farms SET user_id = :toUserId WHERE farm_id = :farmId AND user_id = :fromUserId",
            nativeQuery = true)
    int transferOwner(@Param("farmId") Long farmId, @Param("fromUserId") Long fromUserId,
                      @Param("toUserId") Long toUserId);
}
