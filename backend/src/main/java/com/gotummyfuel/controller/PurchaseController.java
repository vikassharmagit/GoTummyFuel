package com.gotummyfuel.controller;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gotummyfuel.entity.PurchaseItem;
import com.gotummyfuel.entity.PurchaseOrderLog;
import com.gotummyfuel.repository.PurchaseItemRepository;
import com.gotummyfuel.repository.PurchaseOrderLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/purchases")
public class PurchaseController {

    @Autowired
    private PurchaseItemRepository purchaseItemRepository;

    @Autowired
    private PurchaseOrderLogRepository purchaseOrderLogRepository;

    @Autowired
    private ObjectMapper objectMapper;

    @GetMapping("/items")
    public ResponseEntity<List<PurchaseItem>> getItems(@RequestParam(required = false) String category) {
        if (category != null && !category.isEmpty() && !category.equalsIgnoreCase("All")) {
            return ResponseEntity.ok(purchaseItemRepository.findByCategoryAndActiveTrue(category));
        }
        return ResponseEntity.ok(purchaseItemRepository.findByActiveTrue());
    }

    @PostMapping("/items")
    public ResponseEntity<PurchaseItem> addItem(@RequestBody PurchaseItem item) {
        if (item == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Purchase item is required");
        }
        if (item.getName() == null || item.getName().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Item name is required");
        }
        if (item.getCategory() == null || item.getCategory().trim().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category is required");
        }
        if (item.getStockQuantity() == null) item.setStockQuantity(0);
        if (item.getLowStockThreshold() == null) item.setLowStockThreshold(10);
        if (item.getActive() == null) item.setActive(true);
        item.setStockQuantity(Math.max(0, item.getStockQuantity()));
        item.setLowStockThreshold(Math.max(1, item.getLowStockThreshold()));
        PurchaseItem saved = purchaseItemRepository.save(item);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/items/{id}/stock")
    public ResponseEntity<PurchaseItem> updateStock(@PathVariable Long id, @RequestBody Map<String, Integer> payload) {
        Optional<PurchaseItem> opt = purchaseItemRepository.findById(id);
        if (opt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        PurchaseItem item = opt.get();
        Integer delta = payload.getOrDefault("delta", 0);
        Integer absolute = payload.get("stockQuantity");
        int currentStock = item.getStockQuantity() == null ? 0 : item.getStockQuantity();
        if (absolute != null) {
            item.setStockQuantity(Math.max(0, absolute));
        } else {
            item.setStockQuantity(Math.max(0, currentStock + delta));
        }
        return ResponseEntity.ok(purchaseItemRepository.save(item));
    }

    @DeleteMapping("/items/{id}")
    public ResponseEntity<Void> deleteItem(@PathVariable Long id) {
        if (purchaseItemRepository.existsById(id)) {
            purchaseItemRepository.deleteById(id);
            return ResponseEntity.ok().build();
        }
        return ResponseEntity.notFound().build();
    }

    @DeleteMapping("/items/clear-all")
    public ResponseEntity<Void> clearAllItems() {
        purchaseItemRepository.deleteAll();
        return ResponseEntity.ok().build();
    }

    public static class PurchaseOrderRequest {
        public String vendorName;
        public String paymentMethod;
        public List<OrderItem> items;

        public static class OrderItem {
            public Long id;
            public String name;
            public Integer quantity;
            public BigDecimal costPrice;
        }
    }

    @PostMapping("/order")
    public ResponseEntity<PurchaseOrderLog> createPurchaseOrder(@RequestBody PurchaseOrderRequest req) {
        if (req.items == null || req.items.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        BigDecimal totalAmount = BigDecimal.ZERO;
        int totalItemsCount = 0;
        List<Map<String, Object>> summary = new ArrayList<>();

        for (PurchaseOrderRequest.OrderItem oi : req.items) {
            if (oi.id == null || oi.quantity == null || oi.quantity <= 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Each order item needs an id and positive quantity");
            }
            BigDecimal costPrice = oi.costPrice == null ? BigDecimal.ZERO : oi.costPrice;
            Optional<PurchaseItem> opt = purchaseItemRepository.findById(oi.id);
            if (opt.isPresent()) {
                PurchaseItem item = opt.get();
                int currentStock = item.getStockQuantity() == null ? 0 : item.getStockQuantity();
                item.setStockQuantity(currentStock + oi.quantity);
                purchaseItemRepository.save(item);
            }

            BigDecimal lineTotal = costPrice.multiply(BigDecimal.valueOf(oi.quantity));
            totalAmount = totalAmount.add(lineTotal);
            totalItemsCount += oi.quantity;

            Map<String, Object> itemSummary = new HashMap<>();
            itemSummary.put("name", oi.name);
            itemSummary.put("qty", oi.quantity);
            itemSummary.put("price", costPrice);
            summary.add(itemSummary);
        }

        String summaryJson;
        try {
            summaryJson = objectMapper.writeValueAsString(summary);
        } catch (JsonProcessingException e) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "Failed to serialize purchase order summary");
        }

        PurchaseOrderLog log = new PurchaseOrderLog(
                totalAmount,
                totalItemsCount,
                req.paymentMethod != null ? req.paymentMethod : "Cash",
                req.vendorName != null && !req.vendorName.isEmpty() ? req.vendorName : "Zepto Express Stock",
                summaryJson
        );

        PurchaseOrderLog savedLog = purchaseOrderLogRepository.save(log);
        return ResponseEntity.ok(savedLog);
    }

    @GetMapping("/logs")
    public ResponseEntity<List<PurchaseOrderLog>> getOrderLogs() {
        return ResponseEntity.ok(purchaseOrderLogRepository.findAllByOrderByOrderTimestampDesc());
    }
}
