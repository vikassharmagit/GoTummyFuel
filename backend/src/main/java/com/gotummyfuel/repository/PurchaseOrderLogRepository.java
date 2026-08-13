package com.gotummyfuel.repository;

import com.gotummyfuel.entity.PurchaseOrderLog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseOrderLogRepository extends JpaRepository<PurchaseOrderLog, Long> {
    List<PurchaseOrderLog> findAllByOrderByOrderTimestampDesc();
}
