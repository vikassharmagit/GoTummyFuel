package com.gotummyfuel.dto;

import java.math.BigDecimal;

public record RefundRequest(BigDecimal amount, String reason) {}
