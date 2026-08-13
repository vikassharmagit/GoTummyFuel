package com.gotummyfuel.controller;

import com.gotummyfuel.entity.PurchaseItem;
import com.gotummyfuel.entity.PurchaseOrderLog;
import com.gotummyfuel.repository.PurchaseItemRepository;
import com.gotummyfuel.repository.PurchaseOrderLogRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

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

    @GetMapping("/items")
    public ResponseEntity<List<PurchaseItem>> getItems(@RequestParam(required = false) String category) {
        if (category != null && !category.isEmpty() && !category.equalsIgnoreCase("All")) {
            return ResponseEntity.ok(purchaseItemRepository.findByCategoryAndActiveTrue(category));
        }
        return ResponseEntity.ok(purchaseItemRepository.findByActiveTrue());
    }

    @PostMapping("/items")
    public ResponseEntity<PurchaseItem> addItem(@RequestBody PurchaseItem item) {
        if (item.getStockQuantity() == null) item.setStockQuantity(0);
        if (item.getLowStockThreshold() == null) item.setLowStockThreshold(10);
        if (item.getActive() == null) item.setActive(true);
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
        if (absolute != null) {
            item.setStockQuantity(Math.max(0, absolute));
        } else {
            item.setStockQuantity(Math.max(0, item.getStockQuantity() + delta));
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
            public Double costPrice;
        }
    }

    @PostMapping("/order")
    public ResponseEntity<PurchaseOrderLog> createPurchaseOrder(@RequestBody PurchaseOrderRequest req) {
        if (req.items == null || req.items.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }

        double totalAmount = 0.0;
        int totalItemsCount = 0;
        StringBuilder summary = new StringBuilder("[");

        for (int i = 0; i < req.items.size(); i++) {
            PurchaseOrderRequest.OrderItem oi = req.items.get(i);
            Optional<PurchaseItem> opt = purchaseItemRepository.findById(oi.id);
            if (opt.isPresent()) {
                PurchaseItem item = opt.get();
                item.setStockQuantity(item.getStockQuantity() + oi.quantity);
                purchaseItemRepository.save(item);
            }

            double lineTotal = oi.costPrice * oi.quantity;
            totalAmount += lineTotal;
            totalItemsCount += oi.quantity;

            if (i > 0) summary.append(",");
            summary.append(String.format("{\"name\":\"%s\",\"qty\":%d,\"price\":%.2f}", oi.name, oi.quantity, oi.costPrice));
        }
        summary.append("]");

        PurchaseOrderLog log = new PurchaseOrderLog(
                totalAmount,
                totalItemsCount,
                req.paymentMethod != null ? req.paymentMethod : "Cash",
                req.vendorName != null && !req.vendorName.isEmpty() ? req.vendorName : "Zepto Express Stock",
                summary.toString()
        );

        PurchaseOrderLog savedLog = purchaseOrderLogRepository.save(log);
        return ResponseEntity.ok(savedLog);
    }

    @GetMapping("/logs")
    public ResponseEntity<List<PurchaseOrderLog>> getOrderLogs() {
        return ResponseEntity.ok(purchaseOrderLogRepository.findAllByOrderByOrderTimestampDesc());
    }
}
