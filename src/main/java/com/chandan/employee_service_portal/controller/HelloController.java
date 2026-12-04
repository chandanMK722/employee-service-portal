package com.chandan.employee_service_portal.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class HelloController{
    @GetMapping("/api/hello")
    public String hello(){
        return "Employee Service Portal is running";
    }
}