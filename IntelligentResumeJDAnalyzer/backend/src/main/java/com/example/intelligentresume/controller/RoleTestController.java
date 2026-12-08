package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.security.SecurityUtil;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api")
public class RoleTestController {

    private final SecurityUtil securityUtil;

    public RoleTestController(SecurityUtil securityUtil) {
        this.securityUtil = securityUtil;
    }

    /**
     * User endpoint: accessible to any authenticated user with ROLE_USER, ROLE_RECRUITER, or ROLE_ADMIN
     */
    @GetMapping("/user/dashboard-check")
    @PreAuthorize("hasAnyRole('USER', 'RECRUITER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> userCheck() {
        return ResponseEntity.ok(ApiResponse.success(
                "Access granted to User endpoint",
                Map.of(
                        "access", "USER_LEVEL",
                        "user", securityUtil.getCurrentUserEmail()
                )
        ));
    }

    /**
     * Recruiter endpoint: accessible only to ROLE_RECRUITER or ROLE_ADMIN
     */
    @GetMapping("/recruiter/check")
    @PreAuthorize("hasAnyRole('RECRUITER', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> recruiterCheck() {
        return ResponseEntity.ok(ApiResponse.success(
                "Access granted to Recruiter endpoint",
                Map.of(
                        "access", "RECRUITER_LEVEL",
                        "user", securityUtil.getCurrentUserEmail()
                )
        ));
    }

    /**
     * Admin endpoint: accessible ONLY to ROLE_ADMIN
     */
    @GetMapping("/admin/check")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, String>>> adminCheck() {
        return ResponseEntity.ok(ApiResponse.success(
                "Access granted to Admin endpoint",
                Map.of(
                        "access", "ADMIN_LEVEL",
                        "user", securityUtil.getCurrentUserEmail()
                )
        ));
    }

    /**
     * Ownership verification test: checks that an authenticated user can only access their own user data
     */
    @GetMapping("/users/{userId}/ownership-check")
    public ResponseEntity<ApiResponse<Map<String, Object>>> ownershipCheck(@PathVariable Long userId) {
        securityUtil.verifyOwnership(userId);
        return ResponseEntity.ok(ApiResponse.success(
                "Ownership verified successfully",
                Map.of(
                        "targetUserId", userId,
                        "currentUserId", securityUtil.getCurrentUserId(),
                        "status", "VERIFIED_OWNER"
                )
        ));
    }
}
