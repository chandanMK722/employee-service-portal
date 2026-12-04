package com.chandan.employee_service_portal.repository;

import org.springframework.data.mongodb.repository.MongoRepository;
import com.chandan.employee_service_portal.model.Employee;

public interface EmployeeRepository extends MongoRepository<Employee, String> {
    
}
