package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.ProfileUpdateRequest;
import com.example.intelligentresume.dto.UserResponse;

public interface UserService {
    long getUserCount();
    UserResponse getUserByEmail(String email);
    UserResponse getUserById(Long id);
    UserResponse getProfile();
    UserResponse updateProfile(ProfileUpdateRequest request);
}

