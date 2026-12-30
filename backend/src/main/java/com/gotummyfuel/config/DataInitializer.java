package com.gotummyfuel.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gotummyfuel.dto.MenuCatalogItem;
import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.entity.PurchaseItem;
import com.gotummyfuel.entity.TableEntity;
import com.gotummyfuel.entity.User;
import com.gotummyfuel.repository.MenuItemRepository;
import com.gotummyfuel.repository.PurchaseItemRepository;
import com.gotummyfuel.repository.TableRepository;
import com.gotummyfuel.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.io.IOException;
import java.time.DayOfWeek;
import java.util.EnumSet;
import java.util.Locale;
import java.util.Map;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired private TableRepository tableRepository;
    @Autowired private MenuItemRepository menuItemRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PurchaseItemRepository purchaseItemRepository;
    @Autowired private PasswordEncoder passwordEncoder;
    @Autowired private ObjectMapper objectMapper;

    @Override
    public void run(String... args) {
        // Seed the initial floor only once; later restarts preserve admin changes.
        if (tableRepository.count() == 0) {
            for (int i = 0; i <= 6; i++) {
                TableEntity table = new TableEntity();
                table.setTableNumber(i);
                table.setDisplayName(i == 0 ? "Takeaway" : "Table " + i);
                table.setStatus(TableEntity.TableStatus.FREE);
                tableRepository.save(table);
            }
        }
        tableRepository.findAll().forEach(table -> {
            if (table.getDisplayName() == null || table.getDisplayName().isBlank()) {
                table.setDisplayName(table.getTableNumber() == 0 ? "Takeaway" : "Table " + table.getTableNumber());
                tableRepository.save(table);
            }
        });

        initializeMenuCatalog();
        initializeMenuPhotos();

        // Upsert admin user and reset the demo password.
        User admin = userRepository.findByUsername("admin").orElse(new User());
        admin.setUsername("admin");
        admin.setPassword(passwordEncoder.encode("admn@2026"));
        admin.setRole("ADMIN");
        userRepository.save(admin);

        // Upsert manager user and reset the demo password.
        User manager = userRepository.findByUsername("manager").orElse(new User());
        manager.setUsername("manager");
        manager.setPassword(passwordEncoder.encode("mngr@2026"));
        manager.setRole("MANAGER");
        userRepository.save(manager);
    }

    private void initializeMenuCatalog() {
        menuItemRepository.findAll().forEach(item -> {
            boolean changed = false;
            if (item.getItemCode() == null || item.getItemCode().isBlank()) {
                item.setItemCode("LEGACY-" + item.getId());
                changed = true;
            }
            if (item.getCategory() == null || item.getCategory().isBlank()) {
                item.setCategory("General");
                changed = true;
            }
            if (item.getAvailableDays() == null || item.getAvailableDays().isEmpty()) {
                item.setAvailableDays(EnumSet.allOf(DayOfWeek.class));
                changed = true;
            }
            if (changed) {
                menuItemRepository.save(item);
            }
        });

        if (menuItemRepository.count() != 0) {
            return;
        }

        try {
            MenuCatalogItem[] catalog = objectMapper.readValue(
                    new ClassPathResource("menu-items.json").getInputStream(),
                    MenuCatalogItem[].class
            );
            for (MenuCatalogItem catalogItem : catalog) {
                MenuItem item = new MenuItem();
                item.setItemCode(catalogItem.itemCode());
                item.setName(catalogItem.name());
                item.setCategory(catalogItem.category());
                item.setPrice(catalogItem.price());
                item.setAvailableDays(EnumSet.copyOf(catalogItem.availableDays()));
                item.setActive(true);
                menuItemRepository.save(item);
            }
        } catch (IOException exception) {
            throw new IllegalStateException("Unable to load menu-items.json", exception);
        }
    }

    private void initializeMenuPhotos() {
        Map<String, String> photoByItemName = Map.of(
                "hotchocolate", "hotChocolate.jpg",
                "blackcoffee", "blackCoffee.jpg",
                "bluetea", "blueTea.jpg",
                "hotcoffee", "hotCoffee.jpg",
                "vegburger", "vegBurger.jpg"
        );

        for (MenuItem item : menuItemRepository.findAll()) {
            String photoName = photoByItemName.get(normalizeItemName(item.getName()));
            if (photoName == null || item.getPhotoData() != null) {
                continue;
            }
            try (var photo = new ClassPathResource("menu-photos/" + photoName).getInputStream()) {
                item.setPhotoData(photo.readAllBytes());
                item.setPhotoContentType("image/jpeg");
                menuItemRepository.save(item);
            } catch (IOException exception) {
                throw new IllegalStateException("Unable to load menu photo " + photoName, exception);
            }
        }
    }

    private String normalizeItemName(String name) {
        return name == null ? "" : name.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }
}
