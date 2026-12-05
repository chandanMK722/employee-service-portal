package com.chandan.employee_service_portal;

import com.chandan.employee_service_portal.model.ServiceRequest;
import com.chandan.employee_service_portal.repository.ServiceRequestRepository;
import com.chandan.employee_service_portal.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.Optional;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class ServiceRequestLifecycleTest {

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
    void adminCanFilterRequestsByStatusAndCategory() throws Exception {
        ServiceRequest pendingIt = new ServiceRequest("VPN", "Need VPN", "IT", "emp1@company.com");
        when(serviceRequestRepository.findByStatusAndCategoryIgnoreCase("PENDING", "IT"))
                .thenReturn(List.of(pendingIt));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(get("/api/requests/admin")
                        .param("status", "PENDING")
                        .param("category", "IT")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].title").value("VPN"));
    }

    @Test
    void employeeCanFilterOwnRequestsByStatus() throws Exception {
        ServiceRequest approved = new ServiceRequest("Monitor", "Dual setup", "IT", "emp1@company.com");
        approved.setStatus("APPROVED");
        when(serviceRequestRepository.findByRequestedByAndStatus("emp1@company.com", "APPROVED"))
                .thenReturn(List.of(approved));

        String employeeToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");

        mockMvc.perform(get("/api/requests/my")
                        .param("status", "APPROVED")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1))
                .andExpect(jsonPath("$[0].status").value("APPROVED"));
    }

    @Test
    void invalidStatusFilterReturnsBadRequest() throws Exception {
        String employeeToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");

        mockMvc.perform(get("/api/requests/my")
                        .param("status", "NOT_A_STATUS")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void ownerAndAdminCanViewSingleRequestWhileOtherEmployeeIsForbidden() throws Exception {
        ServiceRequest req = new ServiceRequest("Laptop", "Battery issue", "IT", "emp1@company.com");
        when(serviceRequestRepository.findById("req-1")).thenReturn(Optional.of(req));

        String ownerToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");
        String otherToken = jwtService.generateToken("emp2@company.com", "EMPLOYEE");
        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(get("/api/requests/req-1")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Laptop"));

        mockMvc.perform(get("/api/requests/req-1")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/requests/req-1")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void ownerCanCancelPendingRequest() throws Exception {
        ServiceRequest pending = new ServiceRequest("Desk", "Broken chair", "Facility", "emp1@company.com");
        when(serviceRequestRepository.findById("req-1")).thenReturn(Optional.of(pending));

        String ownerToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");

        mockMvc.perform(delete("/api/requests/req-1")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Service request cancelled successfully"));

        verify(serviceRequestRepository).deleteById("req-1");
    }

    @Test
    void cannotCancelNonPendingRequestOrAnotherUsersRequest() throws Exception {
        ServiceRequest approved = new ServiceRequest("Desk", "Broken chair", "Facility", "emp1@company.com");
        approved.setStatus("APPROVED");
        when(serviceRequestRepository.findById("req-2")).thenReturn(Optional.of(approved));

        ServiceRequest pending = new ServiceRequest("Mouse", "Scroll issue", "IT", "emp1@company.com");
        when(serviceRequestRepository.findById("req-3")).thenReturn(Optional.of(pending));

        String ownerToken = jwtService.generateToken("emp1@company.com", "EMPLOYEE");
        String otherToken = jwtService.generateToken("emp2@company.com", "EMPLOYEE");

        mockMvc.perform(delete("/api/requests/req-2")
                        .header("Authorization", "Bearer " + ownerToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(delete("/api/requests/req-3")
                        .header("Authorization", "Bearer " + otherToken))
                .andExpect(status().isForbidden());
    }
}
