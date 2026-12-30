package com.gotummyfuel;

import com.gotummyfuel.dto.MenuItemRequest;
import com.gotummyfuel.dto.RefundRequest;
import com.gotummyfuel.dto.DailyClosingCalendarDay;
import com.gotummyfuel.entity.MenuItem;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.repository.CustomerContactRepository;
import com.gotummyfuel.repository.MenuItemRepository;
import com.gotummyfuel.repository.OrderRepository;
import com.gotummyfuel.repository.UserRepository;
import com.gotummyfuel.service.DailyClosingService;
import com.gotummyfuel.service.MenuItemService;
import com.gotummyfuel.service.OrderService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.EnumSet;
import java.util.Base64;
import static org.springframework.http.MediaType.APPLICATION_JSON;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "spring.datasource.url=jdbc:h2:mem:testdb",
    "spring.datasource.driver-class-name=org.h2.Driver",
    "spring.jpa.database-platform=org.hibernate.dialect.H2Dialect"
})
class GoTummyFuelApplicationTests {
    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private MenuItemService menuItemService;

    @Autowired
    private MenuItemRepository menuItemRepository;

    @Autowired
    private CustomerContactRepository customerContactRepository;

    @Autowired
    private OrderRepository orderRepository;

    @Autowired
    private DailyClosingService dailyClosingService;

    @Autowired
    private OrderService orderService;

    @Test
    void contextLoads() {
    }

    @Test
    void publicMenuIsAvailableWithoutStaffLogin() throws Exception {
        mockMvc.perform(get("/api/public/menu"))
                .andExpect(status().isOk());
    }

