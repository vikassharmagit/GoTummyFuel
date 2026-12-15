package com.gotummyfuel.repository;

import com.gotummyfuel.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByTableNumberAndStatus(Integer tableNumber, Order.OrderStatus status);
    List<Order> findByTableNumber(Integer tableNumber);
    List<Order> findByStatus(Order.OrderStatus status);
    Optional<Order> findByTableNumberAndMenuItemIdAndStatus(Integer tableNumber, Long menuItemId, Order.OrderStatus status);
    boolean existsByTableNumber(Integer tableNumber);
    boolean existsByTableNumberAndStatus(Integer tableNumber, Order.OrderStatus status);

    List<Order> findByStatusAndPaidAtBetween(Order.OrderStatus status, LocalDateTime start, LocalDateTime end);

    @Query("SELECT o FROM Order o WHERE o.timestamp >= :startOfDay AND o.timestamp <= :endOfDay")
    List<Order> findOrdersBetween(LocalDateTime startOfDay, LocalDateTime endOfDay);
}
