package com.gotummyfuel.repository;

import com.gotummyfuel.entity.PurchaseItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PurchaseItemRepository extends JpaRepository<PurchaseItem, Long> {
    List<PurchaseItem> findByActiveTrue();
    List<PurchaseItem> findByCategoryAndActiveTrue(String category);
}
