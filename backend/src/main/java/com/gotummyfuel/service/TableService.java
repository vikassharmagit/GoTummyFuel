package com.gotummyfuel.service;

import com.gotummyfuel.dto.TableRequest;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.entity.TableEntity;
import com.gotummyfuel.repository.OrderRepository;
import com.gotummyfuel.repository.TableRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class TableService {

    @Autowired
    private TableRepository tableRepository;

    @Autowired
    private OrderRepository orderRepository;

    public List<TableEntity> getAllTables() {
        return tableRepository.findAllByOrderByTableNumberAsc();
    }

    public TableEntity getTable(Integer tableNumber) {
        return tableRepository.findByTableNumber(tableNumber)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Table not found: " + tableNumber));
    }

    public TableEntity createTable(TableRequest request) {
        Integer nextNumber = tableRepository.findTopByOrderByTableNumberDesc()
                .map(TableEntity::getTableNumber)
                .filter(number -> number >= 1)
                .map(number -> number + 1)
                .orElse(1);

        TableEntity table = new TableEntity();
        table.setTableNumber(nextNumber);
        table.setDisplayName(normalizeDisplayName(request, "Table " + nextNumber));
        table.setStatus(TableEntity.TableStatus.FREE);
        return tableRepository.save(table);
    }

    public TableEntity updateTable(Long id, TableRequest request) {
        TableEntity table = tableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Table not found"));
        table.setDisplayName(normalizeDisplayName(request, defaultDisplayName(table.getTableNumber())));
        return tableRepository.save(table);
    }

    public void deleteTable(Long id) {
        TableEntity table = tableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Table not found"));
        if (table.getTableNumber() == 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Takeaway cannot be removed");
        }
        if (TableEntity.TableStatus.OCCUPIED.equals(table.getStatus())
                || orderRepository.existsByTableNumberAndStatus(table.getTableNumber(), Order.OrderStatus.OPEN)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Table has open orders");
        }
        if (orderRepository.existsByTableNumber(table.getTableNumber())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Table has order history and cannot be removed");
        }
        tableRepository.delete(table);
    }

    public void occupyTable(Integer tableNumber) {
        TableEntity table = getTable(tableNumber);
        table.setStatus(TableEntity.TableStatus.OCCUPIED);
        tableRepository.save(table);
    }

    public void freeTable(Integer tableNumber) {
        TableEntity table = getTable(tableNumber);
        table.setStatus(TableEntity.TableStatus.FREE);
        tableRepository.save(table);
    }

    private String normalizeDisplayName(TableRequest request, String fallback) {
        if (request == null || request.displayName() == null || request.displayName().isBlank()) {
            return fallback;
        }
        return request.displayName().trim();
    }

    private String defaultDisplayName(Integer tableNumber) {
        return tableNumber == 0 ? "Takeaway" : "Table " + tableNumber;
    }
}
