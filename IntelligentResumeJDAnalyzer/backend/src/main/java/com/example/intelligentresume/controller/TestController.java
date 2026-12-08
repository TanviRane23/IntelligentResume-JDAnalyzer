package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.security.JwtUtil;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.Set;

/**
 * Controller for basic backend connectivity and health verification.
 */
@RestController
@RequestMapping("/api")
public class TestController {

    private final JwtUtil jwtUtil;

    public TestController(JwtUtil jwtUtil) {
        this.jwtUtil = jwtUtil;
    }

    /**
     * Test endpoint for verifying backend connectivity.
     * Accessible via GET /api/test
     *
     * @return ApiResponse confirming backend status
     */
    @GetMapping("/test")
    public ResponseEntity<ApiResponse<Void>> testConnection() {
        ApiResponse<Void> response = new ApiResponse<>(
                true,
                "Intelligent Resume JD Analyzer backend is running"
        );
        return ResponseEntity.ok(response);
    }

    /**
     * Public health status endpoint.
     * Accessible via GET /api/health
     */
    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, String>>> health() {
        return ResponseEntity.ok(ApiResponse.success(
                "Service is healthy",
                Map.of(
                        "status", "UP",
                        "service", "Intelligent Resume JD Analyzer"
                )
        ));
    }

    /**
     * Test helper endpoint to generate a verifiably expired JWT token for security test suites.
     * Accessible via GET /api/test/expired-token
     */
    @GetMapping("/test/expired-token")
    public ResponseEntity<ApiResponse<String>> generateExpiredToken(
            @RequestParam(defaultValue = "expired.user@example.com") String email) {
        String token = jwtUtil.generateExpiredToken(email, Set.of("ROLE_USER"), 999999L);
        return ResponseEntity.ok(ApiResponse.success("Expired token generated successfully", token));
    }
}

