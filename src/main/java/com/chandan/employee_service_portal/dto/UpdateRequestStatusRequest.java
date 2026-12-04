package com.chandan.employee_service_portal.dto;

import com.chandan.employee_service_portal.model.RequestStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateRequestStatusRequest {

    @NotNull(message = "Status is required")
    private RequestStatus status;

    private String adminRemarks;

    public UpdateRequestStatusRequest() {
    }

    public RequestStatus getStatus() {
        return status;
    }

    public void setStatus(RequestStatus status) {
        this.status = status;
    }

    public String getAdminRemarks() {
        return adminRemarks;
    }

    public void setAdminRemarks(String adminRemarks) {
        this.adminRemarks = adminRemarks;
    }
}
