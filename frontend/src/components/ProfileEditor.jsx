import { useId, useState } from 'react';
import { Plus } from 'lucide-react';
import Button from './Button';
import FormField from './FormField';
import { ErrorState } from './PageState';

const DEFAULT_HEADINGS = {
  summary: 'PROFESSIONAL SUMMARY',
  technicalSkills: 'TECHNICAL SKILLS',
  experience: 'PROFESSIONAL EXPERIENCE',
  projects: 'PROJECTS',
  education: 'EDUCATION',
  certifications: 'CERTIFICATIONS',
  achievements: 'ACHIEVEMENTS',
};

const ALL_KEYS = ['summary', 'technicalSkills', 'experience', 'projects', 'education', 'certifications', 'achievements'];

export const EMPTY_PROFILE = {
  personalInfo: { fullName: '', location: '', phone: '', email: '', linkedin: '', github: '', other: [] },
  headline: '',
  summary: '',
  technicalSkills: [],
  experience: [],
  projects: [],
  education: [],
  certifications: [],
  achievements: [],
  sectionOrder: [{ key: 'summary', heading: 'PROFESSIONAL SUMMARY' }],
};

const CONTACT_FIELDS = { email: 'Email', phone: 'Phone', location: 'Location', linkedin: 'LinkedIn', github: 'GitHub' };
const REPEATED_SECTIONS = [
  {
    key: 'technicalSkills', title: 'Technical skills', itemLabel: 'Skill group', addLabel: 'Add skill group',
    fields: [['category', 'Category', 'e.g. Backend'], ['itemsText', 'Skills (comma-separated)', 'Node.js, Express, MongoDB']],
  },
  {
    key: 'experience', title: 'Work experience', itemLabel: 'Role', addLabel: 'Add experience',
    fields: [['company', 'Company', 'Company *'], ['title', 'Job title', 'Job Title'], ['location', 'Location', 'Location'],
      ['startDate', 'Start date', 'Start (e.g. Jan 2023)'], ['endDate', 'End date', 'End (e.g. Present)'], ['bulletsText', 'Bullets (one per line)', undefined, 3]],
  },
  {
    key: 'education', title: 'Education', itemLabel: 'Education entry', addLabel: 'Add education',
    fields: [['institution', 'Institution', 'Institution *'], ['degree', 'Degree', 'Degree'], ['location', 'Location', 'Location'],
      ['score', 'GPA or score', 'GPA / Score'], ['startDate', 'Start date', 'Start Date'], ['endDate', 'End date', 'End Date']],
  },
  {
    key: 'projects', title: 'Projects', itemLabel: 'Project', addLabel: 'Add project',
    fields: [['name', 'Project name', 'Project Name *'], ['techText', 'Technologies (comma-separated)', 'Technologies (comma-separated)'],
      ['bulletsText', 'Bullets (one per line)', 'Bullets (one per line)', 2]],
  },
  {
    key: 'certifications', title: 'Certifications', itemLabel: 'Certification', addLabel: 'Add certification',
    fields: [['name', 'Certification name', 'Certification Name *'], ['issuer', 'Issuer', 'Issuer (e.g. AWS, Coursera)'],
      ['date', 'Date', 'Date (e.g. Jun 2024)'], ['credentialId', 'Credential ID', 'Credential ID (optional)']],
  },
];
const fieldGrid = 'grid grid-cols-1 gap-4 sm:grid-cols-2';

function EditorSection({ title, children }) {
  return (
    <fieldset className="min-w-0 space-y-4 rounded-panel border border-divider bg-surface px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
      <legend className="px-1 text-section font-semibold text-ink">{title}</legend>
      {children}
    </fieldset>
  );
}



function splitLines(text) {
  return text.split('\n').map((l) => l.trim()).filter(Boolean);
}

function splitComma(text) {
  return text.split(',').map((s) => s.trim()).filter(Boolean);
}

