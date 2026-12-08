package com.example.intelligentresume.controller;

import com.example.intelligentresume.dto.ApiResponse;
import com.example.intelligentresume.dto.SkillResponse;
import com.example.intelligentresume.service.SkillService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/skills")
public class SkillController {

    private final SkillService skillService;

    public SkillController(SkillService skillService) {
        this.skillService = skillService;
    }

    /**
     * Read-only endpoint to retrieve all skills.
     * GET /api/skills
     */
    @GetMapping
    public ResponseEntity<ApiResponse<List<SkillResponse>>> getAllSkills() {
        List<SkillResponse> skills = skillService.getAllSkills();
        return ResponseEntity.ok(ApiResponse.success("Skills retrieved successfully", skills));
    }

    /**
     * Retrieve single skill by ID.
     * GET /api/skills/{id}
     */
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<SkillResponse>> getSkillById(@PathVariable Long id) {
        SkillResponse skill = skillService.getSkillById(id);
        return ResponseEntity.ok(ApiResponse.success("Skill retrieved successfully", skill));
    }

    /**
     * Retrieve skills by category.
     * GET /api/skills/category/{category}
     */
    @GetMapping("/category/{category}")
    public ResponseEntity<ApiResponse<List<SkillResponse>>> getSkillsByCategory(@PathVariable String category) {
        List<SkillResponse> skills = skillService.getSkillsByCategory(category);
        return ResponseEntity.ok(ApiResponse.success("Skills retrieved for category: " + category, skills));
    }
}
