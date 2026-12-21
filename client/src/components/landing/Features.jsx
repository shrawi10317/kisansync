import CapacityCard from './CapacityCard';
import Container from '../ui/Container';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { FEATURES } from '../../data/landingContent';

export default function Features() {
  return (
    <section id="features" className="bg-white py-20 lg:py-28">
      <Container>
        <SectionHeading
          eyebrow="Main features"
          title="Everything a procurement day needs, in one place"
          text="Built for farmers on the move and for the officers who keep the centre running."
        />

        <Reveal className="mt-12">
          <CapacityCard />
        </Reveal>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, index) => (
            <Reveal
              as="article"
              key={title}
              delay={(index % 3) * 80}
              className="group rounded-2xl border border-forest/10 bg-cream p-6 transition-colors duration-200 hover:border-leaf/60 hover:bg-white sm:p-7"
            >
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-forest/10 text-forest transition-colors group-hover:bg-forest group-hover:text-gold">
                <Icon size={20} />
              </span>
              <h3 className="mt-5 text-lg font-semibold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink/70">{text}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
