package com.gotummyfuel.service;

import com.gotummyfuel.dto.DailyClosingResponse;
import com.gotummyfuel.dto.DailyClosingCalendarDay;
import com.gotummyfuel.dto.RefundRequest;
import com.gotummyfuel.entity.DailyClosing;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.entity.OrderRefund;
import com.gotummyfuel.repository.DailyClosingRepository;
import com.gotummyfuel.repository.OrderRefundRepository;
import com.gotummyfuel.repository.OrderRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class DailyClosingService {
    private static final BigDecimal ZERO = BigDecimal.ZERO;

    private final OrderRepository orderRepository;
    private final OrderRefundRepository refundRepository;
    private final DailyClosingRepository closingRepository;

    @Value("${menu.time-zone:Asia/Kolkata}")
    private String menuTimeZone;

    public DailyClosingService(
            OrderRepository orderRepository,
            OrderRefundRepository refundRepository,
            DailyClosingRepository closingRepository
    ) {
        this.orderRepository = orderRepository;
        this.refundRepository = refundRepository;
        this.closingRepository = closingRepository;
    }

    public DailyClosingResponse getReport(LocalDate date) {
        return calculate(date == null ? today() : date);
    }

    public List<DailyClosingCalendarDay> getCalendar(YearMonth month) {
        YearMonth selectedMonth = month == null
                ? YearMonth.from(today())
                : month;
        if (selectedMonth.isAfter(YearMonth.from(today()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Future dates are not available");
        }

        List<Order> paidOrders = orderRepository.findByStatus(Order.OrderStatus.PAID);
        Set<LocalDate> datesWithSales = paidOrders.stream()
                .filter(order -> order.getPriceAtOrder()
                        .multiply(BigDecimal.valueOf(order.getQuantity())).signum() > 0)
                .map(this::paymentDate)
                .map(LocalDateTime::toLocalDate)
                .filter(date -> YearMonth.from(date).equals(selectedMonth))
                .collect(Collectors.toSet());

        List<DailyClosingCalendarDay> days = new ArrayList<>();
        for (int day = 1; day <= selectedMonth.lengthOfMonth(); day++) {
            LocalDate date = selectedMonth.atDay(day);
            days.add(new DailyClosingCalendarDay(date, datesWithSales.contains(date)));
        }
        return days;
    }

    @Transactional
    public DailyClosingResponse closeDay(LocalDate date, String username) {
        LocalDate closingDate = date == null ? today() : date;
        if (!closingDate.equals(today())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only today's report can be closed");
        }
        if (closingRepository.findByBusinessDateAndActiveTrue(closingDate).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This day has already been closed");
        }

        boolean hasOpenOrders = orderRepository.findAll().stream()
                .anyMatch(order -> order.getStatus() == Order.OrderStatus.OPEN
                        && order.getTimestamp().toLocalDate().equals(closingDate));
        if (hasOpenOrders) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Settle all open orders before closing the day");
        }

        DailyClosingResponse report = calculate(closingDate);
        DailyClosing closing = closingRepository.findByBusinessDate(closingDate).orElseGet(DailyClosing::new);
        closing.setBusinessDate(closingDate);
        closing.setCashSales(report.cashSales());
        closing.setUpiSales(report.upiSales());
        closing.setCardSales(report.cardSales());
        closing.setUnspecifiedSales(report.unspecifiedSales());
        closing.setGrossSales(report.grossSales());
        closing.setRefunds(report.refunds());
        closing.setNetSales(report.netSales());
        closing.setClosedAt(now());
        closing.setClosedBy(username);
        closing.setActive(true);
        closing.setReopenedAt(null);
        closing.setReopenedBy(null);
        closingRepository.save(closing);
        return getReport(closingDate);
    }

    @Transactional
    public DailyClosingResponse reopenDay(LocalDate date, String username) {
        LocalDate closingDate = date == null ? today() : date;
        if (!closingDate.equals(today())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only today's report can be reopened");
        }
        DailyClosing closing = closingRepository.findByBusinessDateAndActiveTrue(closingDate)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No closed report exists for this date"));
        closing.setActive(false);
        closing.setReopenedAt(now());
        closing.setReopenedBy(username);
        closingRepository.save(closing);
        return getReport(closingDate);
    }

    @Transactional
    public DailyClosingResponse recordRefund(Long orderId, RefundRequest request, String username) {
        if (request == null || request.amount() == null || request.amount().signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Refund amount must be greater than zero");
        }
        String reason = request.reason() == null ? "" : request.reason().trim();
        if (reason.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a reason for the refund");
        }

        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Paid order not found"));
        if (closingRepository.findByBusinessDateAndActiveTrue(today()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Today's report is closed; reopen it before recording a refund");
        }
        if (order.getStatus() != Order.OrderStatus.PAID) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only paid orders can be refunded");
        }
        BigDecimal orderTotal = order.getPriceAtOrder().multiply(BigDecimal.valueOf(order.getQuantity()));
        BigDecimal alreadyRefunded = refundRepository.findByOrderId(orderId).stream()
                .map(OrderRefund::getAmount)
                .reduce(ZERO, BigDecimal::add);
        BigDecimal refundable = orderTotal.subtract(alreadyRefunded);
        if (request.amount().compareTo(refundable) > 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Refund exceeds the remaining refundable amount");
        }

        OrderRefund refund = new OrderRefund();
        refund.setOrder(order);
        refund.setAmount(request.amount());
        refund.setReason(reason.length() > 240 ? reason.substring(0, 240) : reason);
        refund.setRefundedAt(now());
        refund.setRecordedBy(username);
        refundRepository.save(refund);
        return getReport(today());
    }

    private DailyClosingResponse calculate(LocalDate date) {
        LocalDateTime start = date.atStartOfDay();
        LocalDateTime end = date.plusDays(1).atStartOfDay().minusNanos(1);
        List<Order> paidOrders = orderRepository.findAll().stream()
                .filter(order -> order.getStatus() == Order.OrderStatus.PAID)
                .filter(order -> paymentDate(order).toLocalDate().equals(date))
                .toList();
        List<OrderRefund> allRefunds = refundRepository.findAll();
        List<OrderRefund> dayRefunds = allRefunds.stream()
                .filter(refund -> !refund.getRefundedAt().isBefore(start) && !refund.getRefundedAt().isAfter(end))
                .sorted(Comparator.comparing(OrderRefund::getRefundedAt).reversed())
                .toList();

        BigDecimal cash = ZERO;
        BigDecimal upi = ZERO;
        BigDecimal card = ZERO;
        BigDecimal unspecified = ZERO;
        BigDecimal gross = ZERO;
        Map<Long, BigDecimal> refundedByOrder = new HashMap<>();
        allRefunds.forEach(refund -> refundedByOrder.merge(refund.getOrder().getId(), refund.getAmount(), BigDecimal::add));
        List<DailyClosingResponse.PaymentLine> payments = new ArrayList<>();
        for (Order order : paidOrders) {
            BigDecimal amount = order.getPriceAtOrder().multiply(BigDecimal.valueOf(order.getQuantity()));
            gross = gross.add(amount);
            if (order.getPaymentMethod() == Order.PaymentMethod.CASH) cash = cash.add(amount);
            else if (order.getPaymentMethod() == Order.PaymentMethod.UPI) upi = upi.add(amount);
            else if (order.getPaymentMethod() == Order.PaymentMethod.CARD) card = card.add(amount);
            else unspecified = unspecified.add(amount);
            payments.add(paymentLine(order, refundedByOrder.getOrDefault(order.getId(), ZERO)));
        }
        BigDecimal refunds = dayRefunds.stream().map(OrderRefund::getAmount).reduce(ZERO, BigDecimal::add);
        DailyClosing closing = closingRepository.findByBusinessDateAndActiveTrue(date).orElse(null);
        if (closing != null) {
            cash = closing.getCashSales();
            upi = closing.getUpiSales();
            card = closing.getCardSales();
            unspecified = closing.getUnspecifiedSales();
            gross = closing.getGrossSales();
            refunds = closing.getRefunds();
        }

        List<DailyClosingResponse.RefundLine> refundLines = dayRefunds.stream()
                .map(refund -> new DailyClosingResponse.RefundLine(
                        refund.getId(), refund.getOrder().getId(), refund.getOrder().getTableNumber(),
                        refund.getOrder().getMenuItem().getName(), refund.getAmount(), refund.getReason(),
                        refund.getRefundedAt(), refund.getRecordedBy()))
                .toList();
        return new DailyClosingResponse(
                date, cash, upi, card, unspecified, gross, refunds, gross.subtract(refunds),
                closing != null, closing == null ? null : closing.getClosedAt(),
                closing == null ? null : closing.getClosedBy(), payments, refundLines
        );
    }

    private DailyClosingResponse.PaymentLine paymentLine(Order order, BigDecimal refunded) {
        BigDecimal amount = order.getPriceAtOrder().multiply(BigDecimal.valueOf(order.getQuantity()));
        return new DailyClosingResponse.PaymentLine(
                order.getId(), order.getTableNumber(), order.getMenuItem().getName(), amount,
                order.getPaymentMethod() == null ? "UNSPECIFIED" : order.getPaymentMethod().name(),
                paymentDate(order), refunded, amount.subtract(refunded));
    }

    private LocalDateTime paymentDate(Order order) {
        return order.getPaidAt() == null ? order.getTimestamp() : order.getPaidAt();
    }

    private LocalDate today() {
        return ZonedDateTime.now(ZoneId.of(menuTimeZone)).toLocalDate();
    }

    private LocalDateTime now() {
        return ZonedDateTime.now(ZoneId.of(menuTimeZone)).toLocalDateTime();
    }
}
