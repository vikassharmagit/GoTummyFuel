package com.gotummyfuel.controller;

import com.gotummyfuel.entity.TableEntity;
import com.gotummyfuel.service.TableService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/tables")
public class TableController {

    @Autowired
    private TableService tableService;

    @GetMapping
    public ResponseEntity<List<TableEntity>> getAllTables() {
        return ResponseEntity.ok(tableService.getAllTables());
    }

    @GetMapping("/{tableNumber}")
    public ResponseEntity<TableEntity> getTable(@PathVariable Integer tableNumber) {
        return ResponseEntity.ok(tableService.getTable(tableNumber));
    }
}
