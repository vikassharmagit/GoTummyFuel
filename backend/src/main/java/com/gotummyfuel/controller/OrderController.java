package com.gotummyfuel.controller;

import com.gotummyfuel.dto.OrderRequest;
import com.gotummyfuel.dto.OrderQuantityRequest;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.service.OrderService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @PostMapping
    public ResponseEntity<Order> addOrder(@RequestBody OrderRequest request) {
        return ResponseEntity.ok(orderService.addOrder(request));
    }

    @PutMapping("/{orderId}/quantity")
    public ResponseEntity<Order> updateQuantity(@PathVariable Long orderId, @RequestBody OrderQuantityRequest request) {
        return ResponseEntity.ok(orderService.updateQuantity(orderId, request));
    }

    @GetMapping("/table/{tableNumber}")
    public ResponseEntity<List<Order>> getOrdersForTable(@PathVariable Integer tableNumber) {
        return ResponseEntity.ok(orderService.getOpenOrdersForTable(tableNumber));
    }

    @GetMapping("/table/{tableNumber}/history")
    public ResponseEntity<List<Order>> getPaidOrderHistory(@PathVariable Integer tableNumber) {
        return ResponseEntity.ok(orderService.getPaidOrdersForTable(tableNumber));
    }

    @GetMapping("/table/{tableNumber}/bill")
    public ResponseEntity<Map<String, Object>> getBill(@PathVariable Integer tableNumber) {
        List<Order> orders = orderService.getOpenOrdersForTable(tableNumber);
        BigDecimal total = orders.stream()
                .map(o -> o.getPriceAtOrder().multiply(BigDecimal.valueOf(o.getQuantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        Map<String, Object> response = new HashMap<>();
        response.put("orders", orders);
        response.put("total", total);
        response.put("tableNumber", tableNumber);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/table/{tableNumber}/pay")
    public ResponseEntity<List<Order>> payTable(
            @PathVariable Integer tableNumber,
            @RequestBody PayTableRequest request
    ) {
        return ResponseEntity.ok(orderService.payTable(
                tableNumber,
                request.paymentMethod(),
                request.customerName(),
                request.customerMobile()
        ));
    }

    public record PayTableRequest(
            Order.PaymentMethod paymentMethod,
            String customerName,
            String customerMobile
    ) {}

    @DeleteMapping("/{orderId}")
    public ResponseEntity<Map<String, String>> deleteOrder(@PathVariable Long orderId) {
        orderService.deleteOrder(orderId);
        Map<String, String> response = new HashMap<>();
        response.put("message", "Order deleted");
        return ResponseEntity.ok(response);
    }
}
