# CareerCraft AI independent QA audit

## Executive summary

**Verdict: NOT READY FOR DEPLOYMENT.** The current profile flow works on the tested happy paths, and the frozen engine passes byte-identity checks. Export reproducibly fails when a saved certification has a credential ID or a valid manual profile lacks sections required by the classic-v1 checker. The fallback importer also persists schema-valid facts supplied by a fake provider even when those facts are absent from the PDF. Both findings affect the profile-to-PDF workflow.

Baseline: November 28, 2026, Windows, Node 24.22.3, npm 7.24.2, commit `5c836ce` following `147c08f` and `0b20daf`. The working tree already contained the root README, guide and index edits plus the untracked changelog and QA plan. The audit uses synthetic users and files. MongoDB 6.0.8 ran in a fresh temporary directory on loopback port 27187, with separate disposable databases for the full suite, audit probes and browser. The API test environment skipped loading the backend environment file. Gemini and Cloudinary were represented by existing fakes.

## Scenario results

| Test ID | Feature | Expected result | Actual result | Status | Evidence |
|---|---|---|---|---|---|
| QA-01 | Manual profile, validation and isolation | Save, reload, repeat save, reject invalid data and require authorization | HTTP 200 with stable SHA-256, nullable PDF fields, 404 on source file routes, 400 for malformed JSON, extra keys and duplicate section keys, 401 without token; two manual accounts coexist | PASS | [Added probe](../../backend/tests/qa/universal-profile-audit.mjs) |
| QA-01b | PDF source transitions | Attach, edit and replace with correct source and backup | Manual to `pdf_upload` to `pdf_and_manual` to `pdf_upload`. First attachment creates no backup, edit preserves the file hash, replacement creates one backup | PASS | Added probe |
| QA-02 | Legacy records, hashes and analysis staleness | Use legacy PDF hash, invalidate after edit and reanalyze | Legacy hash accepted, attached hash retained, prior analysis stale, tailoring refused with 409, fresh analysis used new profile digest | PASS | Added probe and [tailoring API suite](../../backend/tests/tailored-resume.test.js) |
| QA-02b | Deployed index migration and concurrency | Existing non-sparse index reconciles and concurrent operations stay consistent | Concurrent first saves left one row, concurrent updates preserved a coherent hash with last-write-wins behavior, and a scratch legacy unique index rejected a second missing Cloudinary ID until changed to sparse. Deployed index state and PDF replacement interleavings remain unverified | PARTIAL | [MasterResume model](../../backend/models/MasterResume.js) |
| QA-03a | Export without certifications | 201, downloadable PDF, CareerCraft AI metadata | 201 and successful authenticated retrieval. Actual Creator and Producer were AI Resume Builder and AI Resume Builder (pdf-lib) | FAIL | Added probe, direct PDF metadata inspection |
| QA-03b | Empty credential ID | Save, analyze, tailor, approve, export and download | 201 export and successful retrieval. Creator and Producer used CareerCraft AI | PASS | Added probe, focused certification round trip |
| QA-03c | Nonempty credential ID | Cert data survives PDF read-back and export | Approval passed, then export returned 422 `PDF_VALIDATION_FAILED` with `CONTENT_MISMATCH` in certifications | FAIL | Added probe, HTTP response |
| QA-04a | Deterministic classic-v1 | Accurate extraction and source bytes | Synthetic round-trip, classic upload, preview and integrity checks passed. Private original/reference-data test skipped | PARTIAL | [Extraction tests](../../backend/tests/extraction.test.js), [upload tests](../../backend/tests/master-resume.test.js) |
| QA-04b | Modern, two-column, table and multipage layouts | Text extracted, Gemini fallback produces accurate structured profiles | Expected text tokens present, fallback persisted fake-normalized data, and long fixture tail was outside AI prompt. Semantic reconstruction, column order and field accuracy with real Gemini remain unverified | PARTIAL | Added probe, fake provider |
| QA-04c | Invalid and unsupported PDF handling | Clean typed errors and no partial import | Image-only, blank and corrupt cases verified. Existing invalid-upload test stops at unstructured text, where a fake parser schema error yields 502 instead of 422. Encrypted fixture and full unsupported-without-AI matrix not executed | PARTIAL | Added probe and failed existing regression |
| QA-05 | Factual validation on import | Reject or flag unsupported structured fields instead of saving them as trusted evidence | Fake provider returned a valid-shaped invented certification and it persisted. Live provider behavior, malicious-document resistance and every field class remain unverified | FAIL | Added probe, [import parser](../../backend/services/resume-parser.service.js) |
| QA-06 | ATS matching and tailoring locks | Unsupported skills stay missing and blocked from draft suggestions | Existing matcher and tailoring fixtures kept NestJS and AWS Lambda missing when absent, blocked invented metrics and identity changes, and checked locked fields and certification evidence | PASS | [Matching](../../backend/tests/job-matching.test.js), [tailoring claims](../../backend/tests/tailoring-content.test.js), [focused tests](../../backend/tests/universal-profile.test.js) |
| QA-07 | Authentication, privacy and API behavior | Reject invalid/revoked tokens, scope user data and use safe errors | Existing API tests passed authentication, owner scoping, CORS, security headers, DB unavailable and field validation. Provider log assertion failed under forced test logging suppression, then passed in a separate development-logging run with environment-file loading intercepted | PARTIAL | [Auth](../../backend/tests/auth.test.js), [HTTP](../../backend/tests/app.test.js), [provider tests](../../backend/tests/gemini-provider.test.js) |
| QA-08 | Cloudinary storage | Upload, retrieve, validate integrity and roll back safely | Fake storage passed integrity, owner download, rollback and cleanup scenarios. A separately identified development Cloudinary account was unavailable for live verification | PARTIAL | [PDF suite](../../backend/tests/tailored-pdf.test.js) |
| QA-09 | Applications and Kanban | Preserve status, links, interviews, follow-ups, search and export | All application suites passed against disposable MongoDB, including transitions, undo, isolation, board and CSV formula handling | PASS | [Application status](../../backend/tests/applications-status.test.js), [board/CSV](../../backend/tests/applications-search-export.test.js) |
| QA-10 | Live Gemini and Cloudinary | Use isolated services for real layout and object validation | No isolated credentials established. No live services called | BLOCKED | Fake integrations above |
| QA-11 | Browser journeys | Complete PDF user, manual user and stale/reanalyze journeys | A and C completed on desktop with local signed-download stand-ins. A saved an application. B at 390 px registered, saved and reloaded a manual profile, analyzed, tailored and approved, then hit HTTP 422 at export | FAIL | [Local browser runner](../../backend/tests/qa/browser-journeys.mjs) |

