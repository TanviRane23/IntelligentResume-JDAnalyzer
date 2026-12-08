package com.example.intelligentresume.dto;

import java.util.Set;

public class AuthResponse {

    private String token;
    private String type = "Bearer";
    private Long userId;
    private String fullName;
    private String email;
    private Set<String> roles;
    private Long expiresIn;

    public AuthResponse() {
    }

    public AuthResponse(String token, Long userId, String fullName, String email, Set<String> roles, Long expiresIn) {
        this.token = token;
        this.type = "Bearer";
        this.userId = userId;
        this.fullName = fullName;
        this.email = email;
        this.roles = roles;
        this.expiresIn = expiresIn;
    }

    public String getToken() {
        return token;
    }

    public void setToken(String token) {
        this.token = token;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public Set<String> getRoles() {
        return roles;
    }

    public void setRoles(Set<String> roles) {
        this.roles = roles;
    }

    public Long getExpiresIn() {
        return expiresIn;
    }

    public void setExpiresIn(Long expiresIn) {
        this.expiresIn = expiresIn;
    }
}
