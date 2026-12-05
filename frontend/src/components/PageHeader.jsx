export default function PageHeader({ title, description, actions }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 space-y-2">
        <h1 className="text-page font-bold tracking-tight text-ink max-lg:text-page-small">{title}</h1>
        {description && <p className="text-base text-secondary">{description}</p>}
      </div>
      {actions}
    </div>
  );
}
