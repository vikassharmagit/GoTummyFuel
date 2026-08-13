package com.gotummyfuel.controller;

import com.gotummyfuel.dto.AdminSummaryResponse;
import com.gotummyfuel.entity.Order;
import com.gotummyfuel.service.AdminService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    @Autowired
    private AdminService adminService;

    @GetMapping("/summary")
    public ResponseEntity<AdminSummaryResponse> getDailySummary() {
        return ResponseEntity.ok(adminService.getDailySummary());
    }

    @GetMapping("/orders")
    public ResponseEntity<List<Order>> getAllOrders() {
        return ResponseEntity.ok(adminService.getAllOrders());
    }
}
