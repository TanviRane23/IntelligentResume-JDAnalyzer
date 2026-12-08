package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.SkillResponse;
import java.util.List;

public interface SkillService {
    List<SkillResponse> getAllSkills();
    SkillResponse getSkillById(Long id);
    List<SkillResponse> getSkillsByCategory(String category);
}
