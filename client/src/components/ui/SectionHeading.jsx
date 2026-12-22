import Reveal from './Reveal';

export default function SectionHeading({ eyebrow, title, text, align = 'left', tone = 'dark' }) {
  const light = tone === 'light';
  return (
    <Reveal className={`max-w-2xl ${align === 'center' ? 'mx-auto text-center' : ''}`}>
      {eyebrow && (
        <p className={`text-xs font-semibold uppercase tracking-[0.18em] ${light ? 'text-gold' : 'text-leaf'}`}>
          {eyebrow}
        </p>
      )}
      <h2 className={`ks-display mt-3 text-3xl font-semibold sm:text-4xl lg:text-[2.75rem] lg:leading-[1.1] ${light ? 'text-white' : 'text-forest'}`}>
        {title}
      </h2>
      {text && (
        <p className={`mt-4 text-base leading-relaxed sm:text-lg ${light ? 'text-white/75' : 'text-ink/70'}`}>{text}</p>
      )}
    </Reveal>
  );
}
