package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.JobDescriptionRequest;
import com.example.intelligentresume.dto.JobDescriptionResponse;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

public interface JobDescriptionService {

    /**
     * Create and parse a new Job Description from direct text input.
     * Extracts structured attributes and required/preferred skills.
     */
    JobDescriptionResponse createJobDescription(JobDescriptionRequest request);

    /**
     * Optional JD file upload (PDF, DOCX, or TXT).
     * Extracts text using parser factory and parses structured attributes & skills.
     */
    JobDescriptionResponse createJobDescriptionFromFile(MultipartFile file, String jobTitle, String company);

    /**
     * Retrieve all Job Descriptions belonging to the currently authenticated user.
     */
    List<JobDescriptionResponse> getMyJobDescriptions();

    /**
     * Retrieve a specific Job Description by ID with user ownership enforcement.
     */
    JobDescriptionResponse getJobDescriptionById(Long id);

    /**
     * Delete a Job Description by ID with user ownership enforcement.
     */
    void deleteJobDescription(Long id);

    /**
     * Legacy/Admin lookup by user ID.
     */
    List<JobDescriptionResponse> getJobDescriptionsByUserId(Long userId);
}
