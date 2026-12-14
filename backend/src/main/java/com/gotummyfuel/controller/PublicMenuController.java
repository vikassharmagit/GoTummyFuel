package com.gotummyfuel.controller;

import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.service.MenuItemService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/public")
public class PublicMenuController {

    private final MenuItemService menuItemService;
    public PublicMenuController(MenuItemService menuItemService) {
        this.menuItemService = menuItemService;
    }

    @GetMapping("/menu")
    public ResponseEntity<List<MenuItem>> getTodaysMenu() {
        return ResponseEntity.ok(menuItemService.getAvailableItems(null));
    }
}
