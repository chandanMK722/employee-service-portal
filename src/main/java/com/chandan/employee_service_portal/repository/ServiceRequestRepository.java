package com.chandan.employee_service_portal.repository;

import com.chandan.employee_service_portal.model.ServiceRequest;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ServiceRequestRepository
        extends MongoRepository<ServiceRequest, String> {

    List<ServiceRequest> findByRequestedBy(String requestedBy);
}