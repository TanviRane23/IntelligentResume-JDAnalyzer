# REST API Reference — Intelligent Resume & JD Analyzer

All API endpoints are prefixed with `/api`.
All responses follow the standard JSON envelope structure:
```json
{
  "success": true,
  "message": "Operation description",
  "data": { ... },
  "timestamp": "2026-10-02T10:00:00"
}
```

---

## 1. Authentication Endpoints (`/api/auth`)

### 1.1 Register User
- **Method**: `POST`
- **URL**: `/api/auth/register`
- **Auth Required**: None (Public)
- **Request Body**:
  ```json
  {
    "fullName": "Jane Doe",
    "email": "jane.doe@example.com",
    "password": "Password@123",
    "confirmPassword": "Password@123",
    "phone": "9876543210",
    "location": "New York, NY"
  }
  ```
- **Response**: `HTTP 201 Created`
  ```json
  {
    "success": true,
    "message": "User registered successfully",
    "data": {
      "userId": 1,
      "fullName": "Jane Doe",
      "email": "jane.doe@example.com",
      "roles": ["USER"],
      "token": "eyJhbGciOiJIUzI1NiJ9..."
    }
  }
  ```
- **Errors**: `400 Bad Request` (Validation errors, password mismatch), `409 Conflict` (Email already exists).

### 1.2 User Login
- **Method**: `POST`
- **URL**: `/api/auth/login`
- **Auth Required**: None (Public)
- **Request Body**:
  ```json
  {
    "email": "jane.doe@example.com",
    "password": "Password@123"
  }
  ```
- **Response**: `HTTP 200 OK` (Returns JWT token and user info).
- **Errors**: `401 Unauthorized` (Invalid credentials), `400 Bad Request`.

### 1.3 User Logout
- **Method**: `POST`
- **URL**: `/api/auth/logout`
- **Auth Required**: `Bearer <token>`
- **Response**: `HTTP 200 OK`

---

## 2. Resume Management Endpoints (`/api/resumes`)

### 2.1 Upload Resume
- **Method**: `POST`
- **URL**: `/api/resumes/upload`
- **Auth Required**: `Bearer <token>`
- **Content-Type**: `multipart/form-data`
- **Form Parameters**: `file` (Binary PDF or DOCX file, maximum 10MB)
- **Response**: `HTTP 201 Created`
  ```json
  {
    "success": true,
    "message": "Resume uploaded and parsed successfully",
    "data": {
      "id": 10,
      "fileName": "Jane_Resume.pdf",
      "fileType": "PDF",
      "status": "PROCESSED",
      "uploadedAt": "2026-10-02T10:05:00"
    }
  }
  ```
- **Errors**: `400 Bad Request` (Invalid extension or non-PDF/DOCX magic bytes), `413 Payload Too Large`.

