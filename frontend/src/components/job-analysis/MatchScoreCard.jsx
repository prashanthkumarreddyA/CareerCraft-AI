import Card from '../Card';
import { CLASS_META, scoreTone } from './classification';

function Stat({ label, value, dot }) {
  return (
    <div className="min-w-0 rounded-control bg-canvas p-2">
      <dt className="flex items-center gap-1.5 text-xs text-slate-500">
        {dot && <span className={`h-2 w-2 rounded-full ${dot}`} aria-hidden="true" />}
        {label}
      </dt>
      <dd className="mt-0.5 text-base font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  );
}

export default function MatchScoreCard({ score, requirements }) {
  const gaps = ['must_have', 'preferred', 'optional'].flatMap((importance) =>
    requirements.filter((item) => item.importance === importance &&
      ['MISSING', 'RELATED_EXPERIENCE'].includes(item.classification)),
  );
  return (
    <Card as="section" aria-labelledby="score-heading">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id="score-heading" className="text-section font-semibold">Resume match</h2>
        <span className={`text-page font-bold tabular-nums ${scoreTone(score.matchPercentage).text}`}>{score.matchPercentage}%</span>
      </div>
      <div className="mt-3 space-y-3">
          <dl className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            <Stat label="Requirements" value={score.totalRequirements} />
            <Stat label="Matched" value={score.matchedRequirements} dot={CLASS_META.DIRECT_MATCH.dot} />
            <Stat label="Partially supported" value={score.partiallySupportedRequirements} dot={CLASS_META.RELATED_EXPERIENCE.dot} />
            <Stat label="Missing" value={score.missingRequirements} dot={CLASS_META.MISSING.dot} />
          </dl>
          {score.mustHaveCoverage !== null && (
            <p className="text-sm text-slate-700">
              <span className="font-medium">{score.mustHaveCoverage}%</span> of must-have skills are matched or supported by experience.
              {score.mustHaveMissing.length > 0 && <span className="text-slate-500"> Missing must-haves: {score.mustHaveMissing.join(', ')}.</span>}
            </p>
          )}
        {gaps.length > 0 && (
          <div className="rounded-control bg-attention-tint p-3 text-sm text-attention">
            <p className="font-semibold">Skill gaps to review</p>
            <ul className="mt-1 flex flex-wrap gap-x-3 gap-y-1">
              {gaps.slice(0, 4).map((item) => (
                <li key={item.id} className="wrap-anywhere">
                  {item.keyword} · {CLASS_META[item.classification].label}{item.importance === 'must_have' && ' · Must-have'}
                </li>
              ))}
            </ul>
            <a className="mt-2 inline-block font-semibold underline" href="#requirements-heading">See skill evidence</a>
          </div>
        )}
        <p className="text-xs text-secondary">{score.disclaimer}</p>
      </div>

      <details className="group mt-4 rounded-lg border border-slate-200">
        <summary className="cursor-pointer select-none px-4 py-2.5 text-sm font-medium text-brand-800 hover:bg-slate-50">How this score is calculated</summary>
        <div className="space-y-3 border-t border-slate-200 px-4 py-3 text-sm">
          <p className="text-slate-600">{score.formula}</p>
          <div className="overflow-x-auto" role="region" aria-label="Score breakdown" tabIndex={0}>
            <table className="w-full text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="py-1.5 pr-4 font-medium">Group</th>
                  <th className="py-1.5 pr-4 font-medium">Items</th>
                  <th className="py-1.5 pr-4 font-medium">Coverage</th>
                  <th className="py-1.5 pr-4 font-medium">Weight</th>
                  <th className="py-1.5 font-medium">Share of score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {score.breakdown.map((b) => (
                  <tr key={b.group} className={b.included ? '' : 'text-slate-400'}>
                    <td className="py-1.5 pr-4">{b.label}</td>
                    <td className="py-1.5 pr-4">{b.items}</td>
                    <td className="py-1.5 pr-4">{b.included ? `${b.coverage}%` : 'not in this job'}</td>
                    <td className="py-1.5 pr-4">{b.weight}</td>
                    <td className="py-1.5">{b.included ? `${b.effectiveWeight}%` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </details>
    </Card>
  );
}
