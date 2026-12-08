package com.example.intelligentresume.security;

import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

import java.util.Objects;

@Component
public class SecurityUtil {

    public CustomUserDetails getCurrentUserDetails() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails userDetails) {
            return userDetails;
        }
        return null;
    }

    public Long getCurrentUserId() {
        CustomUserDetails userDetails = getCurrentUserDetails();
        return userDetails != null ? userDetails.getId() : null;
    }

    public String getCurrentUserEmail() {
        CustomUserDetails userDetails = getCurrentUserDetails();
        return userDetails != null ? userDetails.getUsername() : null;
    }

    public boolean isCurrentUserAdmin() {
        return hasRole("ROLE_ADMIN");
    }

    public boolean hasRole(String role) {
        CustomUserDetails userDetails = getCurrentUserDetails();
        if (userDetails == null) return false;
        String target = role.startsWith("ROLE_") ? role : "ROLE_" + role;
        return userDetails.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals(target));
    }

    /**
     * Enforces ownership constraint: User can only access their own data,
     * unless they hold the ADMIN role.
     *
     * @param resourceOwnerId The user_id that owns the target resource
     */
    public void verifyOwnership(Long resourceOwnerId) {
        if (isCurrentUserAdmin()) {
            return; // Admins have elevated access
        }
        Long currentUserId = getCurrentUserId();
        if (currentUserId == null || !Objects.equals(currentUserId, resourceOwnerId)) {
            throw new AccessDeniedException("Access denied: You do not have permission to access another user's resources.");
        }
    }
}
