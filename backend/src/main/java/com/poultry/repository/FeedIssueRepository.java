package com.poultry.repository;

import com.poultry.entity.FeedIssue;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface FeedIssueRepository extends JpaRepository<FeedIssue, Long> {
    List<FeedIssue> findByIssueDateBetween(LocalDate from, LocalDate to, Sort sort);
    List<FeedIssue> findByFlock_FlockIdAndIssueDateBetween(Long flockId, LocalDate from, LocalDate to, Sort sort);
    boolean existsByFlock_FlockIdAndFeedType_FeedTypeIdAndIssueDate(Long flockId, Long feedTypeId, LocalDate date);
    boolean existsByFlock_FlockIdAndFeedType_FeedTypeIdAndIssueDateAndIssueIdNot(Long flockId, Long feedTypeId,
                                                                                LocalDate date, Long issueId);
}
