package com.gotummyfuel.dto;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.util.Set;

public record MenuItemRequest(
        String name,
        String category,
        BigDecimal price,
        Integer calories,
        String photoBase64,
        String photoContentType,
        Boolean removePhoto,
        Set<DayOfWeek> availableDays,
        Boolean active
) {
}
