import { useId, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import { formatBytes, MAX_UPLOAD_BYTES } from '../utils/format';

/** Client-side check mirroring the server; the server re-validates everything. */
export function validatePdfFile(file) {
  if (!file) return 'Choose a PDF file.';
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
  if (!isPdf) return 'Only PDF files are supported.';
  if (file.size === 0) return 'The file is empty.';
  if (file.size > MAX_UPLOAD_BYTES) return `The file is ${formatBytes(file.size)}; the maximum is ${formatBytes(MAX_UPLOAD_BYTES)}.`;
  return null;
}

export default function FileDropzone({ onFile, disabled = false, label = 'Upload your resume PDF' }) {
  const inputId = useId();
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState(null);

  function accept(file) {
    const problem = validatePdfFile(file);
    setError(problem);
    if (!problem) onFile(file);
  }

  return (
    <div>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          if (disabled) return;
          if (e.dataTransfer.files.length > 1) return setError('Drop one file at a time.');
          accept(e.dataTransfer.files[0]);
        }}
        className={`flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-5 text-center transition-colors ${
          dragging ? 'border-brand-600 bg-brand-50' : 'border-control bg-canvas'
        } ${disabled ? 'opacity-60' : ''}`}
      >
        <UploadCloud className="size-6 text-primary" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-slate-900">{label}</p>
        <p id={`${inputId}-hint`} className="mt-1 text-sm text-secondary">Text-based PDF. Drag it here or choose a file. Maximum {formatBytes(MAX_UPLOAD_BYTES)}.</p>
        <input
          id={inputId}
          type="file"
          accept="application/pdf,.pdf"
          className="peer sr-only"
          aria-describedby={error ? `${inputId}-hint ${inputId}-error` : `${inputId}-hint`}
          disabled={disabled}
          onChange={(e) => {
            accept(e.target.files[0]);
            e.target.value = ''; // allow choosing the same file again after an error
          }}
        />
        <label
          htmlFor={inputId}
          className={`mt-4 inline-flex min-h-11 cursor-pointer items-center justify-center rounded-control bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-hover peer-focus-visible:outline-2 peer-focus-visible:outline-solid peer-focus-visible:outline-offset-2 peer-focus-visible:outline-primary lg:min-h-10 ${
            disabled ? 'pointer-events-none' : ''
          }`}
        >
          Choose PDF
        </label>
      </div>
      {error && (
        <p id={`${inputId}-error`} className="mt-2 text-sm text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
