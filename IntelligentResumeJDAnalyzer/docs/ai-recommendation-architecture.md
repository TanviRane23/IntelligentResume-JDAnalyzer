# Recommendation Architecture — Intelligent Resume & JD Analyzer

## 1. Overview
The recommendation system provides actionable advice to candidates on how to close skill gaps, optimize their resume phrasing, and prioritize learning topics.

---

## 2. Hybrid Recommendation Generation

The application implements a resilient two-tier recommendation architecture:

```
                  +-----------------------------------+
                  | Trigger: Analysis Result Created  |
                  +-----------------------------------+
                                    │
                                    ▼
                     Is `app.ai.enabled=true` AND
                     `app.ai.api-key` provided?
                                   / \
                            Yes   /   \   No
                                 /     \
                                ▼       ▼
                   [OpenAI LLM Integration]     [Rule-Based Heuristic Engine]
                   - Fallback on timeout (3s)    - Generates 4 structured categories:
                   - Validates JSON output        * SKILL: Bridge missing competencies
                                                  * RESUME: Keyword & phrasing impact
                                                  * LEARNING: Pathway suggestions
                                                  * PROJECT: Practical project ideas
                                    │                           │
                                    └─────────────┬─────────────┘
                                                  │
                                                  ▼
                                      [Persist in `recommendations`]
                                      - Linked to `analysis_results.id`
                                      - Classified by Priority (HIGH/MED/LOW)
```

---

## 3. Recommendation Categories

1. **`SKILL`**: Concrete technical competencies missing from the resume that are crucial for the target role.
2. **`RESUME`**: Formatting and wording suggestions (e.g. including metrics, action verbs, or section organization).
3. **`LEARNING`**: Educational resources, certifications, or self-study tracks to acquire missing competencies.
4. **`PROJECT`**: Hands-on portfolio project suggestions to demonstrate practical application of missing technologies.
