package com.gotummyfuel.repository;

import com.gotummyfuel.entity.CustomerContact;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface CustomerContactRepository extends JpaRepository<CustomerContact, Long> {
    Optional<CustomerContact> findByMobileNumber(String mobileNumber);
}
