export type PersonaId = 'seoyun' | 'dohyun' | 'onyu' | 'jimin';

export type ActiveTab = 'counseling' | 'analytics' | 'breathing' | 'letters' | 'resources';

export type StressCategoryId =
  | 'complaint'
  | 'admin'
  | 'class'
  | 'guidance'
  | 'colleague'
  | 'burnout';

export interface StressCategoryMeta {
  id: StressCategoryId;
  label: string;
  shortLabel: string;
  description: string;
  barColor: string;
}

export interface MessageStressTag {
  primaryCategory: StressCategoryId;
  secondaryCategory?: StressCategoryId;
  intensity: number; // 1 to 5
  triggerKeyword: string;
  classifiedAt: number;
}

export interface CounselorPersona {
  id: PersonaId;
  name: string;
  title: string;
  subtitle: string;
  description: string;
  botanicalLabel: string;
  imageSrc: string;
  openingGreeting: string;
  starterPrompts: string[];
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  createdAt: number;
  isError?: boolean;
  stressTag?: MessageStressTag;
}

export interface ChatSession {
  id: string;
  personaId: PersonaId;
  title: string;
  emotion: string;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  summarizedLetterId?: string;
}

export interface ComfortLetter {
  id: string;
  source: 'session' | 'letter';
  title: string;
  salutation: string;
  bodyParagraphs: string[];
  closingLine: string;
  keepsakeSentence?: string;
  personaName: string;
  createdAt: number;
}

export interface StressAnalysisReport {
  analyzedAt: number;
  analyzedMessageCount: number;
  topCategoryId: StressCategoryId;
  corePatternSummary: string;
  recurringTriggers: string[];
  counselingGuidance: string;
  recommendedPersonaId: PersonaId;
  recommendedPersonaReason: string;
  protectiveSuggestions: string[];
}

export interface ChatStressProfileContext {
  enabled: boolean;
  topCategories: Array<{
    label: string;
    count: number;
    sharePercent: number;
    avgIntensity: number;
  }>;
  recurringTriggers: string[];
  counselingGuidance: string;
  corePatternSummary: string;
}
