package com.chandan.employee_service_portal.service;

import com.chandan.employee_service_portal.model.Employee;
import com.chandan.employee_service_portal.repository.EmployeeRepository;
import org.springframework.stereotype.Service;
import java.util.List;
import com.chandan.employee_service_portal.exception.ResourceNotFoundException;

@Service
public class EmployeeService {

    private final EmployeeRepository employeeRepository;

    public EmployeeService(EmployeeRepository employeeRepository) {
        this.employeeRepository = employeeRepository;
    }

    public Employee createEmployee(Employee employee) {
        return employeeRepository.save(employee);
    }

    public List<Employee> getAllEmployees() {
        return employeeRepository.findAll();
    }

    public Employee getEmployeeById(String id) {
        return employeeRepository.findById(id)
            .orElseThrow(() ->
                new ResourceNotFoundException("Employee not found with id: " + id));
    }

    public Employee updateEmployee(String id, Employee updatedEmployee) {
        Employee existing = getEmployeeById(id);

        existing.setName(updatedEmployee.getName());
        existing.setEmail(updatedEmployee.getEmail());
        existing.setDepartment(updatedEmployee.getDepartment());
        existing.setJobTitle(updatedEmployee.getJobTitle());

        return employeeRepository.save(existing);
        }

    public String deleteEmployee(String id) {
        Employee existing = getEmployeeById(id);
        employeeRepository.deleteById(existing.getId());
        return "Employee deleted successfully";
    }
}