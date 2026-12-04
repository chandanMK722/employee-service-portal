package com.chandan.employee_service_portal.controller;

import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;
import com.chandan.employee_service_portal.service.EmployeeService;
import com.chandan.employee_service_portal.model.Employee;
import com.chandan.employee_service_portal.repository.EmployeeRepository;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/employees")
public class EmployeeController {
    private final EmployeeService employeeService;

    public EmployeeController(EmployeeService employeeService) {
        this.employeeService = employeeService;
   }
    @PostMapping
    public Employee createEmployee(@Valid @RequestBody Employee employee) {
        return employeeService.createEmployee(employee);
    }

    @GetMapping
    public List<Employee> getAllEmployees() {
        return employeeService.getAllEmployees();
    }

    @GetMapping("/{id}")
public Employee getEmployeeById(@PathVariable String id) {
    return employeeService.getEmployeeById(id);
}

    @PutMapping("/{id}")
public Employee updateEmployee(
        @PathVariable String id,
        @Valid @RequestBody Employee updatedEmployee) {
    return employeeService.updateEmployee(id, updatedEmployee);
}

    @DeleteMapping("/{id}")
public String deleteEmployee(@PathVariable String id) {
    return employeeService.deleteEmployee(id);
}

}
