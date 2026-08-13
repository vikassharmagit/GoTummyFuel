package com.gotummyfuel.service;

import com.gotummyfuel.entity.TableEntity;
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

    public List<TableEntity> getAllTables() {
        return tableRepository.findAll();
    }

    public TableEntity getTable(Integer tableNumber) {
        return tableRepository.findByTableNumber(tableNumber)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Table not found: " + tableNumber));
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
}
