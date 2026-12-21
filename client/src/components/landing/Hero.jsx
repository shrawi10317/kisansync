import { ArrowRight, Check } from 'lucide-react';
import ButtonLink from '../ui/ButtonLink';
import Container from '../ui/Container';
import HeroTokenCard from './HeroTokenCard';
import { HERO } from '../../data/landingContent';
import heroFarmer from '../../assets/landing/hero-farmer.jpg';

export default function Hero() {
  const [first, second, third] = HERO.titleLines;

  return (
    <section className="ks-hero-bg relative isolate overflow-hidden text-white">
      <Container className="grid items-center gap-12 pb-16 pt-28 sm:pt-32 lg:grid-cols-12 lg:gap-10 lg:pb-20 lg:pt-36">
        <div className="lg:col-span-7">
          <p className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-gold">
            <span className="ks-pulse h-1.5 w-1.5 rounded-full bg-gold text-gold" />
            {HERO.eyebrow}
          </p>

          <h1 className="ks-display ks-hero-title mt-6 font-semibold">
            <span className="block">{first}</span>
            <span className="block italic text-gold">{second}</span>
            <span className="block">{third}</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-white/80 sm:text-lg">{HERO.description}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <ButtonLink to="/register" variant="gold" size="lg">
              Farmer Registration <ArrowRight size={18} />
            </ButtonLink>
            <ButtonLink to="/login" variant="ghostLight" size="lg">
              Farmer Login
            </ButtonLink>
            <ButtonLink to="/officer/login" variant="ghostLight" size="lg">
              Officer Login
            </ButtonLink>
          </div>

          <ul className="mt-10 grid max-w-2xl gap-3 border-t border-white/10 pt-6 text-sm text-white/80 sm:grid-cols-3 sm:gap-6">
            {HERO.points.map((point) => (
              <li key={point} className="flex items-start gap-2.5">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-leaf/25 text-gold">
                  <Check size={13} strokeWidth={3} />
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-5">
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute -inset-3 -z-10 rounded-[2.25rem] border border-gold/30 sm:-inset-4" aria-hidden="true" />
            <img
              src={heroFarmer}
              alt="A farmer checking his procurement token on a phone beside sacks of grain at a procurement yard"
              width={960}
              height={1200}
              fetchPriority="high"
              className="aspect-[4/5] w-full rounded-[1.75rem] object-cover object-[35%_center] shadow-2xl sm:aspect-[5/6] lg:aspect-[4/5]"
            />

            <div className="absolute left-3 top-3 inline-flex items-center gap-2 rounded-full bg-forest/90 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur sm:left-4 sm:top-4">
              <span className="ks-pulse h-2 w-2 rounded-full bg-leaf text-leaf" />
              Centre open · Moderate queue
            </div>

            <HeroTokenCard className="absolute -bottom-20 right-3 sm:-bottom-6 sm:right-4 lg:-bottom-20 lg:-left-6 xl:-bottom-8 lg:right-auto" />
          </div>
        </div>
      </Container>

      <div className="h-24 sm:h-10 lg:h-20 xl:h-10" aria-hidden="true" />
    </section>
  );
}
