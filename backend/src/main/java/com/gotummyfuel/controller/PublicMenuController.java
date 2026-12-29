package com.gotummyfuel.controller;

import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.service.MenuItemService;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.concurrent.TimeUnit;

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

    @GetMapping("/menu/{id}/photo")
    public ResponseEntity<byte[]> getMenuPhoto(@org.springframework.web.bind.annotation.PathVariable Long id) {
        MediaType contentType = MediaType.parseMediaType(menuItemService.getPhotoContentType(id));
        return ResponseEntity.ok()
                .contentType(contentType)
                .cacheControl(CacheControl.maxAge(5, TimeUnit.MINUTES).cachePublic())
                .header("X-Content-Type-Options", "nosniff")
                .body(menuItemService.getPhoto(id));
    }
}
