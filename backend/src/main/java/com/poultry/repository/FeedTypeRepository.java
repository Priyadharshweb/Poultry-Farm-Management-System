package com.poultry.repository;

import com.poultry.entity.FeedType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeedTypeRepository extends JpaRepository<FeedType, Long> {
    boolean existsByFeedCode(String feedCode);
    boolean existsByFeedCodeAndFeedTypeIdNot(String feedCode, Long feedTypeId);
}
