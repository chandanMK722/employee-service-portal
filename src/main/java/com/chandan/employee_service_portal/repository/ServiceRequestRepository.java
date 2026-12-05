package com.chandan.employee_service_portal.repository;

import com.chandan.employee_service_portal.model.ServiceRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ServiceRequestRepository
        extends MongoRepository<ServiceRequest, String> {

    List<ServiceRequest> findByRequestedBy(String requestedBy);

    List<ServiceRequest> findByRequestedByAndStatus(String requestedBy, String status);

    List<ServiceRequest> findByRequestedByAndCategoryIgnoreCase(String requestedBy, String category);

    List<ServiceRequest> findByRequestedByAndStatusAndCategoryIgnoreCase(
            String requestedBy, String status, String category);

    List<ServiceRequest> findByStatus(String status);

    List<ServiceRequest> findByCategoryIgnoreCase(String category);

    List<ServiceRequest> findByStatusAndCategoryIgnoreCase(String status, String category);
}
