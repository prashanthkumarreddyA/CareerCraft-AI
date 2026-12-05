# CareerCraft AI final UI QA

**Verdict · READY WITH NONBLOCKING LIMITATIONS**

Phases A through F cover the shared slate-and-blue design system, workspace and authentication, dashboard and profile, analysis and PDF export, application tracking, and final QA. The production build passed. The complete backend suite finished with **214 passed, zero failed, and one preserved skip**. Chrome exercised the redesigned workflows on isolated fixtures. Netlify and Render configuration and external provider contracts are unchanged.

## Visual and responsive results

Chrome 149 rendered all application routes using the compiled frontend. I reviewed the shell, headings, controls, status indicators, feedback, cards and PDF frames against the design system and the prior captures. The matrix includes long synthetic company names and titles, a populated profile editor and a 152-character credential ID. The board uses a labeled, internally scrollable region. PDF previews use the native viewer and have separate Open and Download actions.

| Screen | 320 | 390 | 768 | 1024 | 1440 | Chrome 200% |
|---|---|---|---|---|---|---|
| Login and registration | Pass | Pass | Pass | Pass | Pass | Pass |
| Dashboard | Pass | Pass | Pass | Pass | Pass | Pass |
| Master profile, editor and attached PDF | Pass | Pass | Pass | Pass | Pass | Pass |
| Job form, history and results | Pass | Pass | Pass | Pass | Pass | Pass |
| Tailoring review and PDF export | Pass | Pass | Pass | Pass | Pass | Export passed. Review covered in Phase D |
| Application list, board, create, detail and edit | Pass | Pass | Pass | Pass | Pass | Pass |
| Not found | Pass | Pass | Pass | Pass | Pass | Pass |

Pass means the rendered page fit the document viewport and the expected route content was present. At 200% Chrome zoom, the 1440 px desktop viewport reflowed to 720 CSS px. The native embedded PDF toolbar can use its own scrolling and zoom on narrow screens.

Representative local captures include [dashboard](screenshots/phase-f/dashboard-1440.jpg), [mobile navigation](screenshots/phase-f/navigation-390.jpg), [long profile](screenshots/phase-f/profile-manual-large-390.jpg), [ATS results](screenshots/phase-f/ats-results-390.jpg), [board](screenshots/phase-f/application-board-390.jpg), [PDF retry](screenshots/phase-f/pdf-preview-error-390.jpg), and the [route error boundary](screenshots/phase-f/route-boundary-1440.jpg). Git excludes the entire screenshot directory.

## Accessibility and recovery

- Keyboard and Chrome accessibility tree checks covered the visible skip link and focus outline, skip destination, drawer and close control names, current navigation state, focus containment, Escape and return to Menu, and moving focus to main content after selecting a route. Associated company, job title and email labels, the named preview and board region, loading status and error alert were verified. The PDF retry measured at least 44 px on mobile, and the list skeleton stopped animating with reduced motion.
- Rendered token contrast was 6.70:1 for primary on white, 7.24:1 for secondary text on canvas, 17.85:1 for ink on white, 4.76:1 for control borders on white, 7.15:1 for the active navigation pair and 6.80:1 for the error pair. This was a targeted audit, with screen-reader speech, a complete contrast inventory and other-browser coverage outstanding.
- Chrome verified the invalid-route screen and dashboard recovery. A test-only change to the built bundle forced a component render exception. The route boundary displayed its fallback and the dashboard link recovered the app. The original bundle was restored after the check. Console diagnostics showed the expected caught exception during the injected crash.
- Blocking PDF and list requests produced recoverable errors. A throttled request showed a loading announcement. Chrome recovered from an offline board request via Try again, redirected an expired stored session and blocked signed-out access to protected routes. Real login, registration and logout used the isolated API.

## Regression and PDF integrity

The full backend suite ran serially against a dedicated loopback MongoDB instance and a separate regression database. The one skipped test requires the unavailable private Phase 1 PDF and extraction baseline. No substitute was created. The frontend package has no test command or standalone frontend tests. The production build and Chrome journeys exercised the frontend.

