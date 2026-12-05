import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Edit3 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useMasterResume } from '../hooks/useMasterResume';
import { fetchMasterBackupDownloadUrl, fetchMasterResumeDownloadUrl } from '../services/masterResume.service';
import FileDropzone from '../components/FileDropzone';
import UploadProgress from '../components/UploadProgress';
import PdfPreview from '../components/PdfPreview';
import ResumeDetails from '../components/ResumeDetails';
import ProfileEditor, { EMPTY_PROFILE } from '../components/ProfileEditor';
import ConfirmDialog from '../components/ConfirmDialog';
import Button from '../components/Button';
import Card from '../components/Card';
import PageHeader from '../components/PageHeader';
import { ErrorState, LoadingState } from '../components/PageState';
import { formatBytes, formatDateTime } from '../utils/format';

function ErrorDetails({ error }) {
  if (!error?.details?.length) return null;
  return (
    <ul className="mt-1 list-disc pl-5 text-xs">
      {error.details.slice(0, 5).map((d, i) => (
        <li key={i}>{typeof d === 'string' ? d : d.message ?? d.path}</li>
      ))}
    </ul>
  );
}

function TemplateStatus({ resume }) {
  if (!resume.hasPdf) {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Manual profile · outputs in classic-v1 PDF template
      </span>
    );
  }
  if (resume.templateCompatibility?.compatible) {
    return (
      <span className="inline-flex items-center gap-1.5 text-emerald-700">
        <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> Matches output template ({resume.templateId})
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-amber-700">
      <AlertTriangle className="h-4 w-4" aria-hidden="true" /> Extracted from custom layout · tailored PDFs use classic-v1
    </span>
  );
}

