package com.gotummyfuel.dto;

import java.time.LocalDate;

public record DailyClosingCalendarDay(LocalDate date, boolean hasSales) {
}
