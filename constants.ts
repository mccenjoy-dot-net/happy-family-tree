import { FamilyMemberConfig, QuestionTemplate, StaticQuestion } from './types';

export const DEFAULT_FAMILY_TREE_CONFIG: FamilyMemberConfig[] = [
  {
    id: 'grandpa_paternal',
    defaultName: '爺爺',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandpa_paternal',
    prompt: 'Cute cartoon grandfather avatar, asian, kindly smile, white hair, round glasses, wearing a traditional vest, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 10, y: 20,
    parents: [],
    gender: 'male'
  },
  {
    id: 'grandma_paternal',
    defaultName: '奶奶',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandma_paternal',
    prompt: 'Cute cartoon grandmother avatar, asian, gentle smile, grey hair in a bun, wearing a warm pink sweater, pearl necklace, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 28, y: 20,
    parents: [],
    gender: 'female'
  },
  {
    id: 'grandpa_maternal',
    defaultName: '外公',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandpa_maternal',
    prompt: 'Cute cartoon grandfather avatar, asian, energetic smile, grey hair, wearing a blue polo shirt, holding a cane, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 72, y: 20,
    parents: [],
    gender: 'male'
  },
  {
    id: 'grandma_maternal',
    defaultName: '外婆',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_grandma_maternal',
    prompt: 'Cute cartoon grandmother avatar, asian, happy smile, short curly hair, wearing a floral dress, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 90, y: 20,
    parents: [],
    gender: 'female'
  },
  {
    id: 'father',
    defaultName: '爸爸',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_father',
    prompt: 'Cute cartoon father avatar, asian, handsome, black short hair, wearing a business shirt and tie, confident smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 28, y: 45,
    parents: ['grandpa_paternal', 'grandma_paternal'],
    gender: 'male'
  },
  {
    id: 'aunt_paternal',
    defaultName: '姑姐',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_aunt_paternal',
    prompt: 'Cute cartoon aunt avatar, asian, father\'s sister, kind smile, modern stylish outfit, long hair, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 8, y: 48,
    parents: ['grandpa_paternal', 'grandma_paternal'],
    gender: 'female'
  },
  {
    id: 'mother',
    defaultName: '媽媽',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_mother',
    prompt: 'Cute cartoon mother avatar, asian, beautiful, long black hair, wearing a nice blouse, caring smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 72, y: 45,
    parents: ['grandpa_maternal', 'grandma_maternal'],
    gender: 'female'
  },
  {
    id: 'uncle_maternal',
    defaultName: '舅父',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_uncle_maternal',
    prompt: 'Cute cartoon uncle avatar, asian, mother\'s brother, friendly grin, short cool hair, casual trendy clothes, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 92, y: 48,
    parents: ['grandpa_maternal', 'grandma_maternal'],
    gender: 'male'
  },
  {
    id: 'me',
    defaultName: '我',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_me',
    prompt: 'Cute cartoon little boy avatar, asian, 6 years old, happy, wearing a colorful t-shirt and baseball cap, energetic smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 38, y: 75,
    parents: ['father', 'mother'],
    gender: 'male'
  },
  {
    id: 'sister',
    defaultName: '妹妹',
    teachingMessage: '這是「{name}」！請點擊{name}的照片。',
    slotId: 'slot_sister',
    prompt: 'Cute cartoon little girl avatar, asian, 4 years old, happy, wearing a pink dress, cute pigtails, energetic smile, soft pastel colors, vector art style, white background, high quality, 4k',
    x: 62, y: 75,
    parents: ['father', 'mother'],
    gender: 'female'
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

export const DEFAULT_QUESTION_TEMPLATES: QuestionTemplate[] = [
  // Child (Male) - Son
  { id: 'child_male_1', ruleId: 'child_male', label: '兒子 (Son)', template: '{relative}的兒子是誰？', difficulty: 'VERY_EASY' },
  { id: 'child_male_2', ruleId: 'child_male', label: '兒子 (Son)', template: '誰是{relative}的兒子？', difficulty: 'VERY_EASY' },
  
  // Child (Female) - Daughter
  { id: 'child_female_1', ruleId: 'child_female', label: '女兒 (Daughter)', template: '{relative}的女兒是誰？', difficulty: 'VERY_EASY' },
  { id: 'child_female_2', ruleId: 'child_female', label: '女兒 (Daughter)', template: '誰是{relative}的女兒？', difficulty: 'VERY_EASY' },
  
  // Parent (Father)
  { id: 'parent_father_1', ruleId: 'parent_father', label: '爸爸 (Father)', template: '{relative}的爸爸是誰？', difficulty: 'VERY_EASY' },
  { id: 'parent_father_2', ruleId: 'parent_father', label: '爸爸 (Father)', template: '誰是{relative}的爸爸？', difficulty: 'VERY_EASY' },
  
  // Parent (Mother)
  { id: 'parent_mother_1', ruleId: 'parent_mother', label: '媽媽 (Mother)', template: '{relative}的媽媽是誰？', difficulty: 'VERY_EASY' },
  { id: 'parent_mother_2', ruleId: 'parent_mother', label: '媽媽 (Mother)', template: '誰是{relative}的媽媽？', difficulty: 'VERY_EASY' },
  
  // Spouse (Husband)
  { id: 'spouse_husband_1', ruleId: 'spouse_husband', label: '丈夫 (Husband)', template: '{relative}的丈夫是誰？', difficulty: 'VERY_EASY' },
  { id: 'spouse_husband_2', ruleId: 'spouse_husband', label: '丈夫 (Husband)', template: '誰是{relative}的丈夫？', difficulty: 'VERY_EASY' },
  
  // Spouse (Wife)
  { id: 'spouse_wife_1', ruleId: 'spouse_wife', label: '妻子 (Wife)', template: '{relative}的妻子是誰？', difficulty: 'VERY_EASY' },
  { id: 'spouse_wife_2', ruleId: 'spouse_wife', label: '妻子 (Wife)', template: '誰是{relative}的妻子？', difficulty: 'VERY_EASY' },
  
  // Grandchild (Son Paternal)
  { id: 'grandchild_son_paternal_1', ruleId: 'grandchild_son_paternal', label: '孫子 (Grandson - Paternal)', template: '{relative}的孫子是誰？', difficulty: 'EASY' },
  { id: 'grandchild_son_paternal_2', ruleId: 'grandchild_son_paternal', label: '孫子 (Grandson - Paternal)', template: '誰是{relative}的孫子？', difficulty: 'EASY' },
  
  // Grandchild (Daughter Paternal)
  { id: 'grandchild_daughter_paternal_1', ruleId: 'grandchild_daughter_paternal', label: '孫女 (Granddaughter - Paternal)', template: '{relative}的孫女是誰？', difficulty: 'EASY' },
  { id: 'grandchild_daughter_paternal_2', ruleId: 'grandchild_daughter_paternal', label: '孫女 (Granddaughter - Paternal)', template: '誰是{relative}的孫女？', difficulty: 'EASY' },
  
  // Grandchild (Son Maternal)
  { id: 'grandchild_son_maternal_1', ruleId: 'grandchild_son_maternal', label: '外孫 (Grandson - Maternal)', template: '{relative}的外孫是誰？', difficulty: 'EASY' },
  { id: 'grandchild_son_maternal_2', ruleId: 'grandchild_son_maternal', label: '外孫 (Grandson - Maternal)', template: '誰是{relative}的外孫？', difficulty: 'EASY' },
  
  // Grandchild (Daughter Maternal)
  { id: 'grandchild_daughter_maternal_1', ruleId: 'grandchild_daughter_maternal', label: '外孫女 (Granddaughter - Maternal)', template: '{relative}的外孫女是誰？', difficulty: 'EASY' },
  { id: 'grandchild_daughter_maternal_2', ruleId: 'grandchild_daughter_maternal', label: '外孫女 (Granddaughter - Maternal)', template: '誰是{relative}的外孫女？', difficulty: 'EASY' },
  
  // Grandparent (Grandfather Paternal)
  { id: 'grandparent_grandfather_paternal_1', ruleId: 'grandparent_grandfather_paternal', label: '爺爺 (Grandfather - Paternal)', template: '{relative}的爺爺是誰？', difficulty: 'EASY' },
  { id: 'grandparent_grandfather_paternal_2', ruleId: 'grandparent_grandfather_paternal', label: '爺爺 (Grandfather - Paternal)', template: '誰是{relative}的爺爺？', difficulty: 'EASY' },
  
  // Grandparent (Grandmother Paternal)
  { id: 'grandparent_grandmother_paternal_1', ruleId: 'grandparent_grandmother_paternal', label: '奶奶 (Grandmother - Paternal)', template: '{relative}的奶奶是誰？', difficulty: 'EASY' },
  { id: 'grandparent_grandmother_paternal_2', ruleId: 'grandparent_grandmother_paternal', label: '奶奶 (Grandmother - Paternal)', template: '誰是{relative}的奶奶？', difficulty: 'EASY' },
  
  // Grandparent (Grandfather Maternal)
  { id: 'grandparent_grandfather_maternal_1', ruleId: 'grandparent_grandfather_maternal', label: '外公 (Grandfather - Maternal)', template: '{relative}的外公是誰？', difficulty: 'EASY' },
  { id: 'grandparent_grandfather_maternal_2', ruleId: 'grandparent_grandfather_maternal', label: '外公 (Grandfather - Maternal)', template: '誰是{relative}的外公？', difficulty: 'EASY' },
  
  // Grandparent (Grandmother Maternal)
  { id: 'grandparent_grandmother_maternal_1', ruleId: 'grandparent_grandmother_maternal', label: '外婆 (Grandmother - Maternal)', template: '{relative}的外婆是誰？', difficulty: 'EASY' },
  { id: 'grandparent_grandmother_maternal_2', ruleId: 'grandparent_grandmother_maternal', label: '外婆 (Grandmother - Maternal)', template: '誰是{relative}的外婆？', difficulty: 'EASY' },
];

export const DEFAULT_STATIC_QUESTIONS: StaticQuestion[] = [
  { id: 'sq_me', targetMemberId: 'me', text: '哪一個是你自己？' },
  { id: 'sq_father', targetMemberId: 'father', text: '爸爸在哪裡？' },
  { id: 'sq_mother', targetMemberId: 'mother', text: '媽媽在哪裡？' },
  { id: 'sq_sister', targetMemberId: 'sister', text: '誰是你的妹妹？' },
  { id: 'sq_gp_pat', targetMemberId: 'grandpa_paternal', text: '爸爸的爸爸是誰？' },
  { id: 'sq_gm_pat', targetMemberId: 'grandma_paternal', text: '爸爸的媽媽是誰？' },
  { id: 'sq_gp_mat', targetMemberId: 'grandpa_maternal', text: '媽媽的爸爸是誰？' },
  { id: 'sq_gm_mat', targetMemberId: 'grandma_maternal', text: '媽媽的媽媽是誰？' },
  { id: 'sq_aunt_pat', targetMemberId: 'aunt_paternal', text: '爸爸的姐妹是誰？' },
  { id: 'sq_uncle_mat', targetMemberId: 'uncle_maternal', text: '媽媽的兄弟是誰？' },
];