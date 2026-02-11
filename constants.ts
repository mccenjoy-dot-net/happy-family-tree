import { FamilyMemberConfig } from './types';

export const DEFAULT_FAMILY_TREE_CONFIG: FamilyMemberConfig[] = [
  {
    id: 'grandpa_paternal',
    defaultName: '爺爺',
    relationshipDescription: '爸爸的爸爸是誰？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandpa_paternal',
    prompt: 'Cute cartoon grandfather avatar, asian, kindly smile, white hair, round glasses, wearing a traditional vest, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 10, y: 20,
    parents: []
  },
  {
    id: 'grandma_paternal',
    defaultName: '奶奶',
    relationshipDescription: '爸爸的媽媽是誰？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandma_paternal',
    prompt: 'Cute cartoon grandmother avatar, asian, gentle smile, grey hair in a bun, wearing a warm pink sweater, pearl necklace, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 28, y: 20,
    parents: []
  },
  {
    id: 'grandpa_maternal',
    defaultName: '外公',
    relationshipDescription: '媽媽的爸爸是誰？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandpa_maternal',
    prompt: 'Cute cartoon grandfather avatar, asian, energetic smile, grey hair, wearing a blue polo shirt, holding a cane, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 72, y: 20,
    parents: []
  },
  {
    id: 'grandma_maternal',
    defaultName: '外婆',
    relationshipDescription: '媽媽的媽媽是誰？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandma_maternal',
    prompt: 'Cute cartoon grandmother avatar, asian, happy smile, short curly hair, wearing a floral dress, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 90, y: 20,
    parents: []
  },
  {
    id: 'father',
    defaultName: '爸爸',
    relationshipDescription: '我是誰的兒子？(爸爸)',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_father',
    prompt: 'Cute cartoon father avatar, asian, handsome, black short hair, wearing a business shirt and tie, confident smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 28, y: 45,
    parents: ['grandpa_paternal', 'grandma_paternal']
  },
  {
    id: 'aunt_paternal',
    defaultName: '姑姐',
    relationshipDescription: '爸爸的姐妹是誰？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_aunt_paternal',
    prompt: 'Cute cartoon aunt avatar, asian, father\'s sister, kind smile, modern stylish outfit, long hair, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 8, y: 48,
    parents: ['grandpa_paternal', 'grandma_paternal']
  },
  {
    id: 'mother',
    defaultName: '媽媽',
    relationshipDescription: '我是誰的兒子？(媽媽)',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_mother',
    prompt: 'Cute cartoon mother avatar, asian, beautiful, long black hair, wearing a nice blouse, caring smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 72, y: 45,
    parents: ['grandpa_maternal', 'grandma_maternal']
  },
  {
    id: 'uncle_maternal',
    defaultName: '舅父',
    relationshipDescription: '媽媽的兄弟是誰？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_uncle_maternal',
    prompt: 'Cute cartoon uncle avatar, asian, mother\'s brother, friendly grin, short cool hair, casual trendy clothes, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 92, y: 48,
    parents: ['grandpa_maternal', 'grandma_maternal']
  },
  {
    id: 'me',
    defaultName: '我',
    relationshipDescription: '哪一個是你自己？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_me',
    prompt: 'Cute cartoon little boy avatar, asian, 6 years old, happy, wearing a colorful t-shirt and baseball cap, energetic smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 38, y: 75,
    parents: ['father', 'mother']
  },
  {
    id: 'sister',
    defaultName: '妹妹',
    relationshipDescription: '誰是你的妹妹？',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_sister',
    prompt: 'Cute cartoon little girl avatar, asian, 4 years old, happy, wearing a pink dress, cute pigtails, energetic smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 62, y: 75,
    parents: ['father', 'mother']
  }
];

// For teaching mode sequence
export const DEFAULT_TEACHING_SEQUENCE = [
  'me', 
  'sister', 
  'father', 
  'mother', 
  'aunt_paternal',
  'uncle_maternal',
  'grandpa_paternal', 
  'grandma_paternal', 
  'grandpa_maternal', 
  'grandma_maternal'
];