package com.chandan.employee_service_portal.dto;

import java.util.Map;

public class RequestStatsResponse {

    private long total;
    private Map<String, Long> byStatus;
    private Map<String, Long> byCategory;

    public RequestStatsResponse(
            long total,
            Map<String, Long> byStatus,
            Map<String, Long> byCategory) {
        this.total = total;
        this.byStatus = byStatus;
        this.byCategory = byCategory;
    }

    public long getTotal() {
        return total;
    }

    public Map<String, Long> getByStatus() {
        return byStatus;
    }

    public Map<String, Long> getByCategory() {
        return byCategory;
    }
}
