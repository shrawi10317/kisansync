import { Scale, Ticket } from 'lucide-react';

// Illustrative token shown over the hero photo. Values are sample data only.
export default function HeroTokenCard({ className = '' }) {
  return (
    <div
      className={`w-[15.5rem] rounded-2xl bg-white p-4 text-ink shadow-[0_30px_60px_-20px_rgba(0,0,0,0.55)] ring-1 ring-black/5 sm:w-[17rem] sm:p-5 ${className}`}
    >
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-forest">
          <Ticket size={14} /> Digital token
        </span>
        <span className="rounded-full bg-cream px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink/55">
          Sample
        </span>
      </div>

      <p className="ks-display mt-3 text-4xl font-semibold text-forest">A-042</p>

      <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-dashed border-forest/20 pt-4">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-ink/55">Queue position</dt>
          <dd className="text-lg font-semibold">6th</dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-ink/55">Est. wait</dt>
          <dd className="text-lg font-semibold">~25 min</dd>
        </div>
      </dl>

      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-forest/10" aria-hidden="true">
        <div className="h-full w-2/3 rounded-full bg-leaf" />
      </div>

      <p className="mt-3 flex items-start gap-1.5 text-xs leading-snug text-ink/65">
        <Scale size={14} className="mt-0.5 shrink-0 text-forest" />
        Updated for 2 of 3 weighing machines running
      </p>
    </div>
  );
}
