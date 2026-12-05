import { useEffect, useState } from 'react';
import { ExternalLink, Loader2 } from 'lucide-react';
import Button from './Button';
import { ErrorState } from './PageState';
import { fetchMasterResumePdf } from '../services/masterResume.service';

/**
 * Shows a stored PDF (the master resume by default, or any authenticated fetcher). The bytes come from the authenticated backend stream
 * (never a public URL) and are displayed through a temporary blob: URL.
 * `version` changes when the file is replaced, which reloads the preview.
 */
export default function PdfPreview({ version, fetchPdf = fetchMasterResumePdf, title = 'Master resume preview', exportLayout = false }) {
  const [state, setState] = useState({ status: 'loading', url: null, error: null });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl;
    setState({ status: 'loading', url: null, error: null });
    fetchPdf({ signal: controller.signal })
      .then((blob) => {
        objectUrl = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        setState({ status: 'ready', url: objectUrl, error: null });
      })
      .catch((err) => {
        if (!controller.signal.aborted) setState({ status: 'error', url: null, error: err });
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, reloadKey]);

  if (state.status === 'loading') {
    return (
      <div className={`flex ${exportLayout ? 'h-56' : 'h-[70vh]'} items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-500`} role="status">
        <Loader2 className="mr-2 size-4 motion-safe:animate-spin" aria-hidden="true" /> Loading preview…
      </div>
    );
  }
  if (state.status === 'error') {
    return (
      <ErrorState action={<Button variant="secondary" onClick={() => setReloadKey((k) => k + 1)}>Try again</Button>}>
        {state.error?.message ?? 'The preview could not be loaded.'}
      </ErrorState>
    );
  }
  return (
    <div className={exportLayout ? 'min-w-0 space-y-2' : undefined}>
      {exportLayout && (
        <a href={state.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-control border border-control bg-surface px-3 text-sm font-semibold text-ink hover:bg-canvas lg:min-h-10">
          <ExternalLink className="size-4" aria-hidden="true" /> Open PDF in a new tab
        </a>
      )}
      <iframe
        title={title}
        src={state.url}
        className={exportLayout
          ? 'h-[clamp(22rem,65vh,48rem)] w-full rounded-panel border border-divider bg-surface'
          : 'h-[70vh] w-full rounded-xl border border-slate-200 bg-white'}
      />
      {!exportLayout && <a href={state.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-brand-700 hover:underline">
        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /> Open preview in a new tab
      </a>}
    </div>
  );
}
