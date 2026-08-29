package com.gotummyfuel.controller;

import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.dto.MenuItemRequest;
import com.gotummyfuel.service.MenuItemService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.time.DayOfWeek;

@RestController
@RequestMapping("/api/menu")
public class MenuController {

    private final MenuItemService menuItemService;

    public MenuController(MenuItemService menuItemService) {
        this.menuItemService = menuItemService;
    }

    @GetMapping
    public ResponseEntity<List<MenuItem>> getAllMenuItems(@RequestParam(required = false) DayOfWeek day) {
        return ResponseEntity.ok(menuItemService.getAvailableItems(day));
    }

    @GetMapping("/manage")
    public ResponseEntity<List<MenuItem>> getAllMenuItemsForManagement() {
        return ResponseEntity.ok(menuItemService.getAllItems());
    }

    @PostMapping
    public ResponseEntity<MenuItem> createMenuItem(@RequestBody MenuItemRequest request) {
        return ResponseEntity.status(201).body(menuItemService.create(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<MenuItem> updateMenuItem(@PathVariable Long id, @RequestBody MenuItemRequest request) {
        return ResponseEntity.ok(menuItemService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deactivateMenuItem(@PathVariable Long id) {
        menuItemService.deactivate(id);
        return ResponseEntity.noContent().build();
    }
}
