import { ArrowRight, LocateFixed, MapPin } from 'lucide-react';
import ButtonLink from '../ui/ButtonLink';
import Container from '../ui/Container';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { QUEUE_BADGE, SAMPLE_CENTRES } from '../../data/landingContent';

function QueueBadge({ level }) {
  return (
    <span className={`shrink-0 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${QUEUE_BADGE[level]}`}>
      {level} queue
    </span>
  );
}

// A static preview of the locator. The live map with real centres opens after login.
export default function CentreLocatorPreview() {
  return (
    <section id="centres" className="bg-cream py-20 lg:py-28">
      <Container className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-14">
        <div className="lg:col-span-5">
          <SectionHeading
            eyebrow="Procurement centre locator"
            title="See which centre can take you soonest"
            text="Compare distance, queue and expected waiting time for centres around your village before you set out."
          />
          <Reveal className="mt-8">
            <ButtonLink to="/login" variant="primary" size="lg">
              Find centres near me <ArrowRight size={18} />
            </ButtonLink>
            <p className="mt-3 text-sm text-ink/60">Sign in as a farmer to open the live map.</p>
          </Reveal>
        </div>

        <Reveal className="lg:col-span-7">
          <div className="overflow-hidden rounded-3xl border border-forest/10 bg-white shadow-[0_30px_70px_-40px_rgba(23,75,53,0.5)]">
            <div className="flex items-center justify-between border-b border-forest/10 px-5 py-3">
              <span className="text-sm font-semibold text-forest">Centres near you</span>
              <span className="rounded-full bg-cream px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-ink/55">
                Preview · sample data
              </span>
            </div>

            <div className="grid md:grid-cols-5">
              <div className="ks-map relative min-h-56 md:col-span-3 md:min-h-80" role="img" aria-label="Map preview showing three sample procurement centres">
                <span className="absolute left-[46%] top-[40%] grid h-9 w-9 place-items-center rounded-full bg-white text-forest shadow-md">
                  <LocateFixed size={18} />
                </span>
                {SAMPLE_CENTRES.map((centre) => (
                  <span
                    key={centre.name}
                    style={centre.pin}
                    className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center"
                  >
                    <span className="whitespace-nowrap rounded-md bg-forest px-2 py-1 text-[11px] font-semibold text-white shadow">
                      {centre.name} · {centre.wait}
                    </span>
                    <MapPin size={26} className="-mt-0.5 fill-gold text-forest" />
                  </span>
                ))}
              </div>

              <ul className="divide-y divide-forest/10 md:col-span-2 md:border-l md:border-forest/10">
                {SAMPLE_CENTRES.map((centre) => (
                  <li key={centre.name} className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-ink">{centre.name}</p>
                        <p className="text-sm text-ink/60">{centre.area}</p>
                      </div>
                      <QueueBadge level={centre.queue} />
                    </div>
                    <p className="mt-2 text-sm text-ink/70">
                      {centre.distance} away · wait {centre.wait}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </Container>
    </section>
  );
}
