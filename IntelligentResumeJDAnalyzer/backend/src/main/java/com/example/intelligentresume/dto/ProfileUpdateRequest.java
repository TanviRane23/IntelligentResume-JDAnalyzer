package com.example.intelligentresume.dto;

import jakarta.validation.constraints.Size;

public class ProfileUpdateRequest {

    @Size(max = 150, message = "Full name cannot exceed 150 characters")
    private String fullName;

    @Size(max = 30, message = "Phone cannot exceed 30 characters")
    private String phone;

    @Size(max = 150, message = "Location cannot exceed 150 characters")
    private String location;

    @jakarta.validation.constraints.Email(message = "Please provide a valid email address")
    private String email;

    public ProfileUpdateRequest() {
    }

    public ProfileUpdateRequest(String fullName, String phone, String location) {
        this.fullName = fullName;
        this.phone = phone;
        this.location = location;
    }

    public ProfileUpdateRequest(String fullName, String phone, String location, String email) {
        this.fullName = fullName;
        this.phone = phone;
        this.location = location;
        this.email = email;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getLocation() {
        return location;
    }

    public void setLocation(String location) {
        this.location = location;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }
}
