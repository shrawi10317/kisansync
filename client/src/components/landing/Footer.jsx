import { Link } from 'react-router-dom';
import { Clock, Mail, Phone } from 'lucide-react';
import BrandLogo from './BrandLogo';
import Container from '../ui/Container';
import { FOOTER } from '../../data/landingContent';

function FooterLink({ link }) {
  const className = 'text-sm text-white/70 transition-colors hover:text-gold';
  return link.to ? (
    <Link to={link.to} className={className}>{link.label}</Link>
  ) : (
    <a href={link.href} className={className}>{link.label}</a>
  );
}

export default function Footer() {
  const { tagline, contact, columns } = FOOTER;

  return (
    <footer className="bg-[#0d2e20] text-white">
      <Container className="grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:py-16">
        <div className="sm:col-span-2 lg:col-span-5">
          <BrandLogo tone="light" />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/70">{tagline}</p>
        </div>

        {columns.map((column) => (
          <nav key={column.title} aria-label={column.title} className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">{column.title}</h3>
            <ul className="mt-4 space-y-3">
              {column.links.map((link) => (
                <li key={link.label}><FooterLink link={link} /></li>
              ))}
            </ul>
          </nav>
        ))}

        <div className="lg:col-span-3">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-gold">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li className="flex items-center gap-2.5">
              <Mail size={16} className="shrink-0 text-leaf" />
              <a href={`mailto:${contact.email}`} className="break-all hover:text-gold">{contact.email}</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Phone size={16} className="shrink-0 text-leaf" />
              <a href={`tel:${contact.phone}`} className="hover:text-gold">{contact.phone}</a>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock size={16} className="shrink-0 text-leaf" /> {contact.hours}
            </li>
          </ul>
        </div>
      </Container>

      <div className="border-t border-white/10">
        <Container className="flex flex-col gap-2 py-5 text-xs text-white/55 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} KisanSync. All rights reserved.</p>
          <p>Smart Procurement. Less Waiting. Better Coordination.</p>
        </Container>
      </div>
    </footer>
  );
}
