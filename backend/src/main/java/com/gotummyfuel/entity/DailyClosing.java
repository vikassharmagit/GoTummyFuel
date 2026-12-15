package com.gotummyfuel.entity;

import jakarta.persistence.*;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Entity
@Table(name = "daily_closings")
@Data
@NoArgsConstructor
public class DailyClosing {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "business_date", nullable = false, unique = true)
    private LocalDate businessDate;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal grossSales;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal cashSales;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal upiSales;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal cardSales;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal unspecifiedSales;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal refunds;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal netSales;

    @Column(nullable = false)
    private LocalDateTime closedAt;

    @Column(nullable = false, length = 80)
    private String closedBy;

    @Column(nullable = false)
    private Boolean active = true;

    private LocalDateTime reopenedAt;

    @Column(length = 80)
    private String reopenedBy;
}
