package com.gotummyfuel.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AdminSummaryResponse {
    private BigDecimal totalRevenue;
    private Long totalOrders;
    private Map<String, Integer> itemsSold;
    private List<OrderSummary> recentOrders;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class OrderSummary {
        private Long id;
        private Integer tableNumber;
        private String itemName;
        private Integer quantity;
        private BigDecimal priceAtOrder;
        private String status;
        private String timestamp;
    }
}
