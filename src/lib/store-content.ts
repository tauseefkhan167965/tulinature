import {
  BookOpenText,
  Droplets,
  House,
  Leaf,
  Sprout,
  type LucideIcon,
} from "lucide-react";

export type NaturePillar = {
  category: string;
  tone: "leaf" | "water" | "soil" | "bloom" | "harvest";
  icon: LucideIcon;
  tagline: string;
  examples: string[];
};

export const naturePillars: NaturePillar[] = [
  {
    category: "Natural Food & Sustainable Living",
    tone: "leaf",
    icon: Leaf,
    tagline: "Healthy food · Healthy life",
    examples: ["Natural food awareness", "Organic cultivation", "Traditional food products"],
  },
  {
    category: "Environmental Conservation & Restoration",
    tone: "water",
    icon: Droplets,
    tagline: "Healthy ecosystems · Thriving life",
    examples: ["Tree planting", "Water conservation", "Soil and habitat restoration"],
  },
  {
    category: "Agriculture & Farmer Development",
    tone: "soil",
    icon: Sprout,
    tagline: "Support farmers · Strengthen food systems",
    examples: ["Organic farming", "Farmer training", "Seeds and native varieties"],
  },
  {
    category: "Nature Education & Community Engagement",
    tone: "bloom",
    icon: BookOpenText,
    tagline: "Learn · Share · Inspire",
    examples: ["Nature camps", "School programmes", "Community participation"],
  },
  {
    category: "Nature-Based Experiences & Farm Stay",
    tone: "harvest",
    icon: House,
    tagline: "Experience · Learn · Reconnect",
    examples: ["Village farm stays", "Nature walks", "Conservation activities"],
  },
];