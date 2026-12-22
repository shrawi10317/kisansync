import ButtonLink from '../ui/ButtonLink';
import Container from '../ui/Container';
import Reveal from '../ui/Reveal';
import SectionHeading from '../ui/SectionHeading';
import { ROLES } from '../../data/landingContent';

export default function RoleAccess() {
  return (
    <section id="get-started" className="bg-white py-20 lg:py-28">
      <Container>
        <SectionHeading
          align="center"
          eyebrow="Get started"
          title="Choose how you use KisanSync"
          text="Each role has its own sign-in and sees only what it needs."
        />

        <div className="mt-12 grid gap-5 md:grid-cols-3">
          {ROLES.map(({ icon: Icon, title, text, actions }, index) => (
            <Reveal
              as="article"
              key={title}
              delay={index * 80}
              className={`flex flex-col rounded-3xl p-7 sm:p-8 ${
                index === 0 ? 'bg-forest text-white' : 'border border-forest/10 bg-cream text-ink'
              }`}
            >
              <span className={`grid h-12 w-12 place-items-center rounded-2xl ${index === 0 ? 'bg-gold text-forest' : 'bg-forest/10 text-forest'}`}>
                <Icon size={22} />
              </span>
              <h3 className="ks-display mt-6 text-2xl font-semibold">{title}</h3>
              <p className={`mt-2 flex-1 text-sm leading-relaxed ${index === 0 ? 'text-white/80' : 'text-ink/70'}`}>{text}</p>
              <div className="mt-6 flex flex-wrap gap-2">
                {actions.map((action) => (
                  <ButtonLink
                    key={action.to}
                    to={action.to}
                    variant={index === 0 ? (action.variant === 'primary' ? 'gold' : 'ghostLight') : action.variant}
                  >
                    {action.label}
                  </ButtonLink>
                ))}
              </div>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