## Test execution summary

| Command or check | Result |
|---|---|
| `npm ci --prefix backend` and `npm ci --prefix frontend` | Locked dependencies installed after the registry-access escalation |
| `npm run build --prefix frontend` | Passed. Vite reported a 579.58 kB minified JS chunk |
| `node --test backend/tests/universal-profile.test.js` | 3 passed |
| From `backend/`, `node --test --test-concurrency=1 "tests/**/*.test.js"` | 213 discovered, 210 passed, 2 failed, 1 skipped, 0 cancelled. Equivalent existing suite selection with serial execution so test files can safely reuse one explicitly isolated database |
| `node --test backend/tests/qa/universal-profile-audit.mjs` | 9 discovered, 5 passed, 4 failed, 0 skipped. The intentionally failing assertions preserve reproductions for the four confirmed product defects. |
| Browser automation | Chrome headless on the compiled app with loopback API. Journeys A and C passed, B failed at export. Download completion verified for A and C. |
| Frontend tests, lint, type checks | No configured scripts in the package manifests |
| Phase 1 check | Existing engine and fonts byte-identity test passed. Both engine files have SHA-256 `CDD4E16E5281804D0EDA24CD8B0E3C47AC846E1665DC94A6CF752C50ED8DFD12` |
| Live smoke commands | `npm run smoke:gemini` and `npm run smoke:cloudinary` require separately identified nonproduction credentials. Blocked |

Counts are per run. The focused tests are included in the full suite. The isolated API audit uses real Express, Mongoose, MongoDB and PDF processing, with scripted Gemini responses and in-memory storage. Browser runs use the real compiled frontend with that local API. The existing provider tests use a fake SDK client.

## Confirmed bugs

### P1 · Certification credential ID blocks export

