import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import BrandLogo from './BrandLogo';
import ButtonLink from '../ui/ButtonLink';
import Container from '../ui/Container';
import useScrolled from '../../hooks/useScrolled';
import { NAV_LINKS } from '../../data/landingContent';

export default function Navbar() {
  const scrolled = useScrolled();
  const [open, setOpen] = useState(false);
  const solid = scrolled || open;

  // Close the mobile menu when the viewport grows to desktop size
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1024px)');
    const close = () => setOpen(false);
    media.addEventListener('change', close);
    return () => media.removeEventListener('change', close);
  }, []);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${
        solid ? 'bg-cream/95 shadow-[0_1px_0_rgba(23,75,53,0.1)] backdrop-blur' : 'bg-transparent'
      }`}
    >
      <Container className="flex h-16 items-center justify-between gap-6 lg:h-20">
        <BrandLogo tone={solid ? 'dark' : 'light'} />

        <nav aria-label="Main" className="hidden items-center gap-8 lg:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`text-sm font-medium transition-colors ${
                solid ? 'text-ink/75 hover:text-forest' : 'text-white/80 hover:text-white'
              }`}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <ButtonLink to="/officer/login" size="sm" variant={solid ? 'outline' : 'ghostLight'}>
            Officer Login
          </ButtonLink>
          <ButtonLink to="/login" size="sm" variant={solid ? 'outline' : 'ghostLight'}>
            Farmer Login
          </ButtonLink>
          <ButtonLink to="/register" size="sm" variant="gold">
            Register
          </ButtonLink>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="ks-mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          className={`grid h-11 w-11 place-items-center rounded-full lg:hidden ${
            solid ? 'text-forest hover:bg-forest/10' : 'text-white hover:bg-white/10'
          }`}
        >
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </Container>

      {open && (
        <div id="ks-mobile-menu" className="border-t border-forest/10 bg-cream lg:hidden">
          <Container className="flex flex-col gap-1 py-4">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-base font-medium text-ink hover:bg-forest/5"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              <ButtonLink to="/register" variant="gold">Farmer Registration</ButtonLink>
              <ButtonLink to="/login" variant="primary">Farmer Login</ButtonLink>
              <ButtonLink to="/officer/login" variant="outline">Officer Login</ButtonLink>
            </div>
          </Container>
        </div>
      )}
    </header>
  );
}
