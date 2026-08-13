package com.gotummyfuel.dto;

import lombok.Data;

@Data
public class OrderRequest {
    private Integer tableNumber;
    private Long menuItemId;
    private Integer quantity;
}
