package com.chandan.employee_service_portal.controller;

import com.chandan.employee_service_portal.dto.UpdateRequestStatusRequest;
import com.chandan.employee_service_portal.model.ServiceRequest;
import com.chandan.employee_service_portal.service.ServiceRequestService;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/requests")
public class ServiceRequestController {

    private final ServiceRequestService service;

    public ServiceRequestController(ServiceRequestService service) {
        this.service = service;
    }

    @PostMapping
    public ServiceRequest createRequest(
            @RequestBody ServiceRequest request,
            Authentication authentication) {

        return service.createRequest(
                authentication.getName(), request);
    }

    @GetMapping("/my")
    public List<ServiceRequest> getMyRequests(
            Authentication authentication) {

        return service.getMyRequests(authentication.getName());
    }

    @GetMapping("/admin")
    public List<ServiceRequest> getAllRequests() {
        return service.getAllRequests();
    }

    @PatchMapping("/admin/{id}/status")
    public ServiceRequest updateRequestStatus(
            @PathVariable String id,
            @Valid @RequestBody UpdateRequestStatusRequest request,
            Authentication authentication) {

        return service.updateRequestStatus(
                id,
                request.getStatus(),
                request.getAdminRemarks(),
                authentication.getName());
    }
}
