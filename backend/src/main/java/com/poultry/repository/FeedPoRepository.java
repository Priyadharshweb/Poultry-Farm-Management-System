package com.poultry.repository;

import com.poultry.entity.FeedPo;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;

public interface FeedPoRepository extends JpaRepository<FeedPo, Long> {
    List<FeedPo> findByPoDateBetween(LocalDate from, LocalDate to, Sort sort);
    boolean existsByPoNumber(String poNumber);
    boolean existsByPoNumberAndPoIdNot(String poNumber, Long poId);
}