export default function MasterResumePage() {
  const { status, resume, error, upload, reload, uploadFile, remove, saveProfile } = useMasterResume();
  const [replacing, setReplacing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [creatingManual, setCreatingManual] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const editorHeading = useRef(null);

  useEffect(() => {
    if (editing || creatingManual) editorHeading.current?.focus();
  }, [editing, creatingManual]);

  async function handleFile(file) {
    setUploadError(null);
    const mode = resume ? 'replace' : 'create';
    try {
      await uploadFile(file, mode);
      setReplacing(false);
      setCreatingManual(false);
      toast.success(mode === 'replace' ? 'Resume replaced and profile updated.' : 'Resume extracted into your profile.');
    } catch (err) {
      setUploadError(err);
      toast.error(err.message);
      if (err.code === 'MASTER_RESUME_EXISTS') reload();
    }
  }

  async function handleSaveProfile(profileData) {
    await saveProfile(profileData);
    setEditing(false);
    setCreatingManual(false);
    toast.success('Profile saved.');
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await remove();
      setConfirmDelete(false);
      setEditing(false);
      toast.success('Master resume and profile deleted.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
    }
  }

  async function handleDownload(backupId) {
    setDownloading(true);
    try {
      const { url } = typeof backupId === 'string' ? await fetchMasterBackupDownloadUrl(backupId) : await fetchMasterResumeDownloadUrl();
      const a = document.createElement('a');
      a.href = url;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDownloading(false);
    }
  }

  const header = (
    <PageHeader title="Master resume & profile" description="Maintain the experience, skills and credentials used in your job analyses and tailored resumes." />
  );

  if (status === 'loading' && !resume) {
    return <div className="space-y-6">{header}<LoadingState label="Loading your profile" /></div>;
  }

  if (status === 'error') {
    return (
      <div className="space-y-6">
        {header}
        <ErrorState action={<Button variant="secondary" onClick={reload}>Retry</Button>}>{error?.message}</ErrorState>
      </div>
    );
  }

  const uploadArea = upload ? (
    <UploadProgress file={upload.file} phase={upload.phase} percent={upload.percent} />
  ) : (
    <div className="space-y-3">
      <FileDropzone onFile={handleFile} label={resume ? 'Upload a new PDF' : 'Upload your resume PDF'} />
      {uploadError && <ErrorState>{uploadError.message}<ErrorDetails error={uploadError} /></ErrorState>}
    </div>
  );

  if (!resume) {
    return (
      <div className="space-y-6">
        {header}
        {creatingManual ? (
          <section aria-labelledby="create-profile">
            <h2 ref={editorHeading} tabIndex={-1} id="create-profile" className="mb-4 text-section font-semibold">Create your profile</h2>
            <ProfileEditor initialData={EMPTY_PROFILE} onSave={handleSaveProfile} onCancel={() => setCreatingManual(false)} />
          </section>
        ) : (
          <div className="grid grid-cols-1 items-start gap-4 md:grid-cols-2">
            <Card as="section" className="space-y-3">
              <h2 className="text-section font-semibold">Upload a resume</h2>
              <p className="text-sm text-secondary">Import details from a text-based PDF, then review the profile before using it.</p>
              {uploadArea}
            </Card>
            <Card as="section" className="space-y-3">
              <h2 className="text-section font-semibold">Create a profile manually</h2>
              <p className="text-sm text-secondary">Enter your experience, skills and credentials directly. A PDF attachment is optional.</p>
              <Button variant="secondary" disabled={Boolean(upload)} onClick={() => setCreatingManual(true)}>
                <Edit3 className="size-4" aria-hidden="true" /> Build profile manually
              </Button>
            </Card>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-w-0 space-y-6">
      {header}

      <Card as="section" className="space-y-3" aria-labelledby="profile-heading">
        <div className="flex min-w-0 flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 ref={editorHeading} tabIndex={-1} id="profile-heading" className="text-section font-semibold">{editing ? 'Edit profile' : 'User profile'}</h2>
            <p className="text-sm text-secondary">
              {resume.hasPdf ? (resume.source === 'pdf_and_manual' ? 'Imported from PDF and edited manually' : 'Imported from PDF') : 'Created manually'}
              {resume.updatedAt && ` · Updated ${formatDateTime(resume.updatedAt)}`}
            </p>
            <p className="text-sm"><TemplateStatus resume={resume} /></p>
          </div>
          {!editing && (
            <Button onClick={() => setEditing(true)}>
              <Edit3 className="size-4" aria-hidden="true" /> Edit / Add details
            </Button>
          )}
        </div>
        {editing && <p className="text-sm text-secondary">Saving profile changes can make previous job analyses outdated.</p>}
      </Card>

      {editing ? (
        <ProfileEditor initialData={resume.structuredResumeData} onSave={handleSaveProfile} onCancel={() => setEditing(false)} />
      ) : (
        <ResumeDetails resume={resume.structuredResumeData} />
      )}

      <Card as="section" className="space-y-4" aria-labelledby="attachment-heading">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <h2 id="attachment-heading" className="text-section font-semibold">PDF attachment</h2>
            <p className="wrap-anywhere text-sm font-medium text-ink">{resume.hasPdf ? resume.originalFileName : 'No PDF attached'}</p>
            {resume.hasPdf && <p className="text-sm text-secondary">{formatBytes(resume.fileSize)} · {resume.pageCount} page{resume.pageCount === 1 ? '' : 's'} · Uploaded {formatDateTime(resume.uploadedAt)}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {resume.hasPdf && (
              <Button variant="secondary" onClick={handleDownload} pending={downloading} disabled={Boolean(upload)}>
                <Download className="size-4" aria-hidden="true" /> Download
              </Button>
            )}
            <Button variant="secondary" aria-expanded={replacing} onClick={() => {
              setUploadError(null);
              setReplacing((r) => !r);
            }} disabled={Boolean(upload)}>
              {replacing ? 'Cancel upload' : resume.hasPdf ? 'Replace PDF' : 'Upload PDF'}
            </Button>
          </div>
        </div>

        {resume.hasPdf && !resume.templateCompatibility?.compatible && (
          <div className="rounded-control bg-attention-tint p-3 text-sm text-attention">
            <p className="font-semibold">Tailored PDFs use the classic-v1 output template.</p>
            <ul className="mt-1 list-disc pl-5">{resume.templateCompatibility?.issues?.map((issue) => <li key={issue}>{issue}</li>)}</ul>
          </div>
        )}
        {(replacing || upload) && uploadArea}

        {resume.hasPdf && !editing && (
          <details className="rounded-control border border-divider p-3">
            <summary className="cursor-pointer rounded-control py-2 text-sm font-semibold text-primary">Original PDF preview</summary>
            <PdfPreview version={resume.fileHash} />
          </details>
        )}

        {resume.backups?.length > 0 && (
          <section className="border-t border-divider pt-4" aria-labelledby="backup-heading">
            <h3 id="backup-heading" className="font-semibold">Private backups</h3>
            <p className="text-sm text-secondary">Previous uploads remain available for download. Your current profile is used for analysis and tailoring.</p>
            <ul className="mt-2 divide-y divide-divider">
              {[...resume.backups].reverse().map((backup) => (
                <li key={backup.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0 wrap-anywhere">
                    <p className="font-medium">{backup.originalFileName}</p>
                    <p className="text-secondary">{formatBytes(backup.fileSize)} · {backup.pageCount} page{backup.pageCount === 1 ? '' : 's'} · Uploaded {formatDateTime(backup.uploadedAt)} · Replaced {formatDateTime(backup.replacedAt)}</p>
                  </div>
                  <Button variant="secondary" aria-label={`Download backup ${backup.originalFileName}`} onClick={() => handleDownload(backup.id)} disabled={downloading}>
                    <Download className="size-4" aria-hidden="true" /> Download
                  </Button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </Card>
      <div className="flex justify-end">
        <Button variant="ghost" className="text-danger" onClick={() => setConfirmDelete(true)} disabled={Boolean(upload)}>Delete profile</Button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete master resume & profile?"
        message="This permanently deletes your profile, any stored PDF, and all previous backup versions. You can upload a new one or rebuild manually afterwards."
        confirmLabel="Delete"
        danger
        busy={deleting}
        onConfirm={handleDelete}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}
