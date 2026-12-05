package com.chandan.employee_service_portal.controller;

import com.chandan.employee_service_portal.dto.CreateServiceRequest;
import com.chandan.employee_service_portal.dto.RequestStatsResponse;
import com.chandan.employee_service_portal.dto.UpdateRequestStatusRequest;
import com.chandan.employee_service_portal.model.RequestStatus;
import com.chandan.employee_service_portal.model.ServiceRequest;
import com.chandan.employee_service_portal.service.ServiceRequestService;

import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/requests")
public class ServiceRequestController {

    private final ServiceRequestService service;

    public ServiceRequestController(ServiceRequestService service) {
        this.service = service;
    }

    @PostMapping
    public ServiceRequest createRequest(
            @Valid @RequestBody CreateServiceRequest request,
            Authentication authentication) {

        return service.createRequest(
                authentication.getName(), request);
    }

    @GetMapping("/my")
    public List<ServiceRequest> getMyRequests(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) String category,
            Authentication authentication) {

        return service.getMyRequests(authentication.getName(), status, category);
    }

    @GetMapping("/{id}")
    public ServiceRequest getRequestById(
            @PathVariable String id,
            Authentication authentication) {

        return service.getRequestById(id, authentication.getName(), isAdmin(authentication));
    }

    @DeleteMapping("/{id}")
    public Map<String, String> deleteRequest(
            @PathVariable String id,
            Authentication authentication) {

        service.deleteRequest(id, authentication.getName(), isAdmin(authentication));
        return Map.of("message", "Service request cancelled successfully");
    }

    @GetMapping("/admin")
    public List<ServiceRequest> getAllRequests(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) String category) {

        return service.getAllRequests(status, category);
    }

    @GetMapping("/admin/stats")
    public RequestStatsResponse getRequestStats() {
        return service.getRequestStats();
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

    private boolean isAdmin(Authentication authentication) {
        return authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
    }
}
