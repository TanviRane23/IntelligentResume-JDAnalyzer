# Authentication & Authorization Architecture — Intelligent Resume & JD Analyzer

## 1. Authentication Lifecycle

The application implements a stateless **JSON Web Token (JWT)** authentication architecture backed by **Spring Security 6** on the backend and an **Axios Interceptor** pattern with **React Context** on the frontend.

```
[Client (React 19)]
        │
   1. POST /api/auth/login { email, password }
        │
        ▼
[SecurityFilterChain] ──> [DaoAuthenticationProvider] ──> [CustomUserDetailsService]
                                       │                               │
                                       ▼                               ▼
                             [BCryptPasswordEncoder]          [users & user_roles in MySQL]
                                       │
                                       ▼ (Validated)
                             [JwtTokenProvider] generates Bearer Token (HMAC-SHA256)
                                       │
        ◀──────────────────────────────┘ (Returns { token, userId, email, roles })
        │
   2. Store token in localStorage (or memory)
   3. Attach to subsequent requests: Authorization: Bearer <token>
        │
        ▼
[JwtAuthenticationFilter] ──> Validates Signature & Expiry
        │
        ├──> Extracts userId & Authorities ('ROLE_USER', 'ROLE_ADMIN', 'ROLE_RECRUITER')
        ├──> Populates SecurityContextHolder.getContext().setAuthentication(...)
        ▼
[Controller Layer] ──> @PreAuthorize and SecurityUtil.verifyOwnership()
```

---

## 2. Password Security
- Passwords are encrypted before database persistence using `BCryptPasswordEncoder` with a standard work factor of 10.
- Raw passwords and hashes are strictly forbidden from appearing in API responses, logs, or DTO representations.
- User profile updates that alter email or phone never leak or overwrite the existing BCrypt hash unless an explicit password change endpoint is invoked.

---

## 3. Role-Based Access Control (RBAC)

The system distinguishes between three primary user roles:
1. **`ROLE_USER` (Candidate)**:
   - Own resume management (upload, view, delete).
   - Own job description management.
   - Run matching analysis and download PDF reports for their own documents.
   - Profile management.
2. **`ROLE_RECRUITER` (Hiring Manager / Recruiter)**:
   - All standard candidate capabilities.
   - Dedicated recruiter candidate screening view (`/api/recruiter/candidates`).
   - Candidate scorecard inspection without exposure of private credentials.
   - Recruiter hiring statistics.
3. **`ROLE_ADMIN` (System Administrator)**:
   - Platform statistics and volume KPIs (`/api/admin/stats`).
   - System user directory overview (`/api/admin/users`).
   - Account status suspension and reactivation (`PATCH /api/admin/users/{id}/status`).
   - Skill taxonomy CRUD (`/api/admin/skills`).

---

## 4. Object-Level Ownership Protection

Authorization requires that a user only manages their own data:
```java
public void verifyOwnership(Long resourceOwnerId) {
    Long currentUserId = getCurrentUserId();
    if (currentUserId == null) {
        throw new AccessDeniedException("User is unauthenticated.");
    }
    boolean isAdmin = hasRole("ADMIN");
    if (!isAdmin && !currentUserId.equals(resourceOwnerId)) {
        throw new AccessDeniedException("Access denied: You do not own this resource.");
    }
}
```
If an authenticated user attempts to access another user's resume, job description, analysis record, or PDF report, the system returns `HTTP 403 Forbidden`.
