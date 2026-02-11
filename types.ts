export interface FamilyMemberConfig {
  id: string;
  defaultName: string;
  relationshipDescription: string; // "Who is father's father?"
  teachingMessage: string; // "This is {name}..."
  prompt: string;
  slotId: string;
  x: number; // percentage 0-100
  y: number; // percentage 0-100
  parents?: string[]; // IDs of parents
  spouse?: string; // ID of spouse (explicit coupling)
  childrenConnectionY?: number; // percentage 0-100, custom Y position for the horizontal child line
}

export type GameMode = 'BUILD' | 'TEACHING' | 'CHALLENGE';

export interface GameState {
  placedMembers: Record<string, string>; // slotId -> memberId
  generatedImages: Record<string, string>; // memberId -> base64
  customNames: Record<string, string>; // memberId -> custom name
  config: FamilyMemberConfig[]; // Dynamic config
}

export interface ImageGenerationStatus {
  [key: string]: 'idle' | 'loading' | 'success' | 'error';
}

export interface ExportData {
  config: FamilyMemberConfig[];
  customNames: Record<string, string>;
  teachingSequence: string[];
  // Images are handled separately in the zip
}