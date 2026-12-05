import { useEffect, useId, useRef } from 'react';
import Button from './Button';

/** Accessible confirmation dialog built on the native <dialog> element. */
export default function ConfirmDialog({ open, title, message, confirmLabel = 'Confirm', danger = false, busy = false, onConfirm, onCancel }) {
  const ref = useRef(null);
  const titleId = useId();
  const messageId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onCancel();
      }}
      className="workspace-dialog m-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto p-0"
      aria-labelledby={titleId}
      aria-describedby={messageId}
    >
      <div className="p-6">
        <h2 id={titleId} className="text-section font-semibold">
          {title}
        </h2>
        <p id={messageId} className="mt-2 text-sm text-secondary">{message}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Button autoFocus variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={onConfirm} pending={busy} variant={danger ? 'destructive' : 'primary'}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
