

# CareerCraft AI changelog

## Profile stabilization

- Export preserves full certification fields, including wrapped credential IDs, and validates the visible sections of sparse manual profiles against read-back.
- Creator and Producer both use CareerCraft AI in user-facing exports. The frozen Phase 1 engine and technical identifiers are unchanged.
- AI fallback verifies returned facts against normalized PDF text before persistence. Missing or ambiguous evidence returns actionable errors. Job descriptions and resume text are passed as untrusted JSON data.
- Tests now distinguish invalid provider responses from insufficient resume information and assert log safety independently of the configured log level.

See the [fix report](qa/universal-profile-fix-report.md). The entries below record the original profile commit and its historical limitations.

## Profile update in `5c836ce`

### Implemented

- PDF import keeps deterministic extraction and adds Gemini parsing when structured extraction fails layout/schema checks or finds unknown sections. Raw extraction uses selectable text. [Import service](../backend/services/master-resume.service.js) · [Extractor](../backend/services/pdf-extraction.service.js) · [Parser](../backend/services/resume-parser.service.js)
- An authenticated JSON endpoint creates manual profiles and edits PDF-backed profiles. PDF metadata is optional and source is tracked as `manual`, `pdf_upload` or `pdf_and_manual`. The browser editor supports profile sections and certifications. [Routes](../backend/routes/resume.routes.js) · [Model](../backend/models/MasterResume.js) · [Editor](../frontend/src/components/ProfileEditor.jsx)
- Certifications flow through the profile schema, analysis evidence and tailoring locks. The renderer adds certification paragraphs, and the PDF validator compares them after re-extraction. [Schema](../backend/validators/resume.schema.js) · [Evidence](../backend/services/job-analysis/resume-evidence.js) · [Locks](../backend/services/tailoring/content-builder.js) · [PDF validation](../backend/services/tailored-pdf.service.js)
- Profile saves store a SHA-256 content hash. Analysis and tailoring compare snapshots with `profileHash ?? fileHash` and flag changed or missing profiles as stale. [Profile service](../backend/services/master-resume.service.js) · [Analysis service](../backend/services/job-analysis.service.js) · [Tailoring service](../backend/services/tailored-resume.service.js)
- The output registry contains `classic-v1`. The browser title and navigation display CareerCraft AI, as does certification-renderer metadata. Technical package, deployment and health identifiers are retained. [Renderer](../backend/services/tailoring/resume-renderer.js) · [HTML](../frontend/index.html) · [App layout](../frontend/src/layouts/AppLayout.jsx) · [Health controller](../backend/controllers/health.controller.js)

### Existing capabilities

Phases 1–6 cover the frozen PDF engine, the application foundation, account access and original file management, job analysis, evidence-checked tailoring, and application tracking. See the [phase guide](03-phase-wise-features.md).

### Known limitations and open verification

- Selectable text is required for import. PDF reading order and the 30,000-character AI cap can affect accuracy. The prompt forbids invented facts, and schema validation checks structure. Grounding against the original text is a manual review step. [Extractor](../backend/services/pdf-extraction.service.js) · [Parser](../backend/services/resume-parser.service.js)
- Credential IDs can be saved but are omitted by the renderer. Read-back assigns an empty ID, so a nonempty ID produces a round-trip mismatch and can block export. Profiles whose API payload omits populated sections from `sectionOrder` also need export checks. [Schema](../backend/validators/resume.schema.js) · [Renderer](../backend/services/tailoring/resume-renderer.js) · [PDF validation](../backend/services/tailored-pdf.service.js)
- The ordinary render branch still uses the frozen engine's AI Resume Builder creator and producer. [Renderer](../backend/services/tailoring/resume-renderer.js) · [Frozen engine](../backend/pdf/resume-template.mjs)
- Verify legacy index reconciliation, legacy snapshots after first save, and concurrent profile edits and PDF replacement in independent QA. Tailored resume detail omits `masterChanged` when the current profile is missing, while lists compare the missing hash with the snapshot and mutation guards still reject it. [Tailoring service](../backend/services/tailored-resume.service.js) · [Model](../backend/models/MasterResume.js) · [Profile service](../backend/services/master-resume.service.js)
- Antigravity reported a passing frontend production build and three passing focused tests. Independent QA is pending. [Test strategy](09-testing-strategy.md) · [QA plan](qa/universal-profile-test-plan.md)

### Planned

Interview preparation and additional output templates remain roadmap items. See the [roadmap](13-future-roadmap.md).