Repro: run QA-03 or save a classic-v1-equivalent profile with a certification and a nonempty credential ID, run analysis, create and approve a version, then request PDF generation. Expected HTTP 201 and a downloadable artifact with matching structured content. Actual HTTP 422 for a certification mismatch. The renderer formats only name, issuer and date, the extractor sets ID to empty, and the validator compares the full certified content. Users can approve a profile that cannot be exported. Keep the frozen engine byte-identical. Define a reversible ID representation in the wrapper and extractor or explicitly define which structured fields are exported and validate against that contract. Add end-to-end cases for empty and nonempty IDs and delimiter-like content. [Renderer](../../backend/services/tailoring/resume-renderer.js#L64) · [Extractor](../../backend/services/pdf-extraction.service.js#L279) · [Validation](../../backend/services/tailored-pdf.service.js#L69)

### P1 · Valid summary-only manual profile cannot export

Repro: register, save a name and professional summary with no skills, experience or education, analyze a job, create and approve a version, then export. Expected a usable PDF from the approved profile. Actual 422 `PDF_VALIDATION_FAILED` with `TEMPLATE_MISMATCH` requiring technicalSkills, experience and education. Reproduced through the browser and isolated API. The profile schema accepts empty arrays and approval accepts the layout, while export applies the Phase 1 input compatibility checker’s required sections. Separate output validation from input compatibility, or enforce and explain output prerequisites before approval. Add a browser and HTTP regression for an early-career or sparse manual profile. [Profile schema](../../backend/validators/resume.schema.js#L65) · [Template checker](../../backend/services/template-check.service.js#L11) · [Export gate](../../backend/services/tailored-pdf.service.js#L74)

### P1 · Fallback stores unsupported facts

Repro: run QA-05 with a synthetic text PDF and a fake provider that returns a well-shaped certification absent from the input. Expected rejection or quarantine for review before downstream evidence uses the claim. Actual import persisted the invented certification. Parsed data is normalized and schema-checked, then saved as the master profile. The result demonstrates a factual validation gap independent of real-model compliance. Add source provenance checks and a review gate for unsupported or ambiguous facts. Add regression coverage for skills, credentials, organizations, roles, dates, education, achievements and quantities. [Parser](../../backend/services/resume-parser.service.js#L174) · [Persistence](../../backend/services/master-resume.service.js#L94) · [Evidence](../../backend/services/job-analysis/resume-evidence.js)

### P3 · PDF metadata branding differs by path

Repro: run QA-03 for an approved profile with and without certifications, then inspect Creator and Producer with pdf-lib metadata updates disabled. Both branches should show CareerCraft AI. Ordinary rendering produced AI Resume Builder and AI Resume Builder (pdf-lib), while certification rendering produced CareerCraft AI and CareerCraft AI (pdf-lib). This is visible in document properties. Apply public product metadata in the wrapper while keeping frozen engine bytes intact. Test both export branches and retained internal service identifiers. [Wrapper dispatch](../../backend/services/tailoring/resume-renderer.js#L134) · [Frozen metadata](../../backend/pdf/resume-template.mjs#L339)

### P2 · Unstructured upload regression and response contract

Repro: run the existing invalid-upload test against the configured fake AI. It expects 422 `EXTRACTION_INVALID`; the fallback calls the fake provider with the resume schema, receives an analysis-shaped default response and returns 502 `AI_INVALID_RESPONSE`. This confirms a regression against the test’s stated contract. Production status for an arbitrary non-resume document depends on the real provider and remains unverified. Decide how to distinguish a non-resume document from a provider error, then cover both outcomes with task-specific fixtures and assertions. [Existing assertion](../../backend/tests/master-resume.test.js#L83) · [Fallback](../../backend/services/master-resume.service.js#L82) · [Fake provider](../../backend/tests/helpers/fakeAi.js)

### Logging rerun

Re-ran the log-canary test alone with `NODE_ENV=development`, `LOG_LEVEL=info`, and an ephemeral Node preload that bypassed only the backend environment-file existence check. The test passed (1/1). No app files or logging policies were edited.

## Reproduction commands

Start a fresh loopback MongoDB on port 27187 with a temporary data directory. Set `NODE_ENV=test` and `TEST_MONGODB_URI=mongodb://127.0.0.1:27187/careercraft-profile-audit-test` before running the added API audit. To repeat the browser check, build with `VITE_API_URL=http://localhost:5180/api`, set `TEST_MONGODB_URI=mongodb://127.0.0.1:27187/careercraft-browser-test` and run `node backend/tests/qa/browser-server.mjs` from the repository root. Start headless Chrome with a temporary user-data directory and remote debugging on port 9229, then run `node backend/tests/qa/browser-journeys.mjs`. The browser server uses a loopback-only stand-in for signed downloads.

## Regression analysis

- Phase 1: synthetic extractor parity and PDF byte-identity checks passed. The private source fixture was intentionally absent.
- Phase 2: health, CORS, input handling and database availability tests passed.
- Phase 3: auth, original file and backup lifecycle, isolation and rollback passed except for the unstructured-upload regression.
- Phase 4: scoring, evidence, history and provider-response validation passed in their fixtures. The provider log test requires an enabled logger, while `NODE_ENV=test` suppresses all logs. The separately rerun assertion passed with development logging enabled and local environment-file loading intercepted.
- Phase 5: existing review, approval, versioning, storage and PDF regression cases passed. New nonempty-credential export, sparse manual export and ordinary metadata checks failed.
- Phase 6: existing application suites passed. Evidence covers the API and local database, with the browser observations recorded separately.

## Security findings and open concerns

Confirmed integrity gap: normalizing and validating the shape of a fake model response does not verify its source facts. Tests reproduced unsupported certification persistence. This is separate from existing evidence controls that reject unsupported wording at analysis and tailoring time. The audit did not establish live prompt-injection effectiveness, leakage, or cross-account access. The fallback may send contact details to Gemini as part of raw PDF text. Legacy index migration, real signed asset delivery, and concurrent profile edits also require separate verification.

## Recommended fix order

1. Restore the export contract for credential IDs and valid sparse manual profiles. Add round-trip, HTTP and browser regression coverage.
2. Establish grounding and review for fallback imports. Define user-facing error behavior for non-resume PDFs and provider failures, then isolate fixtures by task.
3. Correct public metadata at the renderer boundary and keep the byte-identity test in the gate.
4. Re-run isolated browser journeys and release-gate tests. Verify the deployed index in an isolated copy, run annotated layouts through a dedicated Gemini project and check private Cloudinary retrieval with a test account.

**Final verdict: NOT READY FOR DEPLOYMENT.** The audit reproduced user-visible PDF export failure and a profile factual-integrity gap. Application business logic, configurations, dependencies and frozen engine files were left unchanged. Findings await approval before fixes.
