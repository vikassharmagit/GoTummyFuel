package com.gotummyfuel.service;

import com.gotummyfuel.dto.OrderRequest;
import com.gotummyfuel.dto.OrderQuantityRequest;
import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.repository.MenuItemRepository;
import com.gotummyfuel.repository.OrderRepository;
import com.gotummyfuel.repository.DailyClosingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.time.DayOfWeek;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Autowired
    private TableService tableService;

    @Autowired
    private DailyClosingRepository dailyClosingRepository;

    @Value("${menu.time-zone:Asia/Kolkata}")
    private String menuTimeZone;

    @Transactional
    public Order addOrder(OrderRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Order request is required");
        }
        if (request.getTableNumber() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Table number is required");
        }
        if (request.getMenuItemId() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Menu item is required");
        }
        if (request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be greater than zero");
        }
        tableService.getTable(request.getTableNumber());
        ZonedDateTime orderTime = ZonedDateTime.now(ZoneId.of(menuTimeZone));
        if (dailyClosingRepository.findByBusinessDateAndActiveTrue(orderTime.toLocalDate()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Today's report is closed; reopen it before taking new orders");
        }

        MenuItem menuItem = menuItemRepository.findById(request.getMenuItemId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
        if (!Boolean.TRUE.equals(menuItem.getActive())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Menu item is inactive");
        }
        DayOfWeek currentDay = ZonedDateTime.now(ZoneId.of(menuTimeZone)).getDayOfWeek();
        if (menuItem.getAvailableDays() == null || !menuItem.getAvailableDays().contains(currentDay)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Menu item is not available today");
        }

        Order order = orderRepository.findByTableNumberAndMenuItemIdAndStatus(
                        request.getTableNumber(), menuItem.getId(), Order.OrderStatus.OPEN)
                .orElseGet(() -> {
                    Order newOrder = new Order();
                    newOrder.setTableNumber(request.getTableNumber());
                    newOrder.setMenuItem(menuItem);
                    newOrder.setPriceAtOrder(menuItem.getPrice());
                    newOrder.setStatus(Order.OrderStatus.OPEN);
                    newOrder.setTimestamp(ZonedDateTime.now(ZoneId.of(menuTimeZone)).toLocalDateTime());
                    newOrder.setQuantity(0);
                    return newOrder;
                });
        order.setQuantity(order.getQuantity() + request.getQuantity());

        tableService.occupyTable(request.getTableNumber());

        return orderRepository.save(order);
    }

    @Transactional
    public Order updateQuantity(Long orderId, OrderQuantityRequest request) {
        if (request == null || request.quantity() == null || request.quantity() <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Quantity must be greater than zero");
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if (order.getStatus() != Order.OrderStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only open orders can be updated");
        }
        order.setQuantity(request.quantity());
        return orderRepository.save(order);
    }

    public List<Order> getOpenOrdersForTable(Integer tableNumber) {
        return orderRepository.findByTableNumberAndStatus(tableNumber, Order.OrderStatus.OPEN);
    }

    public List<Order> getAllOrdersForTable(Integer tableNumber) {
        return orderRepository.findByTableNumber(tableNumber);
    }

    public List<Order> getPaidOrdersForTable(Integer tableNumber) {
        return orderRepository.findByTableNumberAndStatus(tableNumber, Order.OrderStatus.PAID).stream()
                .sorted((left, right) -> paidTime(right).compareTo(paidTime(left)))
                .toList();
    }

    @Transactional
    public List<Order> payTable(
            Integer tableNumber,
            Order.PaymentMethod paymentMethod,
            String customerName,
            String customerMobile
    ) {
        if (tableNumber == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Table number is required");
        }
        List<Order> openOrders = orderRepository.findByTableNumberAndStatus(tableNumber, Order.OrderStatus.OPEN);
        if (openOrders.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No open orders for table " + tableNumber);
        }
        if (paymentMethod == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select a payment method");
        }
        String savedCustomerName = optionalText(customerName, 100, "Customer name");
        String savedCustomerMobile = optionalText(customerMobile, 20, "Mobile number");
        ZonedDateTime paymentTime = ZonedDateTime.now(ZoneId.of(menuTimeZone));
        if (dailyClosingRepository.findByBusinessDateAndActiveTrue(paymentTime.toLocalDate()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Today's report is closed; reopen it before taking payment");
        }
        LocalDateTime paidAt = paymentTime.toLocalDateTime();
        String paymentReference = UUID.randomUUID().toString();
        openOrders.forEach(order -> {
            order.setStatus(Order.OrderStatus.PAID);
            order.setPaymentMethod(paymentMethod);
            order.setPaidAt(paidAt);
            order.setPaymentReference(paymentReference);
            order.setCustomerName(savedCustomerName);
            order.setCustomerMobile(savedCustomerMobile);
        });
        List<Order> paidOrders = orderRepository.saveAll(openOrders);
        tableService.freeTable(tableNumber);
        return paidOrders;
    }

    @Transactional
    public void deleteOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        if (order.getStatus() != Order.OrderStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Paid orders are part of the bill history and cannot be deleted");
        }
        orderRepository.delete(order);
        // Check if table still has open orders
        List<Order> remaining = orderRepository.findByTableNumberAndStatus(
                order.getTableNumber(), Order.OrderStatus.OPEN);
        if (remaining.isEmpty()) {
            tableService.freeTable(order.getTableNumber());
        }
    }

    private LocalDateTime paidTime(Order order) {
        return order.getPaidAt() == null ? order.getTimestamp() : order.getPaidAt();
    }

    private String optionalText(String value, int maxLength, String fieldName) {
        if (value == null || value.isBlank()) return null;
        String trimmed = value.trim();
        if (trimmed.length() > maxLength) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, fieldName + " must be at most " + maxLength + " characters");
        }
        return trimmed;
    }
}
