package com.chandan.employee_service_portal.service;

import com.chandan.employee_service_portal.exception.ResourceNotFoundException;
import com.chandan.employee_service_portal.model.RequestStatus;
import com.chandan.employee_service_portal.model.ServiceRequest;
import com.chandan.employee_service_portal.repository.ServiceRequestRepository;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class ServiceRequestService {

    private final ServiceRequestRepository repository;

    public ServiceRequestService(ServiceRequestRepository repository) {
        this.repository = repository;
    }

    public ServiceRequest createRequest(
            String username, ServiceRequest request) {

        ServiceRequest newRequest = new ServiceRequest(
                request.getTitle(),
                request.getDescription(),
                request.getCategory(),
                username
        );

        return repository.save(newRequest);
    }

    public List<ServiceRequest> getMyRequests(String username) {
        return repository.findByRequestedBy(username);
    }

    public List<ServiceRequest> getAllRequests() {
        return repository.findAll();
    }

    public ServiceRequest updateRequestStatus(
            String requestId,
            RequestStatus newStatus,
            String adminRemarks,
            String adminUsername) {

        ServiceRequest existing = repository.findById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Service request not found with id: " + requestId));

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
}