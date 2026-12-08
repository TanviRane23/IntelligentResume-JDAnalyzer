package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.*;

import java.util.List;

public interface AdminService {

    AdminSystemStatsResponse getSystemStats();

    List<UserResponse> getAllUsers();

    UserResponse getUserById(Long id);

    UserResponse updateUserStatus(Long id, UserStatusUpdateRequest request);

    List<SkillResponse> getAllSkills();

    SkillResponse createSkill(SkillRequest request);

    SkillResponse updateSkill(Long id, SkillRequest request);

    void deleteSkill(Long id);
}
