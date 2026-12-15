package com.gotummyfuel.repository;

import com.gotummyfuel.entity.DailyClosing;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.Optional;

public interface DailyClosingRepository extends JpaRepository<DailyClosing, Long> {
    Optional<DailyClosing> findByBusinessDate(LocalDate businessDate);
    Optional<DailyClosing> findByBusinessDateAndActiveTrue(LocalDate businessDate);
}
