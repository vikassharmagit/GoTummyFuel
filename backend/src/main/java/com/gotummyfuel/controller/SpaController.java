package com.gotummyfuel.controller;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping(value = {
            "/",
            "/login",
            "/order/{tableNumber}",
            "/purchases",
            "/admin/dashboard"
    })
    public String forwardToIndex() {
        return "forward:/index.html";
    }
}
