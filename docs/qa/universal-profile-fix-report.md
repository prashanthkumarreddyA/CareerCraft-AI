# Universal profile stabilization report

**Release verdict: INSUFFICIENT EVIDENCE.** The fixes passed local regression and browser checks. Production-like verification with isolated Gemini and Cloudinary resources remains open.

The work started from `5c836ce` with the documentation and QA changes from the [original audit](universal-profile-audit.md) already in the worktree. Tests used fictional profiles and a fresh MongoDB 6.0.8 instance listening only on loopback. The full suite runs used separate disposable databases. Local browser and API checks used real Express, MongoDB and PDF processing with fake AI and file storage. Production services and data were not used.

## Fixes and evidence

| Audit finding | Root cause and fix | Verified behavior |
|---|---|---|
| Certification credential IDs blocked PDF export | The prior format omitted IDs and could not distinguish delimiters or a line break inside an ID. The renderer and extractor use visible labeled certification fields with reversible escaping and wrapping. Legacy certification bullets remain readable. | Empty and populated IDs exported over HTTP. A focused test read back two certifications, including a long name, special characters and a 252-character ID. Chrome downloaded a PDF with two populated IDs and compared the extracted certification objects. [Format](../../backend/services/certification-pdf-format.js) · [Extractor](../../backend/services/pdf-extraction.service.js) · [Focused tests](../../backend/tests/universal-profile.test.js) |
| Summary-only manual profiles passed approval but failed export | The output gate applied the original input-template completeness rules. It now checks the generated page format, fonts, unknown headings, content and layout against the populated sections and rendered base profile. Approval flags a blank name or populated sections missing from the profile order. | Summary-only and complete profiles exported without attached PDFs or fabricated sections. Content, style, page-count, hash, tampering and storage regressions passed. [PDF gate](../../backend/services/tailored-pdf.service.js) · [Template checks](../../backend/services/template-check.service.js) · [Approval](../../backend/services/tailored-resume.service.js) |
| AI fallback persisted unsupported profile facts | The parser previously trusted schema-valid output. It now requires a name and professional content and checks nonempty claims against normalized source text. It checks entry fields against nearby evidence for the primary name and excludes lines that match recognized instruction patterns. Unverified imports return 422 `EXTRACTION_UNVERIFIED` with field paths before saving. | The fake provider returned schema-valid fabricated skills, employers, dates, education, metrics, achievements and certifications. The API rejected the import and created no profile. A separate job-description test kept AWS Lambda and NestJS missing despite supplied AI claims of direct evidence. [Evidence gate](../../backend/services/resume-import-evidence.js) · [Parser](../../backend/services/resume-parser.service.js) · [API probes](../../backend/tests/qa/universal-profile-audit.mjs) · [JD regression](../../backend/tests/job-matching.test.js) |
| Unstructured-upload test returned provider error | The test used the default fake job-analysis answer for a resume-parser request. The API distinguishes schema-valid empty or insufficient extraction (422 `EXTRACTION_INVALID`) from malformed provider output (502 `AI_INVALID_RESPONSE`). | Both statuses asserted separately. Existing blank, image-only, corrupt, MIME and upload-size checks passed. The encrypted-PDF extraction path was not rerun with a new encrypted fixture. [Upload tests](../../backend/tests/master-resume.test.js) · [Extraction tests](../../backend/tests/extraction.test.js) |
| Logging assertion depended on environment settings | `NODE_ENV=test` suppresses real stream output. The test now captures provider calls to the logger with test-scoped mocks and checks that an expected warning was emitted without the prompt, response, or key canaries. | Passed with the focused provider suite and both complete runs. Production logging implementation stayed unchanged. [Log regression](../../backend/tests/gemini-provider.test.js) |
| PDF Creator and Producer varied with the certification branch | The ordinary path inherited legacy metadata from the frozen engine. The user-facing wrapper sets both fields to `CareerCraft AI` in both branches. | Verified the metadata in both branches with pdf-lib metadata updates disabled, and on the actual browser downloads. Frozen engine and font byte-identity tests passed. [Renderer](../../backend/services/tailoring/resume-renderer.js) · [PDF regressions](../../backend/tests/tailored-pdf.test.js) |

## Before and after

| Check | Audit baseline | Stabilization |
|---|---|---|
| Complete backend suite | 210 passed, 2 failed, 1 skipped | Two runs, each 214 passed, 0 failed, 1 skipped |
| Focused universal profile suite | 3 passed | 4 passed |
| Isolated API regression probes | 5 passed, 4 failed | 9 passed, 0 failed |
| Frontend production build | Passed | Passed with the existing bundle-size warning |
| Browser A, PDF upload through tracking | Passed | Passed and inspected downloaded PDF metadata |
| Browser B, manual profile | Failed at export | Passed at 390 px for both summary-only and complete profiles. Read back two nonempty credential IDs |
| Browser C, edit and re-analysis | Passed | Passed with stale UI, re-analysis and downloaded PDF |
| Live Gemini and Cloudinary | Blocked | Blocked pending isolated credentials |

The private original Phase 1 resume comparison is the one skipped test in each complete run. The synthetic Phase 1 round trip and engine/font identity test passed. Both frozen engine copies retained SHA-256 `CDD4E16E5281804D0EDA24CD8B0E3C47AC846E1665DC94A6CF752C50ED8DFD12`. No frontend test, lint or type-check scripts are configured.

The full suite ran from `backend/` using `node --test --test-concurrency=1 "tests/**/*.test.js"` with `NODE_ENV=test` and a dedicated loopback `TEST_MONGODB_URI` per run. The focused checks ran using `node --test backend/tests/universal-profile.test.js` and `node --test backend/tests/qa/universal-profile-audit.mjs`. The frontend build ran with `npm run build --prefix frontend` and `VITE_API_URL=http://localhost:5180/api`. The headless Chrome runner and isolated server are reproducible from the [QA scripts](../../backend/tests/qa/).

## Integrity, compatibility and remaining verification

The import gate is deliberately conservative. It rejects an uncertain AI result before persistence and directs the user to retry or enter genuine information through the existing editor. It compares normalized literal evidence and nearby entry text. It does not authenticate source documents, guarantee import completeness, resolve all ambiguous associations, or recognize every prompt-injection pattern. The 30,000-character cap and PDF reading order still affect results. The `source` field tracks PDF and manual changes at profile level. Existing records were not retroactively reverified, and previously stored exports retain their existing metadata.

The isolated API probes verified legacy `fileHash` fallback, `profileHash` staleness, re-analysis, current and replaced PDFs, manual profiles and sparse-unique behavior. No production index or schema was changed. Existing storage, approval, history and application suites passed. Verification of the deployed index on an isolated copy and migration planning remain separate from this change.

For live verification, configure a dedicated Gemini project with `GEMINI_API_KEY` and `GEMINI_MODEL`, an isolated Cloudinary account with `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET`, and a disposable `MONGODB_URI`. Use the existing smoke commands and repeat annotated layout imports, benign prompt-injection fixtures and private upload/download/replacement flows with fictional data. Check actual rejection and omission rates before release. The [deployment guide](../10-deployment-guide.md) lists the remaining backend and frontend variables.

No dependency, package identifier, health identifier, production configuration or frozen engine changes were made. No commit, push or deployment was performed.
