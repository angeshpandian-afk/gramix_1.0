# Security & Privacy Policy (GRAMMIX)

1. **Password Storage**: Passwords are hashed with Argon2id (`argon2-cffi`); plain-text passwords are never stored.
2. **Token Security**: Short-lived JWT access tokens + refresh tokens; RBAC enforces `admin` role on verification & pipeline endpoints.
3. **API Key Isolation**: `OPENAI_API_KEY` is read strictly on the backend and never exposed to `NEXT_PUBLIC_*` variables or browser bundles.
4. **PII Minimization & Masking**: Aadhaar numbers, mobile numbers, and exact annual income are never sent raw to the AI Advisor. Income is generalized into coarse brackets only when user consent (`consent_eligibility_matching`) is enabled.
5. **Document Handling**: Uploaded files validate allowed extensions and 5 MB max size, and never automatically grant legal scheme eligibility.
6. **Public Source Compliance**: Data ingestion references only official public government portals and never bypasses CAPTCHAs or authentication gates.
