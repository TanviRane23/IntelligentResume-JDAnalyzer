package com.example.intelligentresume.recommendation;

import com.example.intelligentresume.entity.*;
import com.example.intelligentresume.exception.AiServiceUnavailableException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.HttpTimeoutException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;

/**
 * Provider-agnostic external AI Recommendation Engine client.
 *
 * <p>Requirements:</p>
 * <ul>
 *   <li>API Key loaded from environment variable placeholder (never hard-coded)</li>
 *   <li>Configurable endpoint URL (OpenAI-compatible or local proxy)</li>
 *   <li>Strict connect and request timeout enforcement</li>
 *   <li>Graceful handling of network failure, timeout, and malformed/non-JSON responses</li>
 * </ul>
 */
@Component
public class AiRecommendationEngine implements RecommendationEngine {

    private static final Logger log = LoggerFactory.getLogger(AiRecommendationEngine.class);

    private final boolean aiEnabled;
    private final String apiKey;
    private final String apiUrl;
    private final String model;
    private final int timeoutMs;
    private final ObjectMapper objectMapper;

    public AiRecommendationEngine(
            @Value("${app.ai.enabled:false}") boolean aiEnabled,
            @Value("${app.ai.api-key:}") String apiKey,
            @Value("${app.ai.api-url:https://api.openai.com/v1/chat/completions}") String apiUrl,
            @Value("${app.ai.model:gpt-3.5-turbo}") String model,
            @Value("${app.ai.timeout-ms:3000}") int timeoutMs,
            ObjectMapper objectMapper) {
        this.aiEnabled = aiEnabled;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.apiUrl = apiUrl != null ? apiUrl.trim() : "https://api.openai.com/v1/chat/completions";
        this.model = model != null ? model.trim() : "gpt-3.5-turbo";
        this.timeoutMs = timeoutMs > 0 ? timeoutMs : 3000;
        this.objectMapper = objectMapper;
    }

