package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.AuthResponse;
import com.example.intelligentresume.dto.LoginRequest;
import com.example.intelligentresume.dto.RegisterRequest;
import com.example.intelligentresume.dto.UserResponse;

public interface AuthService {
    AuthResponse register(RegisterRequest request);
    AuthResponse login(LoginRequest request);
    UserResponse getProfile();
    ApiResponse<Void> logout();
}
