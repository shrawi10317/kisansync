import Container from '../ui/Container';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { BENEFITS } from '../../data/landingContent';
import wheatFields from '../../assets/landing/wheat-fields.jpg';

export default function FarmerBenefits() {
  return (
    <section id="benefits" className="relative isolate overflow-hidden py-20 lg:py-28">
      <img
        src={wheatFields}
        alt=""
        loading="lazy"
        width={1600}
        height={900}
        className="absolute inset-0 -z-20 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0d2e20]/95 via-[#0d2e20]/85 to-[#0d2e20]/55" aria-hidden="true" />

      <Container>
        <SectionHeading
          tone="light"
          eyebrow="Benefits for farmers"
          title="Your time belongs in the field, not in a queue"
          text="KisanSync is designed around the farmer's day: simple language, large buttons and information you can trust."
        />

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:max-w-4xl">
          {BENEFITS.map(({ title, text }, index) => (
            <Reveal
              key={title}
              delay={(index % 2) * 80}
              className="rounded-2xl border border-white/15 bg-white/10 p-6 text-white backdrop-blur-md"
            >
              <span className="ks-display text-sm font-semibold text-gold">0{index + 1}</span>
              <h3 className="mt-2 text-lg font-semibold">{title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/80">{text}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
