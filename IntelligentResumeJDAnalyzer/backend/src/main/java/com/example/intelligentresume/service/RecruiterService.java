package com.example.intelligentresume.service;

import com.example.intelligentresume.dto.*;

import java.util.List;

public interface RecruiterService {

    RecruiterDashboardStats getDashboardStats();

    List<JobDescriptionResponse> getRecruiterJobDescriptions();

    List<RecruiterCandidateViewResponse> getCandidateAnalyses();

    AnalysisResponse getCandidateAnalysisDetail(Long analysisId);
}
