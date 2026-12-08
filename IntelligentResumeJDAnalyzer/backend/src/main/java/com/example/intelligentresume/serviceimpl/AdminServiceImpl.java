package com.example.intelligentresume.serviceimpl;

import com.example.intelligentresume.dto.*;
import com.example.intelligentresume.entity.*;
import com.example.intelligentresume.exception.DuplicateResourceException;
import com.example.intelligentresume.exception.ResourceNotFoundException;
import com.example.intelligentresume.exception.ValidationException;
import com.example.intelligentresume.repository.*;
import com.example.intelligentresume.security.SecurityUtil;
import com.example.intelligentresume.service.AdminService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@Transactional
public class AdminServiceImpl implements AdminService {

    private static final Logger log = LoggerFactory.getLogger(AdminServiceImpl.class);

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final ResumeRepository resumeRepository;
    private final JobDescriptionRepository jobDescriptionRepository;
    private final AnalysisResultRepository analysisResultRepository;
    private final SkillRepository skillRepository;
    private final SecurityUtil securityUtil;

    public AdminServiceImpl(
            UserRepository userRepository,
            RoleRepository roleRepository,
            ResumeRepository resumeRepository,
            JobDescriptionRepository jobDescriptionRepository,
            AnalysisResultRepository analysisResultRepository,
            SkillRepository skillRepository,
            SecurityUtil securityUtil) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.resumeRepository = resumeRepository;
        this.jobDescriptionRepository = jobDescriptionRepository;
        this.analysisResultRepository = analysisResultRepository;
        this.skillRepository = skillRepository;
        this.securityUtil = securityUtil;
    }

    @Override
    @Transactional(readOnly = true)
    public AdminSystemStatsResponse getSystemStats() {
        long totalUsers = userRepository.count();
        List<User> users = userRepository.findAll();

        long activeUsers = users.stream().filter(u -> u.getStatus() == UserStatus.ACTIVE).count();
        long inactiveUsers = users.stream().filter(u -> u.getStatus() != UserStatus.ACTIVE).count();

        Map<String, Long> usersByRole = new HashMap<>();
        for (User u : users) {
            for (Role r : u.getRoles()) {
                usersByRole.put(r.getName(), usersByRole.getOrDefault(r.getName(), 0L) + 1);
            }
        }

        long totalResumes = resumeRepository.count();
        long totalJobDescriptions = jobDescriptionRepository.count();
        long totalAnalyses = analysisResultRepository.count();
        long totalSkills = skillRepository.count();

        List<AnalysisResult> analyses = analysisResultRepository.findAll();
        BigDecimal avgMatch = BigDecimal.ZERO;
        if (!analyses.isEmpty()) {
            BigDecimal sum = analyses.stream()
                    .map(AnalysisResult::getOverallMatch)
                    .filter(Objects::nonNull)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            avgMatch = sum.divide(BigDecimal.valueOf(analyses.size()), 2, RoundingMode.HALF_UP);
        }

        return new AdminSystemStatsResponse(
                totalUsers,
                activeUsers,
                inactiveUsers,
                totalResumes,
                totalJobDescriptions,
                totalAnalyses,
                totalSkills,
                avgMatch,
                usersByRole,
                "OPERATIONAL"
        );
    }

    @Override
    @Transactional(readOnly = true)
    public List<UserResponse> getAllUsers() {
        return userRepository.findAll().stream()
                .map(this::mapToUserResponse)
                .sorted(Comparator.comparing(UserResponse::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public UserResponse getUserById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));
        return mapToUserResponse(user);
    }

    @Override
    public UserResponse updateUserStatus(Long id, UserStatusUpdateRequest request) {
        if (request == null || request.getStatus() == null || request.getStatus().trim().isEmpty()) {
            throw new ValidationException("Status cannot be empty.");
        }

        UserStatus targetStatus;
        try {
            targetStatus = UserStatus.valueOf(request.getStatus().trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new ValidationException("Invalid status: " + request.getStatus() + ". Allowed: ACTIVE, INACTIVE, SUSPENDED");
        }

        Long currentAdminId = securityUtil.getCurrentUserId();
        if (id.equals(currentAdminId) && targetStatus != UserStatus.ACTIVE) {
            throw new ValidationException("Administrators cannot deactivate or suspend their own account.");
        }

        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", id));

        user.setStatus(targetStatus);
        user.setUpdatedAt(LocalDateTime.now());
        User saved = userRepository.save(user);
        log.info("Admin updated user ID={} status to {}", id, targetStatus);

        return mapToUserResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public List<SkillResponse> getAllSkills() {
        return skillRepository.findAll().stream()
                .map(this::mapToSkillResponse)
                .sorted(Comparator.comparing(SkillResponse::getName, String.CASE_INSENSITIVE_ORDER))
                .collect(Collectors.toList());
    }

    @Override
    public SkillResponse createSkill(SkillRequest request) {
        if (request.getName() == null || request.getName().trim().isEmpty()) {
            throw new ValidationException("Skill name is required.");
        }
        if (request.getCategory() == null || request.getCategory().trim().isEmpty()) {
            throw new ValidationException("Skill category is required.");
        }

        String skillName = request.getName().trim();
        Optional<Skill> existing = skillRepository.findByName(skillName);
        if (existing.isPresent()) {
            throw new DuplicateResourceException("Skill already exists with name: " + skillName);
        }

        SkillStatus status = SkillStatus.ACTIVE;
        if (request.getStatus() != null && !request.getStatus().trim().isEmpty()) {
            try {
                status = SkillStatus.valueOf(request.getStatus().trim().toUpperCase());
            } catch (IllegalArgumentException e) {
                status = SkillStatus.ACTIVE;
            }
        }

        Skill skill = new Skill(skillName, request.getCategory().trim());
        skill.setStatus(status);

        Skill saved = skillRepository.save(skill);
        log.info("Admin created new skill ID={} Name='{}' Category='{}'", saved.getId(), saved.getName(), saved.getCategory());
        return mapToSkillResponse(saved);
    }

    @Override
    public SkillResponse updateSkill(Long id, SkillRequest request) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", id));

        if (request.getName() != null && !request.getName().trim().isEmpty()) {
            String newName = request.getName().trim();
            if (!newName.equalsIgnoreCase(skill.getName())) {
                Optional<Skill> existing = skillRepository.findByName(newName);
                if (existing.isPresent() && !existing.get().getId().equals(id)) {
                    throw new DuplicateResourceException("Skill already exists with name: " + newName);
                }
            }
            skill.setName(newName);
        }

        if (request.getCategory() != null && !request.getCategory().trim().isEmpty()) {
            skill.setCategory(request.getCategory().trim());
        }

        if (request.getStatus() != null && !request.getStatus().trim().isEmpty()) {
            try {
                skill.setStatus(SkillStatus.valueOf(request.getStatus().trim().toUpperCase()));
            } catch (IllegalArgumentException ignored) {}
        }

        skill.setUpdatedAt(LocalDateTime.now());
        Skill saved = skillRepository.save(skill);
        log.info("Admin updated skill ID={}", id);
        return mapToSkillResponse(saved);
    }

    @Override
    public void deleteSkill(Long id) {
        Skill skill = skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill", "id", id));

        try {
            skillRepository.delete(skill);
            log.info("Admin permanently deleted skill ID={}", id);
        } catch (Exception ex) {
            // If foreign key constraints prevent direct deletion, soft-delete by deactivating
            skill.setStatus(SkillStatus.INACTIVE);
            skill.setUpdatedAt(LocalDateTime.now());
            skillRepository.save(skill);
            log.info("Skill ID={} has linked associations; soft-deleted to INACTIVE", id);
        }
    }

    private UserResponse mapToUserResponse(User user) {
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

    private SkillResponse mapToSkillResponse(Skill skill) {
        return new SkillResponse(
                skill.getId(),
                skill.getName(),
                skill.getCategory(),
                skill.getStatus() != null ? skill.getStatus().name() : "ACTIVE",
                skill.getCreatedAt(),
                skill.getUpdatedAt()
        );
    }
}
