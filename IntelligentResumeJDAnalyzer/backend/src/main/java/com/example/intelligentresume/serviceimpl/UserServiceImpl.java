package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.ProfileUpdateRequest;
import com.example.intelligentresume.dto.UserResponse;
import com.example.intelligentresume.entity.Role;
import com.example.intelligentresume.entity.User;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.exception.ValidationException;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.UserService;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
public class UserServiceImpl implements UserService {

    private final UserRepository userRepository;
    private final SecurityUtil securityUtil;

    public UserServiceImpl(UserRepository userRepository, SecurityUtil securityUtil) {
        this.userRepository = userRepository;
        this.securityUtil = securityUtil;
    }

    @Override
    public long getUserCount() {
        return userRepository.count();
    }

    @Override
    public UserResponse getUserByEmail(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User", "email", email));
        return mapToResponse(user);
    }

    @Override
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return mapToResponse(user);
    }

    @Override
    public UserResponse getProfile() {
        Long currentUserId = securityUtil.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccessDeniedException("User must be authenticated to view profile.");
        }
        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUserId));
        return mapToResponse(user);
    }

    @Override
    @Transactional
    public UserResponse updateProfile(ProfileUpdateRequest request) {
        Long currentUserId = securityUtil.getCurrentUserId();
        if (currentUserId == null) {
            throw new AccessDeniedException("User must be authenticated to update profile.");
        }
        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUserId));

        if (request != null) {
            if (request.getFullName() != null && !request.getFullName().trim().isEmpty()) {
                user.setFullName(request.getFullName().trim());
            }
            if (request.getEmail() != null && !request.getEmail().trim().isEmpty()) {
                String newEmail = request.getEmail().trim().toLowerCase();
                if (!newEmail.equals(user.getEmail().toLowerCase())) {
                    if (userRepository.existsByEmail(newEmail)) {
                        throw new ValidationException("Email address is already in use by another account.");
                    }
                    user.setEmail(newEmail);
                }
            }
            if (request.getPhone() != null) {
                user.setPhone(request.getPhone().trim());
            }
            if (request.getLocation() != null) {
                user.setLocation(request.getLocation().trim());
            }
        }

        User saved = userRepository.save(user);
        return mapToResponse(saved);
    }

    private UserResponse mapToResponse(User user) {
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getLocation(),
                user.getStatus().name(),
                user.getRoles().stream().map(Role::getName).collect(Collectors.toSet()),
                user.getCreatedAt(),
                user.getUpdatedAt()
        );
    }
}

