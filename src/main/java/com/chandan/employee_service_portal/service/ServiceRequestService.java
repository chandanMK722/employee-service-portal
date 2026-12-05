package com.chandan.employee_service_portal.service;

import com.chandan.employee_service_portal.dto.CreateServiceRequest;
import com.chandan.employee_service_portal.dto.RequestStatsResponse;
import com.chandan.employee_service_portal.exception.ResourceNotFoundException;
import com.chandan.employee_service_portal.model.RequestStatus;
import com.chandan.employee_service_portal.model.ServiceRequest;
import com.chandan.employee_service_portal.repository.ServiceRequestRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class ServiceRequestService {

    private final ServiceRequestRepository repository;

    public ServiceRequestService(ServiceRequestRepository repository) {
        this.repository = repository;
    }

    public ServiceRequest createRequest(
            String username, CreateServiceRequest request) {

        ServiceRequest newRequest = new ServiceRequest(
                request.getTitle().trim(),
                request.getDescription().trim(),
                request.getCategory().trim(),
                username
        );

        return repository.save(newRequest);
    }

    public List<ServiceRequest> getMyRequests(
            String username, RequestStatus status, String category) {

        String normalizedCategory = normalizeCategory(category);
        if (status != null && normalizedCategory != null) {
            return repository.findByRequestedByAndStatusAndCategoryIgnoreCase(
                    username, status.name(), normalizedCategory);
        }
        if (status != null) {
            return repository.findByRequestedByAndStatus(username, status.name());
        }
        if (normalizedCategory != null) {
            return repository.findByRequestedByAndCategoryIgnoreCase(username, normalizedCategory);
        }
        return repository.findByRequestedBy(username);
    }

    public List<ServiceRequest> getAllRequests(RequestStatus status, String category) {
        String normalizedCategory = normalizeCategory(category);
        if (status != null && normalizedCategory != null) {
            return repository.findByStatusAndCategoryIgnoreCase(status.name(), normalizedCategory);
        }
        if (status != null) {
            return repository.findByStatus(status.name());
        }
        if (normalizedCategory != null) {
            return repository.findByCategoryIgnoreCase(normalizedCategory);
        }
        return repository.findAll();
    }

    public ServiceRequest getRequestById(String requestId, String username, boolean isAdmin) {
        ServiceRequest existing = findRequestOrThrow(requestId);
        verifyAccess(existing, username, isAdmin, "You can only view your own requests");
        return existing;
    }

    public void deleteRequest(String requestId, String username, boolean isAdmin) {
        ServiceRequest existing = findRequestOrThrow(requestId);
        verifyAccess(existing, username, isAdmin, "You can only cancel your own requests");

        if (!RequestStatus.PENDING.name().equals(existing.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Only PENDING requests can be cancelled");
        }

        repository.deleteById(requestId);
    }

    public ServiceRequest updateRequestStatus(
            String requestId,
            RequestStatus newStatus,
            String adminRemarks,
            String adminUsername) {

        ServiceRequest existing = findRequestOrThrow(requestId);

        if (RequestStatus.APPROVED.name().equals(existing.getStatus())
                || RequestStatus.REJECTED.name().equals(existing.getStatus())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Request is already " + existing.getStatus());
        }

        if (newStatus == RequestStatus.PENDING) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Cannot revert request status to PENDING");
        }

        existing.setStatus(newStatus.name());
        existing.setAdminRemarks(adminRemarks);
        existing.setReviewedBy(adminUsername);
        existing.setUpdatedAt(LocalDateTime.now());

        return repository.save(existing);
    }

    public RequestStatsResponse getRequestStats() {
        List<ServiceRequest> allRequests = repository.findAll();

        Map<String, Long> byStatus = new LinkedHashMap<>();
        for (RequestStatus status : RequestStatus.values()) {
            byStatus.put(status.name(), 0L);
        }

        Map<String, Long> byCategory = new LinkedHashMap<>();
        for (ServiceRequest request : allRequests) {
            if (request.getStatus() != null) {
                byStatus.merge(request.getStatus(), 1L, Long::sum);
            }
            if (request.getCategory() != null && !request.getCategory().isBlank()) {
                byCategory.merge(request.getCategory(), 1L, Long::sum);
            }
        }

        return new RequestStatsResponse(allRequests.size(), byStatus, byCategory);
    }

    private ServiceRequest findRequestOrThrow(String requestId) {
        return repository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Service request not found with id: " + requestId));
    }

    private void verifyAccess(
            ServiceRequest request,
            String username,
            boolean isAdmin,
            String forbiddenMessage) {

        if (!isAdmin && !username.equals(request.getRequestedBy())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, forbiddenMessage);
        }
    }

    private String normalizeCategory(String category) {
        if (category == null || category.isBlank()) {
            return null;
        }
        return category.trim();
    }
}
