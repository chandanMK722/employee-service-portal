package com.chandan.employee_service_portal;

import com.chandan.employee_service_portal.model.ServiceRequest;
import com.chandan.employee_service_portal.repository.ServiceRequestRepository;
import com.chandan.employee_service_portal.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class ServiceRequestAdminTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JwtService jwtService;

    @MockitoBean
    private ServiceRequestRepository serviceRequestRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    @Test
    void adminCanViewAllRequests() throws Exception {
        ServiceRequest req1 = new ServiceRequest("Laptop issue", "Won't boot", "IT", "emp1@company.com");
        ServiceRequest req2 = new ServiceRequest("Leave query", "Balance check", "HR", "emp2@company.com");
        when(serviceRequestRepository.findAll()).thenReturn(List.of(req1, req2));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(get("/api/requests/admin")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(2))
                .andExpect(jsonPath("$[0].requestedBy").value("emp1@company.com"))
                .andExpect(jsonPath("$[1].requestedBy").value("emp2@company.com"));
    }

    @Test
    void employeeCannotViewAllRequests() throws Exception {
        String employeeToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");

        mockMvc.perform(get("/api/requests/admin")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void unauthenticatedCannotViewAllRequests() throws Exception {
        mockMvc.perform(get("/api/requests/admin"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanApprovePendingRequest() throws Exception {
        ServiceRequest pending = new ServiceRequest("Laptop issue", "Won't boot", "IT", "emp1@company.com");
        when(serviceRequestRepository.findById("req-1")).thenReturn(Optional.of(pending));
        when(serviceRequestRepository.save(any(ServiceRequest.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(patch("/api/requests/admin/req-1/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "APPROVED",
                                  "adminRemarks": "Replacement laptop assigned"
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("APPROVED"))
                .andExpect(jsonPath("$.adminRemarks").value("Replacement laptop assigned"))
                .andExpect(jsonPath("$.reviewedBy").value("admin@company.com"));
    }

    @Test
    void employeeCannotUpdateRequestStatus() throws Exception {
        String employeeToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");

        mockMvc.perform(patch("/api/requests/admin/req-1/status")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "APPROVED"
                                }
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void updatingMissingRequestReturnsNotFound() throws Exception {
        when(serviceRequestRepository.findById("missing-id")).thenReturn(Optional.empty());
        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(patch("/api/requests/admin/missing-id/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "REJECTED",
                                  "adminRemarks": "Invalid request"
                                }
                                """))
                .andExpect(status().isNotFound());
    }

    @Test
    void cannotUpdateAlreadyFinalizedRequest() throws Exception {
        ServiceRequest approved = new ServiceRequest("Laptop issue", "Won't boot", "IT", "emp1@company.com");
        approved.setStatus("APPROVED");
        when(serviceRequestRepository.findById("req-2")).thenReturn(Optional.of(approved));
        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(patch("/api/requests/admin/req-2/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "status": "REJECTED"
                                }
                                """))
                .andExpect(status().isBadRequest());
    }

    @Test
    void adminCanViewRequestStats() throws Exception {
        ServiceRequest r1 = new ServiceRequest("Laptop", "Broken", "IT", "emp1@company.com");
        ServiceRequest r2 = new ServiceRequest("Leave", "Query", "HR", "emp2@company.com");
        r2.setStatus("APPROVED");
        ServiceRequest r3 = new ServiceRequest("VPN", "Access", "IT", "emp3@company.com");
        r3.setStatus("REJECTED");

        when(serviceRequestRepository.findAll()).thenReturn(List.of(r1, r2, r3));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(get("/api/requests/admin/stats")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(3))
                .andExpect(jsonPath("$.byStatus.PENDING").value(1))
                .andExpect(jsonPath("$.byStatus.IN_PROGRESS").value(0))
                .andExpect(jsonPath("$.byStatus.APPROVED").value(1))
                .andExpect(jsonPath("$.byStatus.REJECTED").value(1))
                .andExpect(jsonPath("$.byCategory.IT").value(2))
                .andExpect(jsonPath("$.byCategory.HR").value(1));
    }

    @Test
    void employeeCannotViewRequestStats() throws Exception {
        String employeeToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");

        mockMvc.perform(get("/api/requests/admin/stats")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden());
    }
}
