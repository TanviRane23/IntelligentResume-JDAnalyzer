# Deterministic Matching Engine & Scoring Algorithm

## 1. Overview
The matching engine (`MatchingEngine.java`) provides multi-dimensional alignment evaluation between candidate resumes and job descriptions without relying on external network dependencies.

---

## 2. Six Match Dimensions

### 2.1 Skill Match (Weight: 35%)
Computes the percentage of skills required by the job description that are present in the candidate resume:
$$\text{Skill Match} = \frac{|\text{Resume Skills} \cap \text{Required JD Skills}|}{|\text{Required JD Skills}|} \times 100$$
If the JD specifies no explicit required skills, the taxonomy discovery evaluates candidate skill density.

### 2.2 Keyword Match (Weight: 20%)
Calculates the overlap between high-frequency domain keywords extracted from the JD requirements/responsibilities and the candidate resume text:
- Stop words (e.g. `the`, `and`, `with`, `for`) are stripped.
- Word frequencies are calculated for significant terms (> 2 characters).
- Overlap ratio produces a percentage score between 0.0% and 100.0%.

### 2.3 Experience Match (Weight: 15%)
Compares candidate years of experience extracted from resume history against the required experience stated in the job description:
- Identifies numerical year patterns (e.g. "5+ years", "3-5 years") using regex.
- If candidate experience meets or exceeds the required threshold: 100%.
- If candidate experience is lower, score is proportionally scaled.

### 2.4 Education Match (Weight: 10%)
Compares the candidate's highest attained degree with the job description education requirement:
- Degree hierarchy: `High School < Associate < Bachelor's < Master's < PhD`.
- Exact or higher degree match: 100%.
- One tier below: 70%.
- Unspecified: defaults to neutral baseline (80%).

### 2.5 Content Similarity (Weight: 20%)
Computes the mathematical Cosine Similarity between term frequency (TF) vector representations of the resume and JD text:
$$\text{Cosine Similarity} = \frac{\mathbf{v}_{\text{resume}} \cdot \mathbf{v}_{\text{jd}}}{\|\mathbf{v}_{\text{resume}}\| \|\mathbf{v}_{\text{jd}}\|}$$
Reflects semantic topic alignment between candidate experience and role expectations.

---

## 3. Overall Match Calculation

The composite score is computed using the weighted sum of all five sub-metrics:

$$\text{Overall Match} = (0.35 \times \text{Skill}) + (0.20 \times \text{Keyword}) + (0.15 \times \text{Experience}) + (0.10 \times \text{Education}) + (0.20 \times \text{Similarity})$$

All results are rounded to two decimal places and persisted in `analysis_results`.
