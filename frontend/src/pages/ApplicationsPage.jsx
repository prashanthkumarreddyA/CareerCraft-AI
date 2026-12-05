import { EmptyState, ErrorState, LoadingState } from '../components/PageState';
import Button from '../components/Button';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { useCallback, useEffect, useEffectEvent, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { CalendarClock, Download, KanbanSquare, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import { downloadCsv, listApplications } from '../services/jobApplication.service';
import { formatDate, SOURCES, STATUS_META, STATUS_ORDER, StatusChip } from '../components/applications/meta';

const SORTS = { updatedAt: 'Last updated', applicationDate: 'Application date', createdAt: 'Date added', companyName: 'Company', jobTitle: 'Job title' };
const input = 'block min-h-11 min-w-0 w-full rounded-control border border-control bg-surface px-3 py-2 text-base text-ink lg:min-h-10 lg:text-sm';

/** Filters live in the URL so a filtered list can be bookmarked and survives a reload. */
function useFilters() {
  const [params, setParams] = useSearchParams();
  const filters = {
    q: params.get('q') ?? '',
    status: (params.get('status') ?? '').split(',').filter((s) => STATUS_ORDER.includes(s)),
    location: params.get('location') ?? '',
    source: params.get('source') ?? '',
    from: params.get('from') ?? '',
    to: params.get('to') ?? '',
    sort: SORTS[params.get('sort')] ? params.get('sort') : 'updatedAt',
    order: params.get('order') === 'asc' ? 'asc' : 'desc',
    page: Math.max(1, Number(params.get('page')) || 1),
  };
  const update = (patch) => {
    const next = { ...filters, page: 1, ...patch };
    const out = {};
    for (const [k, v] of Object.entries(next)) {
      const value = Array.isArray(v) ? v.join(',') : String(v ?? '');
      if (value && !(k === 'sort' && value === 'updatedAt') && !(k === 'order' && value === 'desc') && !(k === 'page' && value === '1')) out[k] = value;
    }
    setParams(out, { replace: true });
  };
  return [filters, update];
}

export default function ApplicationsPage() {
  const [filters, update] = useFilters();
  const [search, setSearch] = useState(filters.q);
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const [exporting, setExporting] = useState(false);
  const key = JSON.stringify(filters);

  const load = useCallback(() => {
    setState((s) => ({ ...s, status: 'loading' }));
    listApplications({ ...JSON.parse(key), limit: 20 })
      .then((data) => setState({ status: 'ready', data, error: null }))
      .catch((error) => setState({ status: 'error', data: null, error }));
  }, [key]);
  useEffect(load, [load]);

  // Apply the pending search to the current filters, which can change while typing.
  const applySearch = useEffectEvent((value) => {
    if (value !== filters.q) update({ q: value });
  });
  useEffect(() => {
    const t = setTimeout(() => applySearch(search.trim()), 350);
    return () => clearTimeout(t);
  }, [search]);

  async function exportCsv() {
    setExporting(true);
    try {
      await downloadCsv(filters);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExporting(false);
    }
  }

  const toggleStatus = (s) => update({ status: filters.status.includes(s) ? filters.status.filter((x) => x !== s) : [...filters.status, s] });
  const data = state.data;
  const filtered = filters.q || filters.status.length || filters.location || filters.source || filters.from || filters.to;

  return (
    <div className="space-y-6">
      <PageHeader title="Job applications" description="Track applications, interviews and follow-ups." actions={<div className="flex flex-wrap gap-2">
          <Link to="/applications/board" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-control bg-surface px-3 text-sm font-semibold text-ink hover:bg-canvas lg:min-h-10">
            <KanbanSquare className="h-4 w-4" aria-hidden="true" /> Board
          </Link>
          <Button variant="secondary" onClick={exportCsv} pending={exporting} disabled={!data?.total}>
            {!exporting && <Download className="size-4" aria-hidden="true" />} Export CSV
          </Button>
          <Link to="/applications/new" className="inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-transparent bg-primary px-3 text-sm font-semibold text-white hover:bg-primary-hover lg:min-h-10">
            <Plus className="h-4 w-4" aria-hidden="true" /> New application
          </Link>
        </div>} />

      <Card as="section" className="space-y-4" aria-label="Search and filters">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]">
          <label className="relative col-span-2 block min-w-0 sm:col-span-1">
            <span className="sr-only">Search company or job title</span>
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-secondary" aria-hidden="true" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search company or job title" className={`${input} pl-9`} maxLength={100} />
          </label>
          <label className="block min-w-0">
            <span className="sr-only">Location</span>
            <input value={filters.location} onChange={(e) => update({ location: e.target.value })} placeholder="Location" className={input} maxLength={150} />
          </label>
          <label className="block min-w-0">
            <span className="sr-only">Source</span>
            <select value={filters.source} onChange={(e) => update({ source: e.target.value })} className={input}>
              <option value="">All sources</option>
              {Object.entries(SOURCES).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Status">
          {STATUS_ORDER.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={filters.status.includes(s)}
              onClick={() => toggleStatus(s)}
              className={`min-h-11 rounded-full border px-3 text-sm font-medium lg:min-h-10 ${filters.status.includes(s) ? STATUS_META[s].chip : 'border-control text-secondary hover:bg-canvas'}`}
            >
              {STATUS_META[s].label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 items-end gap-3 text-sm md:grid-cols-4">
          <label className="block min-w-0">
            <span className="text-xs font-medium text-slate-600">Applied from</span>
            <input type="date" value={filters.from} onChange={(e) => update({ from: e.target.value })} className={input} />
          </label>
          <label className="block min-w-0">
            <span className="text-xs font-medium text-slate-600">Applied to</span>
            <input type="date" value={filters.to} onChange={(e) => update({ to: e.target.value })} className={input} />
          </label>
          <label className="block min-w-0">
            <span className="text-xs font-medium text-slate-600">Sort by</span>
            <select value={filters.sort} onChange={(e) => update({ sort: e.target.value })} className={input}>
              {Object.entries(SORTS).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="block min-w-0">
            <span className="text-xs font-medium text-slate-600">Order</span>
            <select value={filters.order} onChange={(e) => update({ order: e.target.value })} className={input}>
              <option value="desc">Descending</option>
              <option value="asc">Ascending</option>
            </select>
          </label>
          {filtered && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                update({ q: '', status: [], location: '', source: '', from: '', to: '' });
              }}
              className="rounded-lg px-3 py-2 text-sm font-medium text-brand-800 hover:bg-brand-50"
            >
              Clear filters
            </button>
          )}
        </div>
      </Card>

      {state.status === 'error' && (
        <ErrorState action={<Button variant="secondary" onClick={load}>Try again</Button>}>
          {state.error.message}
        </ErrorState>
      )}
      {state.status === 'loading' && !data && <LoadingState label="Loading applications" />}

      {data && (
        <section aria-label="Applications" className={state.status === 'loading' ? 'opacity-60' : ''}>
          <p className="mb-2 text-sm text-slate-600" aria-live="polite">
            {data.total} application{data.total === 1 ? '' : 's'}
            {filtered ? ' match the filters' : ''}
          </p>
          {data.items.length === 0 ? (
            <EmptyState title={filtered ? 'No matching applications' : 'No applications yet'}>
              {filtered ? 'Adjust the filters to see more applications.' : 'Add an application or track a job from a saved analysis.'}
            </EmptyState>
          ) : (
            <ul className="divide-y divide-divider rounded-panel border border-divider bg-surface">
              {data.items.map((a) => (
                <li key={a.id}>
                  <Link to={`/applications/${a.id}`} className="grid justify-items-start gap-2 px-4 py-3 hover:bg-canvas focus-visible:outline-offset-[-2px] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="[overflow-wrap:anywhere] font-semibold text-ink">
                        {a.jobTitle}</p>
                      <p className="[overflow-wrap:anywhere] text-sm text-secondary">{a.companyName}
                      </p>
                      <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 [overflow-wrap:anywhere] text-xs text-secondary">
                        {a.location && <span>{a.location}</span>}
                        {a.source && <span>{SOURCES[a.source]}</span>}
                        <span>Applied {formatDate(a.applicationDate)}</span>
                        {a.nextInterview && (
                          <span className="inline-flex items-center gap-1 text-violet-700">
                            <CalendarClock className="h-3 w-3" aria-hidden="true" /> Interview {new Date(a.nextInterview.scheduledAt).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
                          </span>
                        )}
                        {a.overdueFollowUps > 0 && <span className="font-medium text-red-700">{a.overdueFollowUps} overdue follow-up{a.overdueFollowUps > 1 ? 's' : ''}</span>}
                      </p>
                    </div>
                    <StatusChip status={a.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {data.totalPages > 1 && (
            <nav className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm" aria-label="Pagination">
              <Button variant="secondary" disabled={data.page <= 1} onClick={() => update({ page: data.page - 1 })}>Previous</Button>
              <span className="text-slate-600">
                Page {data.page} of {data.totalPages}
              </span>
              <Button variant="secondary" disabled={data.page >= data.totalPages} onClick={() => update({ page: data.page + 1 })}>Next</Button>
            </nav>
          )}
        </section>
      )}
    </div>
  );
}
