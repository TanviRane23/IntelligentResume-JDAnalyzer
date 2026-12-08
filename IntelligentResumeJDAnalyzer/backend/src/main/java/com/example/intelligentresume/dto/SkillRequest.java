package com.example.intelligentresume.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class SkillRequest {

    @NotBlank(message = "Skill name is required")
    @Size(min = 1, max = 100, message = "Skill name cannot exceed 100 characters")
    private String name;

    @NotBlank(message = "Category is required")
    @Size(min = 1, max = 100, message = "Category cannot exceed 100 characters")
    private String category;

    private String status; // "ACTIVE" or "INACTIVE"

    public SkillRequest() {
    }

    public SkillRequest(String name, String category) {
        this.name = name;
        this.category = category;
        this.status = "ACTIVE";
    }

    public SkillRequest(String name, String category, String status) {
        this.name = name;
        this.category = category;
        this.status = status;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }
}
