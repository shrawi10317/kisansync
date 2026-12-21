import Container from '../ui/Container';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { STEPS } from '../../data/landingContent';

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="bg-cream py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="How KisanSync works"
          title="From your field to payment in five clear steps"
          text="No more leaving home before sunrise to guess your turn. Every step is visible on your phone."
        />

        <ol className="relative mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-5 lg:gap-5">
          <div className="absolute left-0 right-0 top-6 hidden h-px bg-forest/15 lg:block" aria-hidden="true" />
          {STEPS.map(({ icon: Icon, title, text }, index) => (
            <Reveal as="li" key={title} delay={index * 80} className="relative">
              <div className="flex items-center gap-3 lg:block">
                <span className="relative grid h-12 w-12 shrink-0 place-items-center rounded-full bg-forest text-gold ring-8 ring-cream">
                  <Icon size={20} />
                </span>
                <span className="ks-display text-sm font-semibold text-leaf lg:mt-5 lg:block">
                  Step {index + 1}
                </span>
              </div>
              <h3 className="mt-3 text-lg font-semibold text-ink lg:mt-1">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{text}</p>
            </Reveal>
          ))}
        </ol>
      </Container>
    </section>
  );
}
