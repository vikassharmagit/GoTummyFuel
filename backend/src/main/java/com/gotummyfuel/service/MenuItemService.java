package com.gotummyfuel.service;

import com.gotummyfuel.dto.MenuItemRequest;
import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.repository.MenuItemRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.EnumSet;
import java.util.List;

@Service
public class MenuItemService {
    private final MenuItemRepository menuItemRepository;

    @Value("${menu.time-zone:Asia/Kolkata}")
    private String menuTimeZone;

    public MenuItemService(MenuItemRepository menuItemRepository) {
        this.menuItemRepository = menuItemRepository;
    }

    public List<MenuItem> getAvailableItems(DayOfWeek day) {
        DayOfWeek selectedDay = day == null
                ? ZonedDateTime.now(ZoneId.of(menuTimeZone)).getDayOfWeek()
                : day;
        return menuItemRepository.findByActiveTrueAndAvailableDaysContainingOrderByCategoryAscNameAsc(selectedDay);
    }

    public List<MenuItem> getAllItems() {
        return menuItemRepository.findAllByOrderByCategoryAscNameAsc();
    }

    public MenuItem create(MenuItemRequest request) {
        MenuItem item = new MenuItem();
        apply(item, request);
        item.setItemCode(nextItemCode());
        return menuItemRepository.save(item);
    }

    public MenuItem update(Long id, MenuItemRequest request) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
        apply(item, request);
        return menuItemRepository.save(item);
    }

    public void deactivate(Long id) {
        MenuItem item = menuItemRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Menu item not found"));
        item.setActive(false);
        menuItemRepository.save(item);
    }

    private void apply(MenuItem item, MenuItemRequest request) {
        BigDecimal price = request.price();
        if (price == null || price.signum() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Price must be zero or greater");
        }
        if (request.calories() != null && request.calories() < 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Calories must be zero or greater");
        }
        if (request.availableDays() == null || request.availableDays().isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Select at least one available day");
        }
        item.setName(required(request.name(), "Item name is required"));
        item.setCategory(required(request.category(), "Category is required"));
        item.setPrice(price);
        item.setCalories(request.calories());
        item.setAvailableDays(EnumSet.copyOf(request.availableDays()));
        item.setActive(request.active() == null || request.active());
    }

    private String nextItemCode() {
        long nextNumber = menuItemRepository.count() + 1;
        String code;
        do {
            code = "ITEM-" + String.format("%04d", nextNumber++);
        } while (menuItemRepository.existsByItemCode(code));
        return code;
    }

    private String required(String value, String message) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        }
        return value.trim();
    }
}
