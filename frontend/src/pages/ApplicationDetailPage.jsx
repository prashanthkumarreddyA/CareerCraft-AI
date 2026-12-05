import { ErrorState, LoadingState } from '../components/PageState';
import Button from '../components/Button';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ExternalLink, Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import ConfirmDialog from '../components/ConfirmDialog';
import * as svc from '../services/jobApplication.service';
import { EMPLOYMENT_TYPES, formatDate, formatExperience, formatSalary, SOURCES, StatusChip } from '../components/applications/meta';
import { FollowUpsPanel, InterviewsPanel, ResumePanel, StatusPanel } from '../components/applications/DetailPanels';

function Row({ label, children }) {
  return (
    <div className="grid gap-1 py-2 sm:grid-cols-[8rem_minmax(0,1fr)] sm:gap-2 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 [overflow-wrap:anywhere] text-ink">{children || '—'}</dd>
    </div>
  );
}

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [state, setState] = useState({ status: 'loading', app: null, error: null });
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    svc
      .fetchApplication(id)
      .then((app) => setState({ status: 'ready', app, error: null }))
      .catch((error) => setState({ status: 'error', app: null, error }));
  }, [id]);
  useEffect(load, [load]);

  const app = state.app;
  // Latest application (with its current revision) and a queue, so quick successive actions run
  // one after another, each with the revision returned by the previous one.
  const appRef = useRef(null);
  appRef.current = state.app;
  const queue = useRef(Promise.resolve());

  /**
   * Runs one change with the latest revision (changes are queued). Returns true on success. A
   * revision conflict (changed in another tab) reloads the latest version instead of overwriting it.
   */
  function run(action) {
    const next = queue.current.then(() => perform(action));
    queue.current = next.catch(() => {});
    return next;
  }

  async function perform(action) {
    const a = appRef.current;
    if (!a) return false;
    const actions = {
      changeStatus: (status, note) => svc.changeStatus(a.id, status, a.revision, note),
      undoStatus: () => svc.undoStatus(a.id, a.revision),
      setLinks: (links) => svc.setLinks(a.id, links, a.revision),
      addInterview: (body) => svc.addInterview(a.id, { ...body, expectedRevision: a.revision }),
      updateInterview: (iid, body) => svc.updateInterview(a.id, iid, { ...body, expectedRevision: a.revision }),
      rescheduleInterview: (iid, body) => svc.rescheduleInterview(a.id, iid, { ...body, expectedRevision: a.revision }),
      cancelInterview: (iid, body) => svc.cancelInterview(a.id, iid, { ...body, expectedRevision: a.revision }),
      addFollowUp: (body) => svc.addFollowUp(a.id, { ...body, expectedRevision: a.revision }),
      updateFollowUp: (fid, body) => svc.updateFollowUp(a.id, fid, { ...body, expectedRevision: a.revision }),
      deleteFollowUp: (fid) => svc.deleteFollowUp(a.id, fid, a.revision),
    };
    try {
      const updated = await action(actions);
      appRef.current = updated;
      setState({ status: 'ready', app: updated, error: null });
      return true;
    } catch (err) {
      const detail = err.details?.[0]?.message;
      toast.error(detail && err.code === 'VALIDATION_ERROR' ? detail : err.message);
      if (err.code === 'REVISION_CONFLICT') load();
      return false;
    }
  }

  async function remove() {
    setDeleting(true);
    try {
      await svc.deleteApplication(app.id);
      toast.success('Application deleted. Linked analyses and resumes were kept.');
      navigate('/applications', { replace: true });
    } catch (err) {
      toast.error(err.message);
      setDeleting(false);
    }
  }

  if (state.status === 'loading') return <LoadingState label="Loading application" />;
  if (state.status === 'error') {
    return (
      <div className="space-y-4">
        <Link to="/applications" className="inline-flex min-h-11 items-center gap-2 rounded-control px-2 text-sm font-semibold text-secondary hover:bg-brand-50 hover:text-primary lg:min-h-10">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Applications
        </Link>
        <ErrorState>{state.error.status === 404 ? 'This application does not exist or belongs to another account.' : state.error.message}</ErrorState>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Link to="/applications" className="inline-flex min-h-11 items-center gap-2 rounded-control px-2 text-sm font-semibold text-secondary hover:bg-brand-50 hover:text-primary lg:min-h-10">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Applications
      </Link>
      <PageHeader
        title={<span className="[overflow-wrap:anywhere]">{app.jobTitle}</span>}
        description={<span className="flex flex-wrap items-center gap-2 [overflow-wrap:anywhere]">
          <span>{app.companyName}{app.location && ` · ${app.location}`}</span>
          <StatusChip status={app.status} />
        </span>}
        actions={<div className="flex flex-wrap gap-2">
          <Link to={`/applications/${app.id}/edit`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-transparent bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover lg:min-h-10">
            <Pencil className="size-4" aria-hidden="true" /> Edit
          </Link>
          <Button variant="secondary" className="!text-danger" onClick={() => setConfirmDelete(true)}>
            <Trash2 className="size-4" aria-hidden="true" /> Delete
          </Button>
        </div>}
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="min-w-0 space-y-6">
          <InterviewsPanel app={app} run={run} />
          <FollowUpsPanel app={app} run={run} />
          <Card as="section" aria-labelledby="details-heading">
            <h2 id="details-heading" className="mb-3 text-section font-semibold text-ink">
              Details
            </h2>
            <dl className="divide-y divide-slate-100">
              <Row label="Application date">{app.applicationDate && formatDate(app.applicationDate)}</Row>
              <Row label="Employment type">{EMPLOYMENT_TYPES[app.employmentType]}</Row>
              <Row label="Salary">{formatSalary(app.salary)}</Row>
              <Row label="Experience">{formatExperience(app.experience)}</Row>
              <Row label="Source">{[SOURCES[app.source], app.sourceDetail].filter(Boolean).join(' · ')}</Row>
              <Row label="Job URL">
                {app.jobUrl && (
                  <a href={app.jobUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-brand-800 hover:underline">
                    <span className="break-all">{app.jobUrl}</span> <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                  </a>
                )}
              </Row>
              <Row label="Notes">{app.notes && <span className="whitespace-pre-line">{app.notes}</span>}</Row>
            </dl>
            <details className="mt-3">
              <summary className="cursor-pointer text-sm font-medium text-brand-800">Saved job description{app.jobDescription ? '' : ' (none)'}</summary>
              {app.jobDescription && <pre className="mt-2 max-h-96 overflow-auto whitespace-pre-wrap [overflow-wrap:anywhere] rounded-control bg-canvas p-3 font-sans text-sm text-slate-700">{app.jobDescription}</pre>}
            </details>
          </Card>
        </div>
        <div className="space-y-6">
          <StatusPanel app={app} run={run} />
          <ResumePanel app={app} run={run} />
        </div>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this application?"
        message="This deletes the application with its interviews, follow-ups and history. Your master resume, job analyses and tailored resumes are kept."
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={remove}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
