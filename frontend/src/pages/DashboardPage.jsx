import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Database, Loader2, RefreshCw, Server, AlertCircle, FileText, ArrowRight, ScanSearch } from 'lucide-react';
import { useBackendStatus } from '../context/BackendStatusContext';
import { useMasterResume } from '../hooks/useMasterResume';
import { API_URL } from '../utils/env';
import { formatDateTime } from '../utils/format';
import { listJobAnalyses } from '../services/jobAnalysis.service';
import PageHeader from '../components/PageHeader';
import Card from '../components/Card';
import DashboardApplications from '../components/applications/DashboardApplications';

function MasterResumeCard({ status, resume, error }) {
  return (
    <Card as="section">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-800">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900">Master resume</h2>
            {status === 'loading' && <p className="text-sm text-slate-500">Checking…</p>}
            {status === 'error' && <p className="text-sm text-red-700">{error?.message}</p>}
            {status === 'ready' && !resume && <p className="text-sm text-slate-600">Create a manual profile or upload a PDF.</p>}
            {status === 'ready' && resume && (
              <p className="break-words text-sm text-slate-600 sm:truncate">
                <span className="font-medium text-ink">{resume.hasPdf ? resume.originalFileName : 'Manual profile'}</span>
                {' · '}{resume.hasPdf ? `Uploaded ${formatDateTime(resume.uploadedAt)}` : 'Ready for job analysis'}
              </p>
            )}
          </div>
        </div>
        <Link to="/master-resume" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-900">
          {status === 'ready' && !resume ? 'Set up profile' : 'Manage'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

function JobAnalysisCard({ needsProfile }) {
  const [state, setState] = useState({ status: 'loading', total: 0, latest: null });
  useEffect(() => {
    let active = true;
    listJobAnalyses({ limit: 1 })
      .then((d) => active && setState({ status: 'ready', total: d.total, latest: d.items[0] ?? null }))
      .catch(() => active && setState({ status: 'error', total: 0, latest: null }));
    return () => {
      active = false;
    };
  }, []);
  if (needsProfile && !state.latest) return null;
  return (
    <Card as="section">
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-800">
            <ScanSearch className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-semibold text-slate-900">Job description analysis</h2>
            {state.status === 'loading' && <p className="text-sm text-slate-500">Checking…</p>}
            {state.status === 'error' && <p className="text-sm text-slate-500">Saved analyses could not be loaded.</p>}
            {state.status === 'ready' && !state.latest && <p className="text-sm text-slate-600">Compare a job description with your master resume.</p>}
            {state.status === 'ready' && state.latest && (
              <div className="space-y-1">
                <p className="break-words text-sm text-secondary sm:truncate">
                  {state.total} saved · latest: <span className="font-medium text-ink">{state.latest.jobTitle}</span> at {state.latest.companyName} ({state.latest.matchPercentage}%)
                </p>
                {state.latest.stale && <span className="inline-block rounded-control bg-attention-tint px-2 py-1 text-xs font-medium text-attention">Latest analysis outdated</span>}
              </div>
            )}
          </div>
        </div>
        <Link to="/job-analysis" className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-brand-800 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-900">
          Analyse <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}

const DB_LABELS = {
  connected: ['Connected', 'text-emerald-700'],
  connecting: ['Connecting…', 'text-amber-700'],
  disconnected: ['Disconnected', 'text-red-700'],
  disconnecting: ['Disconnecting', 'text-amber-700'],
  not_configured: ['Not configured', 'text-slate-500'],
};

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words text-right font-medium text-slate-900">{children}</dd>
    </div>
  );
}

export default function DashboardPage() {
  const { status, health, error, checkedAt, recheck } = useBackendStatus();
  const profile = useMasterResume();
  const needsProfile = profile.status === 'ready' && !profile.resume;
  const busy = status === 'checking' || status === 'waking';
  const [dbLabel, dbClass] = DB_LABELS[health?.dependencies?.database] ?? ['—', 'text-slate-500'];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="See what needs attention and pick up your job search."
        actions={profile.status === 'ready' && (
          <div className="flex flex-wrap gap-2">
            {profile.resume && (
              <Link to="/job-analysis" className="inline-flex min-h-11 items-center rounded-control border border-control bg-surface px-3 text-sm font-semibold text-ink hover:bg-canvas lg:min-h-10">
                Analyse a job
              </Link>
            )}
            <Link to={needsProfile ? '/master-resume' : '/applications/new'} className="inline-flex min-h-11 items-center gap-2 rounded-control bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover lg:min-h-10">
              {needsProfile ? 'Set up your profile' : 'New application'} <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        )}
      />

      {needsProfile && (
        <Card as="section" className="space-y-2 border-info-tint">
          <h2 className="text-section font-semibold">Start with your master profile</h2>
          <p className="text-sm text-secondary">Upload a PDF resume or enter your details manually. A saved profile gives job analysis a record of your experience and skills.</p>
        </Card>
      )}

      {!needsProfile && <MasterResumeCard {...profile} />}
      <DashboardApplications />
      <JobAnalysisCard needsProfile={needsProfile} />

      {status === 'waking' && (
        <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
          <p>The server is waking up. The free hosting tier sleeps after inactivity, so the first request can take up to a minute.</p>
        </div>
      )}
      {status === 'offline' && (
        <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>{error?.message ?? 'The API is not responding.'} </p>
        </div>
      )}
      {status === 'misconfigured' && (
        <div className="flex gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <p>VITE_API_URL is not set for this build. Configure it in the hosting environment and redeploy.</p>
        </div>
      )}

      <details className="rounded-panel border border-divider bg-surface">
        <summary className="cursor-pointer rounded-panel px-5 py-3 text-sm font-semibold text-ink">
          <Server className="mx-2 inline size-4 text-primary" aria-hidden="true" />
          System status
        </summary>
        <div className="flex justify-end border-y border-divider px-5 py-3">
          <button
            type="button"
            onClick={recheck}
            disabled={busy || status === 'misconfigured'}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${busy ? 'animate-spin' : ''}`} aria-hidden="true" />
            Check again
          </button>
        </div>
        <dl className="divide-y divide-slate-100 px-5">
          <Row label="API endpoint">
            <span className="font-mono text-xs">{API_URL || 'not set'}</span>
          </Row>
          <Row label="API">{status === 'online' ? `Online (${health.latencyMs} ms)` : status === 'offline' ? 'Unreachable' : '…'}</Row>
          <Row label="Database">
            <span className={`inline-flex items-center gap-1.5 ${dbClass}`}>
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              {dbLabel}
            </span>
          </Row>
          <Row label="Environment">{health?.environment ?? '—'}</Row>
          <Row label="API version">{health?.version ?? '—'}</Row>
          <Row label="Last checked">{checkedAt ? checkedAt.toLocaleTimeString() : '—'}</Row>
        </dl>
      </details>
    </div>
  );
}