    @Test
    void customerPhoneIsSavedAndRepeatVisitsUpdateTheSameRecord() throws Exception {
        String request = "{\"mobileNumber\":\"9123456789\"}";

        mockMvc.perform(post("/api/public/customer-contact")
                        .contentType(APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isNoContent());
        mockMvc.perform(post("/api/public/customer-contact")
                        .contentType(APPLICATION_JSON)
                        .content(request))
                .andExpect(status().isNoContent());

        assertThat(customerContactRepository.findAll())
                .filteredOn(contact -> contact.getMobileNumber().equals("9123456789"))
                .hasSize(1);
    }

    @Test
    void customerPhoneEndpointRejectsInvalidNumbers() throws Exception {
        mockMvc.perform(post("/api/public/customer-contact")
                        .contentType(APPLICATION_JSON)
                        .content("{\"mobileNumber\":\"12345\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void closingCalendarMarksDatesWithPaidSales() {
        MenuItem item = new MenuItem();
        item.setItemCode("CALENDAR-TEST");
        item.setName("Calendar Test Item");
        item.setCategory("Test");
        item.setPrice(new BigDecimal("10.00"));
        item.setAvailableDays(EnumSet.allOf(DayOfWeek.class));
        item.setActive(true);
        item = menuItemRepository.save(item);

        LocalDateTime paidAt = LocalDateTime.of(2025, 3, 12, 14, 30);
        Order order = new Order();
        order.setTableNumber(1);
        order.setMenuItem(item);
        order.setQuantity(1);
        order.setPriceAtOrder(new BigDecimal("10.00"));
        order.setStatus(Order.OrderStatus.PAID);
        order.setPaidAt(paidAt);
        order.setTimestamp(paidAt);
        order.setPaymentMethod(Order.PaymentMethod.CASH);
        orderRepository.save(order);

        var calendar = dailyClosingService.getCalendar(YearMonth.of(2025, 3));
        assertThat(calendar)
                .filteredOn(day -> day.date().equals(LocalDate.of(2025, 3, 12)))
                .extracting(DailyClosingCalendarDay::hasSales)
                .containsExactly(true);
        assertThat(calendar)
                .filteredOn(day -> day.date().equals(LocalDate.of(2025, 3, 13)))
                .extracting(DailyClosingCalendarDay::hasSales)
                .containsExactly(false);
    }

    @Test
    void manuallyEnteredCaloriesAreIncludedInPublicMenu() throws Exception {
        menuItemService.create(new MenuItemRequest(
                "Calories Test Item",
                "Test",
                new BigDecimal("42.00"),
                315,
                null,
                null,
                false,
                EnumSet.allOf(DayOfWeek.class),
                true
        ));

        mockMvc.perform(get("/api/public/menu"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$[*].name", hasItem("Calories Test Item")))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$[*].calories", hasItem(315)));
    }

    @Test
    void menuPhotoIsStoredAndServedFromPublicMenuEndpoint() throws Exception {
        byte[] photoBytes = "optimized-menu-photo".getBytes(java.nio.charset.StandardCharsets.UTF_8);
        MenuItem item = menuItemService.create(new MenuItemRequest(
                "Photo Test Item",
                "Test",
                new BigDecimal("42.00"),
                null,
                Base64.getEncoder().encodeToString(photoBytes),
                "image/webp",
                false,
                EnumSet.allOf(DayOfWeek.class),
                true
        ));

        mockMvc.perform(get("/api/public/menu/" + item.getId() + "/photo"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().contentType("image/webp"))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .content().bytes(photoBytes));

        mockMvc.perform(get("/api/public/menu"))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$[?(@.name == 'Photo Test Item')].photoUrl", hasItem("/api/public/menu/" + item.getId() + "/photo")))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers
                        .jsonPath("$[?(@.name == 'Photo Test Item')].photoData").doesNotExist());
    }

    @Test
    void dailyClosingTotalsPaymentsRefundsAndCanBeReopened() {
        MenuItem item = new MenuItem();
        item.setItemCode("CLOSE-TEST");
        item.setName("Closing Test Item");
        item.setCategory("Test");
        item.setPrice(new BigDecimal("12.00"));
        item.setAvailableDays(EnumSet.allOf(DayOfWeek.class));
        item.setActive(true);
        item = menuItemRepository.save(item);

        LocalDateTime paidAt = LocalDateTime.now();
        Order order = new Order();
        order.setTableNumber(1);
        order.setMenuItem(item);
        order.setQuantity(2);
        order.setPriceAtOrder(new BigDecimal("12.00"));
        order.setStatus(Order.OrderStatus.PAID);
        order.setPaidAt(paidAt);
        order.setPaymentMethod(Order.PaymentMethod.UPI);
        order.setPaymentReference("history-test-payment");
        order.setCustomerName("Test Customer");
        order.setCustomerMobile("9876543210");
        order.setTimestamp(paidAt);
        order = orderRepository.save(order);

        var paidHistory = orderService.getPaidOrdersForTable(1);
        assertThat(paidHistory).extracting(Order::getPaymentReference).contains("history-test-payment");
        assertThat(paidHistory).extracting(Order::getCustomerName).contains("Test Customer");
        assertThat(paidHistory).extracting(Order::getCustomerMobile).contains("9876543210");

        LocalDate businessDate = LocalDate.now();
        var report = dailyClosingService.getReport(businessDate);
        assertThat(report.upiSales()).isEqualByComparingTo("24.00");
        assertThat(report.grossSales()).isEqualByComparingTo("24.00");

        report = dailyClosingService.recordRefund(order.getId(), new RefundRequest(new BigDecimal("5.00"), "Test refund"), "manager");
        assertThat(report.refunds()).isEqualByComparingTo("5.00");
        assertThat(report.netSales()).isEqualByComparingTo("19.00");

        report = dailyClosingService.closeDay(businessDate, "manager");
        assertThat(report.closed()).isTrue();
        report = dailyClosingService.reopenDay(businessDate, "manager");
        assertThat(report.closed()).isFalse();
    }

    @Test
    void seededStaffPasswordsAreCurrent() {
        assertThat(passwordEncoder.matches(
                "mngr@2026",
                userRepository.findByUsername("manager").orElseThrow().getPassword()
        )).isTrue();
        assertThat(passwordEncoder.matches(
                "admn@2026",
                userRepository.findByUsername("admin").orElseThrow().getPassword()
        )).isTrue();
    }
}
