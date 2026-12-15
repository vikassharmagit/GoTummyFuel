package com.gotummyfuel.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record DailyClosingResponse(
        LocalDate businessDate,
        BigDecimal cashSales,
        BigDecimal upiSales,
        BigDecimal cardSales,
        BigDecimal unspecifiedSales,
        BigDecimal grossSales,
        BigDecimal refunds,
        BigDecimal netSales,
        boolean closed,
        LocalDateTime closedAt,
        String closedBy,
        List<PaymentLine> payments,
        List<RefundLine> refundEntries
) {
    public record PaymentLine(
            Long orderId,
            Integer tableNumber,
            String itemName,
            BigDecimal amount,
            String paymentMethod,
            LocalDateTime paidAt,
            BigDecimal refunded,
            BigDecimal refundable
    ) {}

    public record RefundLine(
            Long id,
            Long orderId,
            Integer tableNumber,
            String itemName,
            BigDecimal amount,
            String reason,
            LocalDateTime refundedAt,
            String recordedBy
    ) {}
}
