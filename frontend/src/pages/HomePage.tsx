import { AboutSection } from "../components/home/AboutSection";
import { FeatureShowcase } from "../components/home/FeatureShowcase";
import { FinalCTA } from "../components/home/FinalCTA";
import { HeroSection } from "../components/home/HeroSection";
import { LandingFooter } from "../components/home/LandingFooter";
import { LearningJourney } from "../components/home/LearningJourney";
import { ProductExperience } from "../components/home/ProductExperience";
import { TopicExplorer } from "../components/home/TopicExplorer";

export default function HomePage() {
  return (
    <div className="flex flex-1 flex-col">
      <HeroSection />
      <FeatureShowcase />
      <TopicExplorer />
      <LearningJourney />
      <ProductExperience />
      <AboutSection />
      <FinalCTA />
      <LandingFooter />
    </div>
  );
}
