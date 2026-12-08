# Skill Gap Analysis Logic — Intelligent Resume & JD Analyzer

## 1. Overview
The `SkillGapService` analyzes the set difference between skills extracted from the candidate resume and skills declared in or extracted from the target job description.

---

## 2. Gap Categorization

Every identified skill falls into one of three distinct categories:

### 2.1 `MATCHED` Skills
- **Definition**: Skills that exist in **both** the candidate resume and the job description.
- **UI Indicator**: Green badge / pill (`[MATCH]`).
- **Significance**: Core competencies that satisfy candidate qualification criteria.

### 2.2 `MISSING` Skills
- **Definition**: Skills required or preferred by the job description that were **not** detected in the candidate resume.
- **UI Indicator**: Red badge / pill (`[GAP]`).
- **Importance Assignment**:
  - `HIGH`: Skill is listed as explicitly `REQUIRED` by the employer.
  - `MEDIUM`: Skill is listed as `PREFERRED` or detected with high frequency in job responsibilities.
  - `LOW`: Ancillary skill.

### 2.3 `RECOMMENDED` Skills
- **Definition**: Synergistic skills derived from the taxonomy category of the missing or matched skills (e.g. if Docker is required, Kubernetes is recommended).
- **UI Indicator**: Blue/purple badge / pill.
- **Significance**: Opportunities for the candidate to distinguish their profile.
