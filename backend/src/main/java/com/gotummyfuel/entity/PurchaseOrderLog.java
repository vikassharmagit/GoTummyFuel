package com.gotummyfuel.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "purchase_order_logs")
public class PurchaseOrderLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private LocalDateTime orderTimestamp;

    @Column(precision = 10, scale = 2)
    private BigDecimal totalAmount;

    private Integer itemCount;

    private String paymentMethod; // e.g. Cash, UPI, Credit / Invoice

    private String vendorName;

    @Column(length = 2000)
    private String itemsSummaryJson;

    public PurchaseOrderLog() {
        this.orderTimestamp = LocalDateTime.now();
    }

    public PurchaseOrderLog(BigDecimal totalAmount, Integer itemCount, String paymentMethod, String vendorName, String itemsSummaryJson) {
        this.orderTimestamp = LocalDateTime.now();
        this.totalAmount = totalAmount;
        this.itemCount = itemCount;
        this.paymentMethod = paymentMethod;
        this.vendorName = vendorName;
        this.itemsSummaryJson = itemsSummaryJson;
    }

    // Getters and Setters

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public LocalDateTime getOrderTimestamp() {
        return orderTimestamp;
    }

    public void setOrderTimestamp(LocalDateTime orderTimestamp) {
        this.orderTimestamp = orderTimestamp;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public Integer getItemCount() {
        return itemCount;
    }

    public void setItemCount(Integer itemCount) {
        this.itemCount = itemCount;
    }

    public String getPaymentMethod() {
        return paymentMethod;
    }

    public void setPaymentMethod(String paymentMethod) {
        this.paymentMethod = paymentMethod;
    }

    public String getVendorName() {
        return vendorName;
    }

    public void setVendorName(String vendorName) {
        this.vendorName = vendorName;
    }

    public String getItemsSummaryJson() {
        return itemsSummaryJson;
    }

    public void setItemsSummaryJson(String itemsSummaryJson) {
        this.itemsSummaryJson = itemsSummaryJson;
    }
}
