package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.*;
import com.example.intelligentresume.service.AdminService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    /**
     * System statistics endpoint for administrators.
     * GET /api/admin/stats
     */
    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<AdminSystemStatsResponse>> getSystemStats() {
        AdminSystemStatsResponse stats = adminService.getSystemStats();
        return ResponseEntity.ok(ApiResponse.success("System statistics retrieved successfully", stats));
    }

    /**
     * User overview endpoint for administrators.
     * GET /api/admin/users
     */
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<UserResponse>>> getAllUsers() {
        List<UserResponse> users = adminService.getAllUsers();
        return ResponseEntity.ok(ApiResponse.success("User overview retrieved successfully", users));
    }

    /**
     * Specific user details for administrators.
     * GET /api/admin/users/{id}
     */
    @GetMapping("/users/{id}")
    public ResponseEntity<ApiResponse<UserResponse>> getUserById(@PathVariable Long id) {
        UserResponse user = adminService.getUserById(id);
        return ResponseEntity.ok(ApiResponse.success("User details retrieved successfully", user));
    }

    /**
     * Account status management (ACTIVE, INACTIVE, SUSPENDED).
     * PATCH /api/admin/users/{id}/status
     */
    @PatchMapping("/users/{id}/status")
    public ResponseEntity<ApiResponse<UserResponse>> updateUserStatus(
            @PathVariable Long id,
            @Valid @RequestBody UserStatusUpdateRequest request) {
        UserResponse updated = adminService.updateUserStatus(id, request);
        return ResponseEntity.ok(ApiResponse.success("User account status updated successfully", updated));
    }

    /**
     * View all skills in catalog (including inactive).
     * GET /api/admin/skills
     */
    @GetMapping("/skills")
    public ResponseEntity<ApiResponse<List<SkillResponse>>> getAllSkills() {
        List<SkillResponse> skills = adminService.getAllSkills();
        return ResponseEntity.ok(ApiResponse.success("Skill catalog retrieved successfully", skills));
    }

    /**
     * Create a new skill in the catalog.
     * POST /api/admin/skills
     */
    @PostMapping("/skills")
    public ResponseEntity<ApiResponse<SkillResponse>> createSkill(
            @Valid @RequestBody SkillRequest request) {
        SkillResponse created = adminService.createSkill(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Skill created successfully", created));
    }

    /**
     * Update an existing skill in the catalog.
     * PUT /api/admin/skills/{id}
     */
    @PutMapping("/skills/{id}")
    public ResponseEntity<ApiResponse<SkillResponse>> updateSkill(
            @PathVariable Long id,
            @Valid @RequestBody SkillRequest request) {
        SkillResponse updated = adminService.updateSkill(id, request);
        return ResponseEntity.ok(ApiResponse.success("Skill updated successfully", updated));
    }

    /**
     * Delete or deactivate a skill in the catalog.
     * DELETE /api/admin/skills/{id}
     */
    @DeleteMapping("/skills/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteSkill(@PathVariable Long id) {
        adminService.deleteSkill(id);
        return ResponseEntity.ok(ApiResponse.success("Skill removed or deactivated successfully", null));
    }
}
