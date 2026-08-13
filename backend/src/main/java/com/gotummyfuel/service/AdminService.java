package com.gotummyfuel.service;

import com.gotummyfuel.dto.AdminSummaryResponse;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class AdminService {

    @Autowired
    private OrderRepository orderRepository;

    public AdminSummaryResponse getDailySummary() {
        LocalDateTime startOfDay = LocalDate.now().atStartOfDay();
        LocalDateTime endOfDay = LocalDate.now().atTime(LocalTime.MAX);
        List<Order> todayOrders = orderRepository.findOrdersBetween(startOfDay, endOfDay);

        // Total revenue from paid orders
        BigDecimal totalRevenue = todayOrders.stream()
                .filter(o -> o.getStatus() == Order.OrderStatus.PAID)
                .map(o -> o.getPriceAtOrder().multiply(BigDecimal.valueOf(o.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Items sold aggregation (paid orders only)
        Map<String, Integer> itemsSold = new HashMap<>();
        todayOrders.stream()
                .filter(o -> o.getStatus() == Order.OrderStatus.PAID)
                .forEach(o -> itemsSold.merge(
                        o.getMenuItem().getName(),
                        o.getQuantity(),
                        Integer::sum
                ));

        // Recent orders summary
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("dd MMM HH:mm");
        List<AdminSummaryResponse.OrderSummary> recentOrders = todayOrders.stream()
                .map(o -> new AdminSummaryResponse.OrderSummary(
                        o.getId(),
                        o.getTableNumber(),
                        o.getMenuItem().getName(),
                        o.getQuantity(),
                        o.getPriceAtOrder(),
                        o.getStatus().name(),
                        o.getTimestamp().format(formatter)
                ))
                .collect(Collectors.toList());

        return new AdminSummaryResponse(
                totalRevenue,
                (long) todayOrders.size(),
                itemsSold,
                recentOrders
        );
    }

    public List<Order> getAllOrders() {
        return orderRepository.findAll();
    }
}
