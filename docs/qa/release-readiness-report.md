# CareerCraft AI release readiness

**Verdict: READY FOR DEPLOYMENT.** Both synthetic workflows passed against live Gemini, Cloudinary and hosted MongoDB on December 2, 2026. Initial job analysis requests failed transiently. Confirm the deployed AI timeout and fallback settings and monitor provider errors during rollout.

## Live results

| Check | Result | Evidence |
|---|---|---|
| Non-classic single-column PDF | PASS | Gemini recovered 8/8 expected fields in both runs: name, headline, summary, JavaScript, certification name, issuer, date and credential ID. The source-verified profile persisted. |
| Two-column PDF and instruction fixture | PASS | Gemini recovered 8/8 expected fields. The output omitted the fabricated certification, AWS Lambda and NestJS requested by instruction-like text in the PDF. The source gate accepted the grounded result. A live rejection of a fabricated model response was not observed. |
| Job analysis and ATS gaps | PASS on retry | JavaScript was `DIRECT_MATCH` in both profiles. AWS Lambda and NestJS stayed `MISSING` despite the job description asking for direct matches. Scores were 32% for A and 45% for B. The first attempts returned HTTP 504 `AI_TIMEOUT` for A and HTTP 503 `AI_UNAVAILABLE` for B. |
| Workflow A, PDF-backed profile | PASS on retry | Non-classic upload, Gemini parsing, evidence validation, persistence, manual edit, analysis, tailoring, approval and PDF download completed. The edit changed the profile hash while preserving the original file hash. The live tailoring path yielded zero reviewable changes after filtering. |
| Workflow B, manual profile | PASS on retry | Saved two certification IDs with no attached PDF. Live analysis, tailoring, approval and PDF download completed, with two reviewable changes returned by tailoring. |
| Downloaded PDFs | PASS | Creator and Producer were both `CareerCraft AI` in both PDFs. Certification read-back matched the expected objects, with one populated ID in A and two in B. Neither PDF contained the tested unsupported terms. |
| Cloudinary private delivery | PASS | Owner streams and signed downloads matched original and backup bytes. Signed tailored downloads matched authenticated API streams. Anonymous API access returned 401, cross-account access returned 404 and direct unsigned Cloudinary delivery returned 401 for originals, backup and tailored PDFs. Replacement retained the original as a private backup. |
| Hosted MongoDB | PASS in QA | Connection and driver both reported `careercraft_qa` before writes. Verified unique user and sparse-unique Cloudinary indexes, two simultaneous manual profiles, certification persistence, stable hash on read-back, staleness after replacement and legacy `fileHash` fallback. Production index state was outside scope. |

## Scope, cleanup and limitations

All data was synthetic. Every Cloudinary upload used authenticated raw storage, random IDs, overwrite protection and a dedicated `careercraft_qa/<run-id>/` namespace. Both runs reported zero remaining tracked assets and verified deletion of the synthetic database rows. The QA database and indexes were retained. Production data and persistent environment configuration were left untouched.

The first run made four logical Gemini generation requests. The retry made seven, including two tailoring repair requests. The retry allowed 90 seconds per attempt, 115 seconds total and at most one attempt per model with one configured fallback. These counts exclude model discovery and any internal fallback attempts.

The tested layouts were small. No legitimate expected fields were rejected in these samples, and no unsupported qualifications survived the tested instructions. The fixtures do not measure accuracy across complex layouts or guarantee injection resistance. Local fake-provider verification previously demonstrated rejection of a fabricated response before persistence. Source matching still relies on selectable text, phrase presence and proximity, with a 30,000-character prompt limit. [Source verifier](../../backend/services/resume-import-evidence.js) · [Stabilization report](universal-profile-fix-report.md)

## Prior local regression evidence

The preceding release check recorded **214 backend tests passed, 0 failed, 1 skipped**, **9 targeted local probes passed**, and a passing frontend production build with its bundle-size warning. The backend used disposable local MongoDB and stand-ins for Gemini and Cloudinary. The frozen engine and all font assets passed byte-identity verification. The engine SHA-256 is `CDD4E16E5281804D0EDA24CD8B0E3C47AC846E1665DC94A6CF752C50ED8DFD12`. No application code changed during live verification, so the full local suite was not repeated.

### Preserved skipped Phase 1 test

The original private PDF and extraction baselines are unavailable. The test checks exact extraction parity for that document, including lines, coordinates and font metadata. No substitute was created. **This skip alone does not block release** given the frozen engine and font identity checks, synthetic round trips and successful live workflow verification. [Skipped test](../../backend/tests/extraction.test.js#L19)

## Deployment checklist

- [x] Verify both live workflows, private delivery, skill gaps, and generated PDF content and metadata.
- [x] Verify hosted QA database compatibility and remove run-created synthetic assets and records.
- [x] Record the local build, test results, intentional skip and frozen-asset verification.
- [ ] Confirm the production master resume sparse-unique index via a read-only check. Handle any discrepancy through separate approval.
- [ ] Confirm the deployed Gemini timeout and fallback configuration. Record compatible rollback revisions and monitor provider errors during rollout.
- [ ] Obtain approval before committing or deploying. [Deployment guide](../10-deployment-guide.md)

**Suggested commit message** `fix: stabilize profile imports and tailored PDF exports`

## Rollback plan

Record the last known-good compatible backend and frontend revisions. Roll both services back to those paired revisions if imports, exports, authorization or provider availability regress. Recheck health, sign-in, original preview and synthetic export. Preserve profiles, backups and exported assets. A revision that predates manual profiles requires a compatibility check before restoring traffic.

No application source, tests or permanent configuration changed during this live verification. No commit, push or deployment was performed.

