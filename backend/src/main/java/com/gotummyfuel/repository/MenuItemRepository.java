package com.gotummyfuel.repository;

import com.gotummyfuel.entity.MenuItem;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.time.DayOfWeek;

public interface MenuItemRepository extends JpaRepository<MenuItem, Long> {
    List<MenuItem> findByActiveTrueOrderByCategoryAscNameAsc();
    List<MenuItem> findByActiveTrueAndAvailableDaysContainingOrderByCategoryAscNameAsc(DayOfWeek day);
    List<MenuItem> findAllByOrderByCategoryAscNameAsc();
    boolean existsByName(String name);
    boolean existsByItemCode(String itemCode);
}
