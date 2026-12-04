package com.chandan.employee_service_portal.config;

import com.chandan.employee_service_portal.model.User;
import com.chandan.employee_service_portal.repository.UserRepository;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

@Configuration
public class AdminUserInitializer {

    private static final Logger log = LoggerFactory.getLogger(AdminUserInitializer.class);

    @Bean
    CommandLineRunner createAdminUser(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${app.admin.email:}") String adminEmail,
            @Value("${app.admin.password:}") String adminPassword) {

        return args -> {
            if (adminEmail.isBlank() || adminPassword.isBlank()) {
                log.info("Initial admin user seeding skipped (APP_ADMIN_EMAIL / APP_ADMIN_PASSWORD not set).");
                return;
            }

            String email = adminEmail.trim().toLowerCase();

            if (userRepository.findByEmail(email).isEmpty()) {
                User admin = new User(
                        email,
                        passwordEncoder.encode(adminPassword),
                        "ADMIN"
                );

                userRepository.save(admin);
                log.info("Initial admin user created for {}", email);
            }
        };
    }
}
