package com.chandan.employee_service_portal;

import com.chandan.employee_service_portal.model.Employee;
import com.chandan.employee_service_portal.model.User;
import com.chandan.employee_service_portal.repository.EmployeeRepository;
import com.chandan.employee_service_portal.repository.UserRepository;
import com.chandan.employee_service_portal.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.argThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AuthAndEmployeeSecurityTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private UserRepository userRepository;

    @MockitoBean
    private EmployeeRepository employeeRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(SecurityMockMvcConfigurers.springSecurity())
                .build();
    }

    @Test
    void adminCanRegisterEmployeeWithoutExposingPassword() throws Exception {
        when(userRepository.findByEmail("john@company.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "John@Company.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("john@company.com"))
                .andExpect(jsonPath("$.role").value("EMPLOYEE"))
                .andExpect(jsonPath("$.password").doesNotExist());

        verify(userRepository).save(argThat(user ->
                "john@company.com".equals(user.getEmail())
                        && "EMPLOYEE".equals(user.getRole())
                        && passwordEncoder.matches("Password123!", user.getPassword())));
    }

    @Test
    void registeringDuplicateEmailReturnsConflict() throws Exception {
        when(userRepository.findByEmail("john@company.com"))
                .thenReturn(Optional.of(new User("john@company.com", "encoded", "EMPLOYEE")));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "john@company.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isConflict());
    }

    @Test
    void employeeCannotRegisterUser() throws Exception {
        String employeeToken = jwtService.generateToken("john@company.com", "EMPLOYEE");

        mockMvc.perform(post("/api/auth/register")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "other@company.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isForbidden());
    }

    @Test
    void unauthenticatedCannotRegisterUser() throws Exception {
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "email": "other@company.com",
                                  "password": "Password123!"
                                }
                                """))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void adminCanAccessEmployeesEndpoint() throws Exception {
        when(employeeRepository.findAll()).thenReturn(
                List.of(new Employee("John", "john@company.com", "IT", "Developer")));

        String adminToken = jwtService.generateToken("admin@company.com", "ADMIN");

        mockMvc.perform(get("/api/employees")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void employeeCannotAccessEmployeesEndpoints() throws Exception {
        String employeeToken = jwtService.generateToken("john@company.com", "EMPLOYEE");

        mockMvc.perform(get("/api/employees")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/employees")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "name": "Jane",
                                  "email": "jane@company.com",
                                  "department": "HR",
                                  "jobTitle": "Specialist"
                                }
                                """))
                .andExpect(status().isForbidden());
    }
}