    @Override
    public List<Recommendation> generateRecommendations(AnalysisResult analysis) {
        if (!aiEnabled) {
            throw new AiServiceUnavailableException("AI recommendation service is disabled in configuration.");
        }
        if (apiKey.isEmpty()) {
            throw new AiServiceUnavailableException("AI API key is not configured in environment variable AI_API_KEY.");
        }

        log.info("Contacting external AI API at {} (model: {}, timeout: {}ms)...", apiUrl, model, timeoutMs);

        try {
            HttpClient client = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofMillis(timeoutMs))
                    .build();

            String prompt = buildPrompt(analysis);

            String requestBodyJson = objectMapper.writeValueAsString(new AiChatRequest(
                    model,
                    List.of(
                            new AiMessage("system", "You are an expert career and resume coaching assistant. Output only raw JSON array of recommendation objects. Each object must have fields: 'title' (string), 'description' (string), 'category' (one of: SKILL, RESUME, LEARNING, PROJECT), and 'priority' (one of: HIGH, MEDIUM, LOW). Do not include markdown code block formatting."),
                            new AiMessage("user", prompt)
                    )
            ));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(apiUrl))
                    .timeout(Duration.ofMillis(timeoutMs))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + apiKey)
                    .POST(HttpRequest.BodyPublishers.ofString(requestBodyJson))
                    .build();

            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() != 200) {
                throw new AiServiceUnavailableException("AI API returned non-200 HTTP status: " + response.statusCode() + " body: " + response.body());
            }

            return parseAiResponse(analysis, response.body());

        } catch (HttpTimeoutException e) {
            log.warn("AI API request timed out after {}ms: {}", timeoutMs, e.getMessage());
            throw new AiServiceUnavailableException("AI API request timed out after " + timeoutMs + "ms", e);
        } catch (IOException e) {
            log.warn("I/O error communicating with AI API: {}", e.getMessage());
            throw new AiServiceUnavailableException("Failed to communicate with AI API: " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new AiServiceUnavailableException("AI API request interrupted", e);
        } catch (AiServiceUnavailableException e) {
            throw e;
        } catch (Exception e) {
            log.warn("Failed to process AI recommendation response: {}", e.getMessage());
            throw new AiServiceUnavailableException("Error processing AI recommendation response: " + e.getMessage(), e);
        }
    }

    private String buildPrompt(AnalysisResult analysis) {
        Resume resume = analysis.getResume();
        JobDescription jd = analysis.getJobDescription();

        return String.format(
                "Target Role: %s\n" +
                "Job Description Requirements: %s\n" +
                "Overall Match Score: %s%%\n" +
                "Skill Match Score: %s%%\n" +
                "Experience Match Score: %s%%\n" +
                "Education Match Score: %s%%\n" +
                "Please generate 4 to 8 highly actionable, specific recommendations covering SKILL, RESUME, LEARNING, and PROJECT categories with HIGH, MEDIUM, or LOW priorities.",
                (jd != null && jd.getJobTitle() != null ? jd.getJobTitle() : "Software Professional"),
                (jd != null && jd.getDescription() != null ? jd.getDescription() : "Standard technical role"),
                analysis.getOverallMatch(),
                analysis.getSkillMatch(),
                analysis.getExperienceMatch(),
                analysis.getEducationMatch()
        );
    }

    private List<Recommendation> parseAiResponse(AnalysisResult analysis, String responseBody) {
        try {
            JsonNode root = objectMapper.readTree(responseBody);
            JsonNode choices = root.get("choices");
            if (choices == null || !choices.isArray() || choices.isEmpty()) {
                throw new AiServiceUnavailableException("Invalid AI response: missing 'choices' array");
            }

            JsonNode message = choices.get(0).get("message");
            if (message == null || message.get("content") == null) {
                throw new AiServiceUnavailableException("Invalid AI response: missing 'message.content'");
            }

            String content = message.get("content").asText().trim();
            // Strip markdown backticks if present: ```json ... ```
            if (content.startsWith("```")) {
                int firstNewline = content.indexOf('\n');
                int lastBackticks = content.lastIndexOf("```");
                if (firstNewline != -1 && lastBackticks > firstNewline) {
                    content = content.substring(firstNewline + 1, lastBackticks).trim();
                }
            }

            JsonNode recArray = objectMapper.readTree(content);
            if (!recArray.isArray()) {
                throw new AiServiceUnavailableException("Invalid AI response: content is not a JSON array");
            }

            List<Recommendation> recommendations = new ArrayList<>();
            for (JsonNode item : recArray) {
                String title = item.has("title") ? item.get("title").asText() : "Recommendation";
                String description = item.has("description") ? item.get("description").asText() : "";
                String categoryStr = item.has("category") ? item.get("category").asText().toUpperCase() : "SKILL";
                String priorityStr = item.has("priority") ? item.get("priority").asText().toUpperCase() : "MEDIUM";

                RecommendationCategory category;
                try {
                    category = RecommendationCategory.valueOf(categoryStr);
                } catch (Exception e) {
                    category = RecommendationCategory.SKILL;
                }

                RecommendationPriority priority;
                try {
                    priority = RecommendationPriority.valueOf(priorityStr);
                } catch (Exception e) {
                    priority = RecommendationPriority.MEDIUM;
                }

                recommendations.add(new Recommendation(analysis, title, description, category, priority));
            }

            if (recommendations.isEmpty()) {
                throw new AiServiceUnavailableException("AI response parsed to an empty list of recommendations");
            }

            return recommendations;

        } catch (AiServiceUnavailableException e) {
            throw e;
        } catch (Exception e) {
            throw new AiServiceUnavailableException("Failed to parse AI response into recommendation entities: " + e.getMessage(), e);
        }
    }

    // Helper DTOs for JSON serialization
    public static class AiChatRequest {
        public String model;
        public List<AiMessage> messages;

        public AiChatRequest(String model, List<AiMessage> messages) {
            this.model = model;
            this.messages = messages;
        }
    }

    public static class AiMessage {
        public String role;
        public String content;

        public AiMessage(String role, String content) {
            this.role = role;
            this.content = content;
        }
    }
}
