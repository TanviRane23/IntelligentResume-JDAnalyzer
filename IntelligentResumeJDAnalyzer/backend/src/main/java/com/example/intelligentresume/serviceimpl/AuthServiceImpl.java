package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.AuthResponse;
import com.example.intelligentresume.dto.LoginRequest;
import com.example.intelligentresume.dto.RegisterRequest;
import com.example.intelligentresume.dto.UserResponse;
import com.example.intelligentresume.entity.Role;
import com.example.intelligentresume.entity.User;
import com.example.intelligentresume.entity.UserStatus;
import com.example.intelligentresume.exception.DuplicateResourceException;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.exception.ValidationException;
import com.example.intelligentresume.repository.RoleRepository;
import com.example.intelligentresume.repository.UserRepository;
import com.example.intelligentresume.security.CustomUserDetails;
import com.example.intelligentresume.security.JwtUtil;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.AuthService;
import com.example.intelligentresume.service.SubscriptionService;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtUtil jwtUtil;
    private final SecurityUtil securityUtil;
    private final SubscriptionService subscriptionService;

    public AuthServiceImpl(
            UserRepository userRepository,
            RoleRepository roleRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtUtil jwtUtil,
            SecurityUtil securityUtil,
            SubscriptionService subscriptionService) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtUtil = jwtUtil;
        this.securityUtil = securityUtil;
        this.subscriptionService = subscriptionService;
    }

    @Override
    @Transactional
    public AuthResponse register(RegisterRequest request) {
        // 1. Password confirmation check
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new ValidationException("Passwords do not match.");
        }

        // 2. Duplicate email check
        String normalizedEmail = request.getEmail().toLowerCase().trim();
        if (userRepository.existsByEmail(normalizedEmail)) {
            throw new DuplicateResourceException("User with email '" + normalizedEmail + "' already exists.");
        }

        // 3. Role resolution & security restriction
        String requestedRole = request.getRole() != null ? request.getRole().trim().toUpperCase() : "USER";
        if ("ADMIN".equals(requestedRole)) {
            throw new ValidationException("Direct registration as ADMIN is strictly prohibited.");
        }

        String targetRoleName = "RECRUITER".equals(requestedRole) ? "RECRUITER" : "USER";
        Role role = roleRepository.findByName(targetRoleName)
                .orElseThrow(() -> new ResourceNotFoundException("Role", "name", targetRoleName));

        // 4. Create User entity with hashed password
        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPhone(request.getPhone());
        user.setPassword(passwordEncoder.encode(request.getPassword()));
        user.setStatus(UserStatus.ACTIVE);
        user.setRoles(Collections.singleton(role));

        User savedUser = userRepository.save(user);

        // 4b. Automatically provision default FREE subscription for newly registered user
        subscriptionService.createDefaultFreeSubscription(savedUser);

        // 5. Generate JWT token
        Set<String> roles = Collections.singleton("ROLE_" + role.getName());
        String token = jwtUtil.generateToken(savedUser.getEmail(), roles, savedUser.getId());

        return new AuthResponse(
                token,
                savedUser.getId(),
                savedUser.getFullName(),
                savedUser.getEmail(),
                roles,
                jwtUtil.getExpirationMs()
        );
    }

    @Override
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().toLowerCase().trim();

        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(normalizedEmail, request.getPassword())
        );

        SecurityContextHolder.getContext().setAuthentication(authentication);

        CustomUserDetails userDetails = (CustomUserDetails) authentication.getPrincipal();
        String token = jwtUtil.generateToken(authentication);

        Set<String> roles = userDetails.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .collect(Collectors.toSet());

        return new AuthResponse(
                token,
                userDetails.getId(),
                userDetails.getFullName(),
                userDetails.getUsername(),
                roles,
                jwtUtil.getExpirationMs()
        );
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getProfile() {
        Long currentUserId = securityUtil.getCurrentUserId();
        if (currentUserId == null) {
            throw new ResourceNotFoundException("Authenticated user not found");
        }

        User user = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", currentUserId));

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

    @Override
    public ApiResponse<Void> logout() {
        SecurityContextHolder.clearContext();
        return ApiResponse.success("Successfully logged out. Please discard your client token.", null);
    }
}
