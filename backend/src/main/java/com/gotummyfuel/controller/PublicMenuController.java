package com.gotummyfuel.controller;

import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.dto.CustomerContactRequest;
import com.gotummyfuel.service.CustomerContactService;
import com.gotummyfuel.service.MenuItemService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/public")
public class PublicMenuController {

    private final MenuItemService menuItemService;
    private final CustomerContactService customerContactService;

    public PublicMenuController(MenuItemService menuItemService, CustomerContactService customerContactService) {
        this.menuItemService = menuItemService;
        this.customerContactService = customerContactService;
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

    @PostMapping("/customer-contact")
    public ResponseEntity<Void> saveCustomerContact(@RequestBody CustomerContactRequest request) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit mobile number");
        }
        customerContactService.recordMobileNumber(request.mobileNumber());
        return ResponseEntity.noContent().build();
    }
}
