package com.gotummyfuel.config;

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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;

@Component
public class DataInitializer implements CommandLineRunner {

    @Autowired private TableRepository tableRepository;
    @Autowired private MenuItemRepository menuItemRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private PurchaseItemRepository purchaseItemRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    @Override
    public void run(String... args) {
        // Seed tables: 0 = Takeaway, 1-6 = regular tables
        for (int i = 0; i <= 6; i++) {
            int finalI = i;
            tableRepository.findByTableNumber(i).orElseGet(() -> {
                TableEntity t = new TableEntity();
                t.setTableNumber(finalI);
                t.setStatus(TableEntity.TableStatus.FREE);
                return tableRepository.save(t);
            });
        }

        // Seed menu items
        seedMenuItem("Chai (Tea)", "10.00");
        seedMenuItem("Samosa", "15.00");
        seedMenuItem("Bread Pakoda", "20.00");
        seedMenuItem("Cigarette", "12.00");
        seedMenuItem("Biscuit", "5.00");
        seedMenuItem("Cold Drink", "25.00");
        seedMenuItem("Maggi", "40.00");
        seedMenuItem("Aloo Tikki", "20.00");
        seedMenuItem("Namkeen", "10.00");
        seedMenuItem("Water Bottle", "20.00");

        // Seed admin user
        if (userRepository.findByUsername("admin").isEmpty()) {
            User admin = new User();
            admin.setUsername("admin");
            admin.setPassword(passwordEncoder.encode("admin123"));
            admin.setRole("ADMIN");
            userRepository.save(admin);
        }

        // Seed manager user for floor view & billing
        if (userRepository.findByUsername("manager").isEmpty()) {
            User manager = new User();
            manager.setUsername("manager");
            manager.setPassword(passwordEncoder.encode("manager123"));
            manager.setRole("MANAGER");
            userRepository.save(manager);
        }
    }

    private void seedMenuItem(String name, String price) {
        if (!menuItemRepository.existsByName(name)) {
            MenuItem item = new MenuItem();
            item.setName(name);
            item.setPrice(new BigDecimal(price));
            item.setActive(true);
            menuItemRepository.save(item);
        }
    }
}
