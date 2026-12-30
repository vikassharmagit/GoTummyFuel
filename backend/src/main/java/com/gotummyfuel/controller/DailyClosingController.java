package com.gotummyfuel.controller;

import com.gotummyfuel.dto.DailyClosingResponse;
import com.gotummyfuel.dto.DailyClosingCalendarDay;
import com.gotummyfuel.dto.RefundRequest;
import com.gotummyfuel.service.DailyClosingService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/closing")
public class DailyClosingController {
    private final DailyClosingService dailyClosingService;

    public DailyClosingController(DailyClosingService dailyClosingService) {
        this.dailyClosingService = dailyClosingService;
    }

    @GetMapping
    public ResponseEntity<DailyClosingResponse> getReport(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(dailyClosingService.getReport(date));
    }

    @GetMapping("/calendar")
    public ResponseEntity<List<DailyClosingCalendarDay>> getCalendar(
            @RequestParam @DateTimeFormat(pattern = "yyyy-MM") YearMonth month
    ) {
        return ResponseEntity.ok(dailyClosingService.getCalendar(month));
    }

    @PostMapping("/close")
    public ResponseEntity<DailyClosingResponse> closeDay(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            Authentication authentication
    ) {
        return ResponseEntity.ok(dailyClosingService.closeDay(date, authentication.getName()));
    }

    @PostMapping("/reopen")
    public ResponseEntity<DailyClosingResponse> reopenDay(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
            Authentication authentication
    ) {
        return ResponseEntity.ok(dailyClosingService.reopenDay(date, authentication.getName()));
    }

    @PostMapping("/orders/{orderId}/refund")
    public ResponseEntity<DailyClosingResponse> recordRefund(
            @PathVariable Long orderId,
            @RequestBody RefundRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(dailyClosingService.recordRefund(orderId, request, authentication.getName()));
    }
}
