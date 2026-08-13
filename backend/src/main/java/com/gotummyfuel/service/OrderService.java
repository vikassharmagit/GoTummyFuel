package com.gotummyfuel.service;

import com.gotummyfuel.dto.OrderRequest;
import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.repository.MenuItemRepository;
import com.gotummyfuel.repository.OrderRepository;
import org.springframework.http.HttpStatus;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class OrderService {

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Autowired
    private TableService tableService;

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

        MenuItem menuItem = menuItemRepository.findById(request.getMenuItemId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
        if (!Boolean.TRUE.equals(menuItem.getActive())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Menu item is inactive");
        }

        Order order = new Order();
        order.setTableNumber(request.getTableNumber());
        order.setMenuItem(menuItem);
        order.setQuantity(request.getQuantity());
        order.setPriceAtOrder(menuItem.getPrice());
        order.setStatus(Order.OrderStatus.OPEN);

        tableService.occupyTable(request.getTableNumber());

        return orderRepository.save(order);
    }

    public List<Order> getOpenOrdersForTable(Integer tableNumber) {
        return orderRepository.findByTableNumberAndStatus(tableNumber, Order.OrderStatus.OPEN);
    }

    public List<Order> getAllOrdersForTable(Integer tableNumber) {
        return orderRepository.findByTableNumber(tableNumber);
    }

    @Transactional
    public void payTable(Integer tableNumber) {
        if (tableNumber == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Table number is required");
        }
        List<Order> openOrders = orderRepository.findByTableNumberAndStatus(tableNumber, Order.OrderStatus.OPEN);
        if (openOrders.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No open orders for table " + tableNumber);
        }
        openOrders.forEach(order -> order.setStatus(Order.OrderStatus.PAID));
        orderRepository.saveAll(openOrders);
        tableService.freeTable(tableNumber);
    }

    @Transactional
    public void deleteOrder(Long orderId) {
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Order not found"));
        orderRepository.delete(order);
        // Check if table still has open orders
        List<Order> remaining = orderRepository.findByTableNumberAndStatus(
                order.getTableNumber(), Order.OrderStatus.OPEN);
        if (remaining.isEmpty()) {
            tableService.freeTable(order.getTableNumber());
        }
    }
}
