package com.gotummyfuel.service;

import com.gotummyfuel.entity.CustomerContact;
import com.gotummyfuel.repository.CustomerContactRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;

@Service
public class CustomerContactService {
    private final CustomerContactRepository customerContactRepository;

    @Value("${menu.time-zone:Asia/Kolkata}")
    private String menuTimeZone;

    public CustomerContactService(CustomerContactRepository customerContactRepository) {
        this.customerContactRepository = customerContactRepository;
    }

    public void recordMobileNumber(String mobileNumber) {
        if (mobileNumber == null || !mobileNumber.matches("\\d{10}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Enter a valid 10-digit mobile number");
        }

        LocalDateTime now = ZonedDateTime.now(ZoneId.of(menuTimeZone)).toLocalDateTime();
        CustomerContact contact = customerContactRepository.findByMobileNumber(mobileNumber)
                .orElseGet(() -> new CustomerContact(mobileNumber, now));
        contact.setLastSeenAt(now);
        customerContactRepository.save(contact);
    }
}
