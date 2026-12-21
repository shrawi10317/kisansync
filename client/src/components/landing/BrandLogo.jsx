import { Link } from 'react-router-dom';
import { Sprout } from 'lucide-react';

export default function BrandLogo({ tone = 'dark' }) {
  const light = tone === 'light';
  return (
    <Link to="/" className="inline-flex items-center gap-2.5" aria-label="KisanSync home">
      <span className={`grid h-9 w-9 place-items-center rounded-xl ${light ? 'bg-gold text-forest' : 'bg-forest text-gold'}`}>
        <Sprout size={20} strokeWidth={2.4} />
      </span>
      <span className={`ks-display text-xl font-semibold ${light ? 'text-white' : 'text-forest'}`}>
        Kisan<span className={light ? 'text-gold' : 'text-leaf'}>Sync</span>
      </span>
    </Link>
  );
}