### 2.2 List Authenticated User Resumes
- **Method**: `GET`
- **URL**: `/api/resumes`
- **Auth Required**: `Bearer <token>`
- **Response**: `HTTP 200 OK` (Array of user's uploaded resumes).

### 2.3 Get Resume Details
- **Method**: `GET`
- **URL**: `/api/resumes/{id}`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK` (Detailed parsed entity with skills, experience, and education).
- **Errors**: `403 Forbidden` (Not owner), `404 Not Found`.

### 2.4 Delete Resume
- **Method**: `DELETE`
- **URL**: `/api/resumes/{id}`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK`

---

## 3. Job Description Endpoints (`/api/job-descriptions`)

### 3.1 Create Job Description
- **Method**: `POST`
- **URL**: `/api/job-descriptions`
- **Auth Required**: `Bearer <token>`
- **Request Body**:
  ```json
  {
    "jobTitle": "Senior Java Backend Engineer",
    "company": "Tech Corp",
    "description": "Full job description text...",
    "educationRequirement": "Bachelor's Degree",
    "experienceRequirement": "4+ years",
    "responsibilities": "Design microservices...",
    "qualifications": "Java, Spring Boot, MySQL..."
  }
  ```
- **Response**: `HTTP 201 Created`

### 3.2 List User Job Descriptions
- **Method**: `GET`
- **URL**: `/api/job-descriptions`
- **Auth Required**: `Bearer <token>`
- **Response**: `HTTP 200 OK`

### 3.3 Get Job Description by ID
- **Method**: `GET`
- **URL**: `/api/job-descriptions/{id}`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK`

### 3.4 Delete Job Description
- **Method**: `DELETE`
- **URL**: `/api/job-descriptions/{id}`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK`

---

## 4. Matching & Analysis Endpoints (`/api/analysis`)

### 4.1 Execute Match Analysis
- **Method**: `POST`
- **URL**: `/api/analysis`
- **Auth Required**: `Bearer <token>` (Owner of both documents)
- **Request Body**:
  ```json
  {
    "resumeId": 10,
    "jobDescriptionId": 5
  }
  ```
- **Response**: `HTTP 201 Created`
  ```json
  {
    "success": true,
    "message": "Resume matching analysis completed successfully",
    "data": {
      "id": 42,
      "overallMatch": 85.5,
      "skillMatch": 90.0,
      "keywordMatch": 82.5,
      "experienceMatch": 80.0,
      "educationMatch": 95.0,
      "contentSimilarity": 80.0,
      "createdAt": "2026-10-02T10:15:00"
    }
  }
  ```
- **Errors**: `403 Forbidden` (User does not own resume or JD), `404 Not Found`.

### 4.2 List User Analyses (History)
- **Method**: `GET`
- **URL**: `/api/analysis`
- **Auth Required**: `Bearer <token>`
- **Response**: `HTTP 200 OK` (Array of previous analyses with resume, JD, and metric objects).

### 4.3 Get Single Analysis Result
- **Method**: `GET`
- **URL**: `/api/analysis/{id}`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK`

### 4.4 Get Skill Gaps for Analysis
- **Method**: `GET`
- **URL**: `/api/analysis/{id}/skill-gaps`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK` (Includes `matchedSkills`, `missingSkills`, `recommendedSkills`).

### 4.5 Get Recommendations for Analysis
- **Method**: `GET`
- **URL**: `/api/analysis/{id}/recommendations`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK` (List of suggestions across `SKILL`, `RESUME`, `LEARNING`, `PROJECT`).

### 4.6 Download PDF Analysis Report
- **Method**: `GET`
- **URL**: `/api/analysis/{id}/pdf` (Alias: `/api/analysis/{id}/report`)
- **Auth Required**: `Bearer <token>` (Owner only)
- **Produces**: `application/pdf`
- **Response**: Binary PDF file stream with `Content-Disposition: attachment; filename="Analysis_Report_{id}.pdf"`.
- **Errors**: `403 Forbidden` (Not owner), `404 Not Found`.

### 4.7 Delete Analysis Result
- **Method**: `DELETE`
- **URL**: `/api/analysis/{id}`
- **Auth Required**: `Bearer <token>` (Owner only)
- **Response**: `HTTP 200 OK`

---

## 5. User Profile Endpoints (`/api/profile`)

### 5.1 Get User Profile
- **Method**: `GET`
- **URL**: `/api/profile`
- **Auth Required**: `Bearer <token>`
- **Response**: `HTTP 200 OK` (User details; password never included).

### 5.2 Update User Profile
- **Method**: `PUT`
- **URL**: `/api/profile`
- **Auth Required**: `Bearer <token>`
- **Request Body**:
  ```json
  {
    "fullName": "Jane Doe Updated",
    "email": "jane.doe@example.com",
    "phone": "9876543299",
    "location": "Boston, MA"
  }
  ```
- **Response**: `HTTP 200 OK`

---

## 6. Admin Endpoints (`/api/admin`)
*Access restricted strictly to users with `ROLE_ADMIN`.*

### 6.1 System Statistics
- **Method**: `GET`
- **URL**: `/api/admin/stats`
- **Auth Required**: `ROLE_ADMIN`
- **Response**: `HTTP 200 OK` (`totalUsers`, `activeUsers`, `totalResumes`, `totalAnalyses`, etc.).

### 6.2 User Overview
- **Method**: `GET`
- **URL**: `/api/admin/users`
- **Auth Required**: `ROLE_ADMIN`
- **Response**: `HTTP 200 OK` (List of all users without sensitive hashes).

### 6.3 Update Account Status
- **Method**: `PATCH`
- **URL**: `/api/admin/users/{id}/status`
- **Auth Required**: `ROLE_ADMIN`
- **Request Body**: `{"status": "SUSPENDED"}` (`ACTIVE`, `INACTIVE`, `SUSPENDED`)
- **Response**: `HTTP 200 OK`

### 6.4 Skill Taxonomy Management
- `GET /api/admin/skills` (List skills)
- `POST /api/admin/skills` (Add canonical skill)
- `PUT /api/admin/skills/{id}` (Update skill)
- `DELETE /api/admin/skills/{id}` (Delete skill)

---

## 7. Recruiter Endpoints (`/api/recruiter`)
*Access restricted strictly to users with `ROLE_RECRUITER` or `ROLE_ADMIN`.*

### 7.1 Recruiter Dashboard Statistics
- **Method**: `GET`
- **URL**: `/api/recruiter/stats`
- **Auth Required**: `ROLE_RECRUITER` or `ROLE_ADMIN`
- **Response**: `HTTP 200 OK`

### 7.2 Screened Candidate Analyses
- **Method**: `GET`
- **URL**: `/api/recruiter/candidates`
- **Auth Required**: `ROLE_RECRUITER` or `ROLE_ADMIN`
- **Response**: `HTTP 200 OK` (Anonymized candidate match profiles preserving privacy).

### 7.3 Candidate Scorecard Breakdown
- **Method**: `GET`
- **URL**: `/api/recruiter/candidates/{analysisId}`
- **Auth Required**: `ROLE_RECRUITER` or `ROLE_ADMIN`
- **Response**: `HTTP 200 OK`
