package com.example.intelligentresume.dto;

import jakarta.validation.constraints.NotBlank;

public class UserStatusUpdateRequest {

    @NotBlank(message = "Account status is required")
    private String status;

    public UserStatusUpdateRequest() {
    }

    public UserStatusUpdateRequest(String status) {
        this.status = status;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
