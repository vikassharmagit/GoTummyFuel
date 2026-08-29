package com.gotummyfuel.dto;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.util.Set;

public record MenuCatalogItem(
        String itemCode,
        String name,
        String category,
        BigDecimal price,
        Set<DayOfWeek> availableDays
) {
}