export default function ProfileEditor({ initialData, onSave, onCancel }) {
  const base = initialData ?? EMPTY_PROFILE;
  const editorId = useId();
  const fieldId = (key) => editorId + "-" + key;
  const [form, setForm] = useState(() => ({
    personalInfo: { ...EMPTY_PROFILE.personalInfo, ...(base.personalInfo ?? {}) },
    headline: base.headline ?? '',
    summary: base.summary ?? '',
    technicalSkills: (base.technicalSkills ?? []).map((g) => ({ category: g.category, itemsText: (g.items ?? []).join(', ') })),
    experience: (base.experience ?? []).map((e) => ({ ...e, bulletsText: (e.bullets ?? []).join('\n') })),
    projects: (base.projects ?? []).map((p) => ({ ...p, techText: (p.technologies ?? []).join(', '), bulletsText: (p.bullets ?? []).join('\n') })),
    education: (base.education ?? []).map((ed) => ({ ...ed })),
    certifications: (base.certifications ?? []).map((c) => ({ issuer: '', date: '', credentialId: '', ...c })),
    achievementsText: (base.achievements ?? []).join('\n'),
  }));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const setInfo = (key, val) => setForm((f) => ({ ...f, personalInfo: { ...f.personalInfo, [key]: val } }));

  const updateItem = (section, idx, patch) =>
    setForm((f) => ({ ...f, [section]: f[section].map((item, i) => (i === idx ? { ...item, ...patch } : item)) }));

  const removeItem = (section, idx) =>
    setForm((f) => ({ ...f, [section]: f[section].filter((_, i) => i !== idx) }));

  const addItem = (section, template) =>
    setForm((f) => ({ ...f, [section]: [...f[section], template] }));

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    if (!form.personalInfo.fullName.trim()) {
      setError('Full name is required.');
      return;
    }

    const technicalSkills = form.technicalSkills
      .map((g) => ({ category: g.category.trim(), items: splitComma(g.itemsText) }))
      .filter((g) => g.category && g.items.length > 0);

    const experience = form.experience
      .filter((ex) => ex.company.trim())
      .map(({ bulletsText, ...rest }) => ({
        company: rest.company.trim(),
        location: (rest.location ?? '').trim(),
        title: (rest.title ?? '').trim(),
        startDate: (rest.startDate ?? '').trim(),
        endDate: (rest.endDate ?? '').trim(),
        bullets: splitLines(bulletsText),
      }));

    const projects = form.projects
      .filter((p) => p.name.trim())
      .map(({ techText, bulletsText, ...rest }) => ({
        name: rest.name.trim(),
        technologies: splitComma(techText),
        bullets: splitLines(bulletsText),
      }));

    const education = form.education
      .filter((ed) => ed.institution.trim())
      .map((ed) => ({
        institution: ed.institution.trim(),
        location: (ed.location ?? '').trim(),
        degree: (ed.degree ?? '').trim(),
        score: (ed.score ?? '').trim(),
        startDate: (ed.startDate ?? '').trim(),
        endDate: (ed.endDate ?? '').trim(),
      }));

    const certifications = form.certifications
      .filter((c) => c.name.trim())
      .map((c) => ({
        name: c.name.trim(),
        issuer: (c.issuer ?? '').trim(),
        date: (c.date ?? '').trim(),
        credentialId: (c.credentialId ?? '').trim(),
      }));

    const achievements = splitLines(form.achievementsText);

    const payload = {
      personalInfo: {
        fullName: form.personalInfo.fullName.trim(),
        location: form.personalInfo.location.trim(),
        phone: form.personalInfo.phone.trim(),
        email: form.personalInfo.email.trim(),
        linkedin: form.personalInfo.linkedin.trim(),
        github: form.personalInfo.github.trim(),
        other: form.personalInfo.other ?? [],
      },
      headline: form.headline.trim(),
      summary: form.summary.trim(),
      technicalSkills,
      experience,
      projects,
      education,
      ...(certifications.length ? { certifications } : {}),
      achievements,
      sectionOrder: [],
    };

    // Preserve previous order/headings for sections that still have content, then append new ones
    const existingOrder = (base.sectionOrder ?? []).filter((s) => {
      if (s.key === 'summary') return Boolean(payload.summary);
      return Array.isArray(payload[s.key]) && payload[s.key].length > 0;
    });
    const seen = new Set(existingOrder.map((s) => s.key));
    for (const key of ALL_KEYS) {
      if (seen.has(key)) continue;
      const has = key === 'summary' ? Boolean(payload.summary) : Array.isArray(payload[key]) && payload[key].length > 0;
      if (has) existingOrder.push({ key, heading: DEFAULT_HEADINGS[key] });
    }
    payload.sectionOrder = existingOrder.length ? existingOrder : [{ key: 'summary', heading: DEFAULT_HEADINGS.summary }];

    setSaving(true);
    try {
      await onSave(payload);
    } catch (err) {
      setError(err.message || 'Could not save profile.');
    } finally {
      setSaving(false);
    }
  }

  const field = (key, label, value, onChange, props = {}) => (
    <FormField key={key} id={fieldId(key)} label={label} value={value} onChange={onChange} {...props} />
  );
  const actions = (
    <>
      <Button variant="secondary" onClick={onCancel} disabled={saving}>Cancel</Button>
      <Button type="submit" pending={saving}>Save profile</Button>
    </>
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="flex flex-wrap justify-end gap-2">{actions}</div>
      {error && <ErrorState>{error}</ErrorState>}
      <EditorSection title="Personal information">
        <div className={fieldGrid}>
          {field('fullName', 'Full name', form.personalInfo.fullName, (e) => setInfo('fullName', e.target.value), { required: true, autoComplete: 'name', error: error === 'Full name is required.' ? error : undefined })}
          {field('headline', 'Headline', form.headline, (e) => setForm((f) => ({ ...f, headline: e.target.value })), { placeholder: 'e.g. Full Stack Developer | React | Node.js' })}
          {Object.entries(CONTACT_FIELDS).map(([key, label]) =>
            field(key, label, form.personalInfo[key], (e) => setInfo(key, e.target.value)))}
        </div>
      </EditorSection>

      <EditorSection title="Professional summary">
        {field('summary', 'Summary', form.summary, (e) => setForm((f) => ({ ...f, summary: e.target.value })), { as: 'textarea', rows: 3 })}
      </EditorSection>

      {REPEATED_SECTIONS.map(({ key, title, itemLabel, addLabel, fields }) => (
        <EditorSection key={key} title={title}>
          {form[key].map((item, index) => (
            <div key={index} className="min-w-0 rounded-panel border border-divider bg-canvas p-3 sm:p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold text-ink">{itemLabel} {index + 1}</p>
                <Button variant="ghost" className="text-danger" aria-label={`Remove ${itemLabel.toLowerCase()} ${index + 1}`} onClick={() => removeItem(key, index)}>
                  Remove
                </Button>
              </div>
              <div className={fieldGrid}>
                {fields.map(([name, label, placeholder, rows]) =>
                  field(`${key}-${index}-${name}`, label, item[name], (e) => updateItem(key, index, { [name]: e.target.value }), {
                    placeholder,
                    ...(rows && { as: 'textarea', rows, wrapperClassName: 'sm:col-span-2' }),
                  }))}
              </div>
            </div>
          ))}
          <Button variant="secondary" onClick={() => addItem(key, Object.fromEntries(fields.map(([name]) => [name, ''])))}>
            <Plus className="size-4" aria-hidden="true" /> {addLabel}
          </Button>
        </EditorSection>
      ))}

      <EditorSection title="Achievements">
        {field('achievements', 'Achievements (one per line)', form.achievementsText, (e) => setForm((f) => ({ ...f, achievementsText: e.target.value })), { as: 'textarea', rows: 3 })}
      </EditorSection>

      <div className="flex flex-wrap justify-end gap-2 border-t border-divider pt-4">{actions}</div>
    </form>
  );
}
