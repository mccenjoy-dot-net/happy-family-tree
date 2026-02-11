export interface FamilyMemberConfig {
  id: string;
  defaultName: string;
  teachingMessage: string; 
  prompt: string;
  slotId: string;
  x: number;
  y: number;
  parents?: string[];
  spouse?: string;
  childrenConnectionY?: number;
  gender?: 'male' | 'female';
}

export interface QuestionTemplate {
  id: string; // Unique ID for this specific template variation
  ruleId: string; // The logic category (e.g., 'parent_father')
  label: string; // Display name for the rule type
  template: string; 
  difficulty: 'VERY_EASY' | 'EASY';
}

export interface StaticQuestion {
  id: string;
  targetMemberId: string; // The ID of the family member this question asks about
  text: string; // The fixed question text
}

export type GameMode = 'BUILD' | 'TEACHING' | 'CHALLENGE';

export type ChallengePhase = 'WARM_UP_VERY_EASY' | 'WARM_UP_EASY' | 'FINAL_BLITZ';

export interface QuizQuestion {
  id: string;
  targetMemberId: string;
  text: string;
  difficulty: 'VERY_EASY' | 'EASY';
  options?: string[]; // For multiple choice phase
}

export interface GameState {
  placedMembers: Record<string, string>;
  generatedImages: Record<string, string>;
  customNames: Record<string, string>;
  config: FamilyMemberConfig[];
}

export interface ImageGenerationStatus {
  [key: string]: 'idle' | 'loading' | 'success' | 'error';
}

export interface ExportData {
  config: FamilyMemberConfig[];
  customNames: Record<string, string>;
  teachingSequence: string[];
  questionTemplates?: QuestionTemplate[];
  staticQuestions?: StaticQuestion[];
}