- **Profile and analysis.** Chrome imported and replaced a synthetic PDF, then downloaded the old attachment from Private backups and matched its bytes against the original through the signed fixture endpoint. The journeys edited the profile, created a manual profile, saved two certifications and checked persistence after reload. They submitted descriptions, inspected match results and missing AWS Lambda and NestJS, and reanalyzed after a stale profile change. Earlier Phase D browser evidence covers history, evidence, individual decisions, approval validation and explicitly confirmed overrides. The complete suite covers related-skill credit, unsupported claims and revision guards.
- **Tailoring and tracking.** Chrome generated, bulk-accepted, approved and exported tailored versions. An application created from analysis displayed the linked analysis and the selected PDF-ready resume. The tracker recheck covered search, filters, sort, CSV, both status input paths, history and undo, interviews, follow-ups and delete with Escape cancellation and focus return. Create and edit also passed in the earlier integrated journey.
- **PDF.** Both downloaded workflows began with `%PDF-`, parsed with pdf-lib and the application extractor, and carried CareerCraft AI creator and producer metadata. Chrome rendered the downloaded [PDF-backed export](screenshots/phase-f/downloaded-pdf-backed.jpg) and [certified manual export](screenshots/phase-f/downloaded-manual-certified.jpg) in its native viewer. The in-app Open action created a separate PDF Blob tab. Two populated certification IDs survived extraction, including the 152-character value. The app's validation disclosure confirmed classic-v1, and the long-ID fixture uses the renderer's existing visible continuation marks.
- **External integrations.** Browser QA used local Gemini and Cloudinary stand-ins. Prior live results cover non-classic import, evidence, private storage, authenticated and signed delivery, replacement and hosted MongoDB. No live provider calls were made during Phase F. [Live release readiness report](../qa/release-readiness-report.md)

## Confirmed defects and fixes

- Success messages from successive tailoring actions could stack over the mobile review and export controls. Generation, bulk review, approval and PDF completion now update the same version-specific success notification. Errors and confirmations keep their existing behavior.
- The PDF preview offered retry via a small button and displayed errors without an announced alert. The preview now uses the shared error alert and secondary button. The loading spinner honors reduced motion. Retrying after clearing the test fault restored the iframe.
- A pending application search could overwrite a newer status filter. The debounce now applies its query to the current filters. A Chrome regression changed status while the debounce was pending, then cleared filters and changed the sort. Both choices persisted and CSV export remained available.

## Bundle and code review

The build has one main JavaScript chunk. A separate build from Git HEAD using the same local dependencies measured 579.58 kB minified and 168.11 kB gzip. The Phase F build measured 570.81 kB minified and 169.68 kB gzip with the same QA API URL. Minified JavaScript decreased by about 1.5%, while compressed JavaScript grew by about 1%. CSS fell from 66.92 kB to 36.17 kB minified and 7.85 kB gzip. The existing 500 kB warning remains.

Approximate source-map attribution for the QA build shows React DOM at 207 kB, app code at 174 kB, React Router at 92 kB and Axios at 57 kB. Lucide contributes about 14 kB. Source-map attribution estimates generated characters and is separate from compressed transfer sizes. Route-level splitting of tailoring and the tracker could reduce entry cost. Measure cold navigation and caching before making that change. No dependency or chunking changes were needed for release.

The source review consolidated a duplicate import. The only application console call found is the development-only route error diagnostic. No general stylesheet rewrites were needed.

## Protected files and Git

- The two frozen engine copies share SHA-256 `CDD4E16E5281804D0EDA24CD8B0E3C47AC846E1665DC94A6CF752C50ED8DFD12`. The four shipped Carlito fonts and the license match their Phase 1 counterparts byte for byte.
- The Git diff preserves backend code, API contracts, database schemas, authentication and provider services, Blob construction and signed PDF download behavior. Netlify and Render configuration match Git HEAD. The staged, unstaged and new files had no credential-pattern matches in a targeted scan. The screenshot ignore rule applies to every phase. Git lists no tracked screenshots or temporary QA files.

## Deployment checklist

1. Review and approve the final diff and screenshots. Record the current successful Netlify deploy as the rollback target.
2. Confirm Netlify's production API URL points to the existing Render service and verify the intended frontend origin against its CORS configuration. Keep credentials in the platform environment.
3. Include the new shared frontend components and Markdown reports when preparing the commit. Review the staged file list and keep local screenshots and temporary data out of it.
4. After the owner pushes, check the Netlify build and deep-link rewrites, then run the smoke checks below with a synthetic account.

## Post-deployment smoke checklist

1. Check health, registration, login, protected-link navigation, logout and mobile menu.
2. Save a manual profile with a certification ID. Upload a synthetic selectable-text PDF on a separate synthetic account and confirm original and backup delivery behind authentication.
3. Analyze a synthetic job, verify known missing skills, approve a tailored version and open and download the PDF. Verify the binary signature and certification read-back.
4. Create an application, change status, undo, and export the list. Check a deep link and try an invalid URL. Inspect browser errors and service logs.

## Rollback

If smoke checks reveal a release regression, republish the recorded last successful Netlify deployment, then verify the API target, login, a protected deep link, and an existing signed PDF download. Phase F requires no database migration or backend rollback. Retain the failed deploy logs and reproduce against isolated fixtures before attempting another release.

## Remaining limitations

The private extraction baseline, screen-reader speech and additional browsers remain unverified. Native PDF toolbar behavior varies by viewport. The pre-existing sign-in flow can land on Dashboard after opening a protected deep link. Production smoke checks await deployment. No commit, push or deployment was performed.
