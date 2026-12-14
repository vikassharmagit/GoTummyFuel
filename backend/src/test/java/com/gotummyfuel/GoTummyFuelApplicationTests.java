package com.gotummyfuel;

import com.gotummyfuel.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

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

    @Test
    void contextLoads() {
    }

    @Test
    void publicMenuIsAvailableWithoutStaffLogin() throws Exception {
        mockMvc.perform(get("/api/public/menu"))
                .andExpect(status().isOk());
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
