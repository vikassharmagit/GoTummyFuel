package com.gotummyfuel.repository;

import com.gotummyfuel.entity.OrderRefund;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface OrderRefundRepository extends JpaRepository<OrderRefund, Long> {
    List<OrderRefund> findByRefundedAtBetweenOrderByRefundedAtDesc(LocalDateTime start, LocalDateTime end);
    List<OrderRefund> findByOrderId(Long orderId);
}
