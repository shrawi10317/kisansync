import { useEffect } from 'react';
import {
  CentreLocatorPreview,
  FarmerBenefits,
  Features,
  Footer,
  Hero,
  HowItWorks,
  Navbar,
  RoleAccess,
} from '../../components/landing';
import '../../styles/landing.css';

export default function HomePage() {
  useEffect(() => {
    const previous = document.title;
    document.title = 'KisanSync | Smart Procurement. Less Waiting. Better Coordination.';
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="ks-landing bg-cream text-ink">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-gold focus:px-4 focus:py-2 focus:text-ink"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main">
        <Hero />
        <HowItWorks />
        <Features />
        <CentreLocatorPreview />
        <FarmerBenefits />
        <RoleAccess />
      </main>
      <Footer />
    </div>
  );
}
