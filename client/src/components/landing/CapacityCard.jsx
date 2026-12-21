import { ArrowDown } from 'lucide-react';
import { CAPACITY_FEATURE } from '../../data/landingContent';

function ConditionRow({ machines, wait, highlight = false }) {
  return (
    <div
      className={`flex items-center justify-between gap-4 rounded-xl px-4 py-3 ${
        highlight ? 'bg-gold text-ink' : 'bg-white/10 text-white'
      }`}
    >
      <span className="text-sm font-medium">{machines}</span>
      <span className="ks-display whitespace-nowrap text-xl font-semibold">{wait}</span>
    </div>
  );
}

// The headline feature: waiting time follows real centre capacity.
export default function CapacityCard() {
  const { icon: Icon, tag, title, text, example } = CAPACITY_FEATURE;

  return (
    <article className="ks-hero-bg grid gap-8 rounded-3xl p-6 text-white sm:p-10 lg:grid-cols-2 lg:items-center lg:gap-14 lg:p-12">
      <div>
        <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-gold">
          <Icon size={16} /> {tag}
        </span>
        <h3 className="ks-display mt-4 text-3xl font-semibold sm:text-4xl">{title}</h3>
        <p className="mt-4 max-w-lg leading-relaxed text-white/80">{text}</p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/5 p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-white/60">
          {example.label}: estimated wait for the same token
        </p>
        <div className="mt-4 space-y-2">
          <ConditionRow {...example.before} />
          <div className="flex justify-center text-gold" aria-hidden="true">
            <ArrowDown size={18} />
          </div>
          <ConditionRow {...example.after} highlight />
        </div>
        <p className="mt-4 text-sm text-white/70">{example.note}</p>
      </div>
    </article>
  );
}
