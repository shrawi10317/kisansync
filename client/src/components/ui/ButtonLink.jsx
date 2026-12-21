import { Link } from 'react-router-dom';

const BASE =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';

const SIZES = {
  sm: 'px-4 py-2 text-sm',
  md: 'px-5 py-2.5 text-sm',
  lg: 'px-6 py-3.5 text-base',
};

const VARIANTS = {
  primary: 'bg-forest text-white hover:bg-[#0f3626] shadow-sm',
  gold: 'bg-gold text-ink hover:bg-[#f0c661] shadow-[0_10px_30px_-10px_rgba(231,184,75,0.7)]',
  outline: 'border border-forest/25 text-forest hover:border-forest hover:bg-forest/5',
  ghostLight: 'border border-white/30 text-white hover:bg-white/10',
};

// One consistent button style for every link-style action on the landing page.
export default function ButtonLink({ to, variant = 'primary', size = 'md', className = '', children, ...rest }) {
  return (
    <Link to={to} className={`${BASE} ${SIZES[size]} ${VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </Link>
  );
}
