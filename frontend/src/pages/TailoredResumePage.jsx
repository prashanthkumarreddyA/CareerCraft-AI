import Button from '../components/Button';
import PageHeader from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/PageState';
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { AlertTriangle, ArrowLeft, CheckCheck, Copy, Lock, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '../components/ConfirmDialog';
import ChangeCard, { IssueList } from '../components/tailoring/ChangeCard';
import OrderChangeCard from '../components/tailoring/OrderChangeCard';
import PdfPanel from '../components/tailoring/PdfPanel';
import { BlockedPanel, CoveragePanel, GapsPanel, LayoutPanel } from '../components/tailoring/ReviewPanels';
import {
  acceptAllChanges,
  approveTailoredResume,
  decideChange,
  deleteTailoredResume,
  duplicateTailoredResume,
  fetchTailoredResume,
} from '../services/tailoredResume.service';
import { formatDateTime } from '../utils/format';

const STATUS = {
  draft: ['Draft: review the changes', 'bg-amber-50 text-amber-800 border-amber-200'],
  approved: ['Approved: content frozen', 'bg-sky-50 text-sky-800 border-sky-200'],
  pdf_ready: ['PDF ready', 'bg-emerald-50 text-emerald-800 border-emerald-200'],
};

export default function TailoredResumePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: 'loading', resume: null, error: null });
  const [approving, setApproving] = useState(false);
  const [approvalProblems, setApprovalProblems] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    try {
      setState({ status: 'ready', resume: await fetchTailoredResume(id), error: null });
    } catch (error) {
      setState({ status: 'error', resume: null, error });
    }
  }, [id]);

  useEffect(() => {
    setState({ status: 'loading', resume: null, error: null });
    load();
  }, [load]);

  const resume = state.resume;
  const setResume = (r) => setState({ status: 'ready', resume: r, error: null });

  /** Sends a decision with the latest revision; returns { ok } or { claimIssues } for unsupported edits. */
  async function onDecide(changeId, body) {
    try {
      setResume(await decideChange(resume.id, changeId, { ...body, expectedRevision: resume.revision }));
      setApprovalProblems(null);
      return { ok: true };
    } catch (err) {
      if (err.code === 'CLAIM_CHECK_FAILED' || (err.code === 'REVIEW_REQUIRED' && body.decision === 'edit')) return { claimIssues: err.details?.issues ?? [] };
      if (err.code === 'REVIEW_REQUIRED') {
        toast.error('This suggestion may change the meaning of the original. Tick the review box on the card first.');
        await load();
        return { ok: false };
      }
      if (err.code === 'REVISION_CONFLICT' || err.code === 'VERSION_LOCKED') {
        toast.error(err.message);
        await load();
        return { ok: false };
      }
      toast.error(err.details?.issues?.[0]?.message ?? err.message);
      return { ok: false };
    }
  }

  async function acceptAll() {
    try {
      const updated = await acceptAllChanges(resume.id, resume.revision);
      setResume(updated);
      const waiting = updated.changes.filter((c) => c.decision === 'pending').length;
      toast.success(waiting ? `Suggestions accepted. ${waiting} still need${waiting === 1 ? 's' : ''} your review.` : 'All suggestions accepted. Review the result before approving.', {
        id: `tailoring-progress-${resume.id}`,
      });
    } catch (err) {
      toast.error(err.message);
      if (err.code === 'REVISION_CONFLICT') load();
    }
  }

  async function approve() {
    setApproving(true);
    setApprovalProblems(null);
    try {
      setResume(await approveTailoredResume(resume.id, resume.revision));
      toast.success('Content approved. You can now generate the PDF.', { id: `tailoring-progress-${resume.id}` });
    } catch (err) {
      setApprovalProblems(err.details?.problems ?? [{ message: err.message }]);
      toast.error(err.message);
      if (err.code === 'REVISION_CONFLICT') load();
    } finally {
      setApproving(false);
    }
  }

  async function duplicate() {
    try {
      const copy = await duplicateTailoredResume(resume.id);
      toast.success(`Version ${copy.versionNumber} created as an editable draft.`);
      navigate(`/tailored-resumes/${copy.id}`);
    } catch (err) {
      toast.error(err.message);
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await deleteTailoredResume(resume.id);
      toast.success('Version deleted.');
      navigate(`/job-analysis/${resume.jobAnalysisId}`, { replace: true });
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  }

  if (state.status === 'loading') return <LoadingState label="Loading tailored resume" />;
  if (state.status === 'error') {
    return <ErrorState>{state.error.status === 404 ? 'This tailored resume does not exist or has been deleted.' : state.error.message}</ErrorState>;
  }

  const readOnly = resume.status !== 'draft';
  const [statusLabel, statusClass] = STATUS[resume.status];
  const byId = Object.fromEntries(resume.changes.map((c) => [c.changeId, c]));
  const base = resume.baseContent;
  const { progress } = resume;

  return (
    <div className="space-y-6">
      <Link to={`/job-analysis/${resume.jobAnalysisId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-800 hover:underline">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to the job analysis
      </Link>

      <PageHeader
        title={`Tailored resume · version ${resume.versionNumber}`}
        description={<span className="wrap-anywhere">{resume.jobTitle} at {resume.companyName} · created {formatDateTime(resume.createdAt)}{resume.copiedFrom && ` · copied from version ${resume.copiedFrom.versionNumber}`}</span>}
        actions={
          <div className="flex flex-wrap gap-2">
            {readOnly && <Button variant="secondary" disabled={resume.masterChanged} onClick={duplicate}><Copy className="size-4" aria-hidden="true" /> Duplicate to edit</Button>}
            <Button variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)}><Trash2 className="size-4" aria-hidden="true" /> Delete</Button>
          </div>
        }
      />
      <p className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${statusClass}`}>
        {readOnly && <Lock className="size-3" aria-hidden="true" />}{statusLabel}
      </p>

      {resume.masterChanged && (
        <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>Your master resume has changed since this version was created. It is kept for reference but can no longer be approved, turned into a PDF or copied (any PDF already generated stays downloadable). Run a new analysis to tailor your current resume.</p>
        </div>
      )}

      {!readOnly && (
        <section className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-panel border border-divider bg-surface p-4 lg:sticky lg:top-2 lg:z-10">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-slate-900">
              {progress.total - progress.pending} of {progress.total} changes decided
              {progress.overrides > 0 && <span className="text-red-700"> · {progress.overrides} override(s)</span>}
            </p>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              <div className="h-full bg-primary" style={{ width: `${progress.total ? ((progress.total - progress.pending) / progress.total) * 100 : 100}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {progress.pending > 0 && (
              <Button
                variant="secondary"
                onClick={acceptAll}
                title="Suggestions that may change the meaning of the original are skipped: review them on their cards."
              >
                <CheckCheck className="size-4" aria-hidden="true" /> Accept all suggestions
              </Button>
            )}
            <Button
              onClick={approve}
              pending={approving}
              disabled={resume.masterChanged || progress.pending > 0 || !resume.layout.passed}
              title={progress.pending > 0 ? 'Decide every change first' : undefined}
            >
              Approve content
            </Button>
          </div>
          {progress.pending > 0 && <p className="w-full text-xs text-secondary">Bulk acceptance skips suggestions that need individual review.</p>}
          {!resume.layout.passed && <p className="w-full text-sm text-danger">Resolve the layout issues before approving this version.</p>}
          {approvalProblems && (
            <div className="w-full">
              <IssueList tone="red" issues={approvalProblems} />
            </div>
          )}
        </section>
      )}

      {readOnly && <PdfPanel resume={resume} onUpdated={setResume} />}

      <details className="rounded-panel border border-divider bg-surface">
        <summary className="cursor-pointer rounded-panel p-4 text-sm font-semibold">Coverage, gaps and layout checks</summary>
        <div className="grid grid-cols-1 gap-3 border-t border-divider p-3 xl:grid-cols-3">
          <CoveragePanel coverage={resume.coverage} />
          <GapsPanel gaps={resume.gaps} />
          <LayoutPanel layout={resume.layout} />
        </div>
      </details>

      <BlockedPanel blocked={resume.blocked} />

      {resume.changes.length === 0 && <p className="rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">No changes were proposed: your master resume already fits this job as well as its facts allow.</p>}

      {byId.summary && (
        <section className="space-y-3">
          <h2 className="font-semibold text-slate-900">Professional summary</h2>
          <ChangeCard change={byId.summary} title="Summary" readOnly={readOnly} onDecide={onDecide} />
        </section>
      )}

      {byId['skills-order'] && (
        <section className="space-y-3">
          <h2 className="font-semibold text-slate-900">Technical skills</h2>
          <OrderChangeCard change={byId['skills-order']} title="Skills order" readOnly={readOnly} onDecide={onDecide} />
        </section>
      )}

      {base.experience.map((role, r) => {
        const order = byId[`order-${r + 1}`];
        const bulletChanges = resume.changes.filter((c) => c.type === 'bullet' && c.target.roleIndex === r);
        if (!order && !bulletChanges.length) return null;
        return (
          <section key={r} className="space-y-3">
            <h2 className="font-semibold text-slate-900">
              {role.title} <span className="font-normal text-slate-500">· {role.company} · {[role.startDate, role.endDate].filter(Boolean).join(' – ')}</span>
            </h2>
            {order && <OrderChangeCard change={order} title="Bullet order" bullets={role.bullets} readOnly={readOnly} onDecide={onDecide} />}
            {bulletChanges.map((c) => (
              <ChangeCard key={c.changeId} change={c} title={`Bullet ${c.target.bulletIndex + 1}`} readOnly={readOnly} onDecide={onDecide} />
            ))}
          </section>
        );
      })}

      <ConfirmDialog
        open={confirmDelete}
        title={`Delete version ${resume.versionNumber}?`}
        message="The tailored content, its decisions and any generated PDF are permanently deleted. Your master resume is not affected."
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
