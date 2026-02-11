import { FamilyMemberConfig, QuizQuestion, QuestionTemplate, StaticQuestion } from '../types';

const getDisplayName = (id: string, config: FamilyMemberConfig[], customNames: Record<string, string>) => {
  return customNames[id] || config.find(m => m.id === id)?.defaultName || id;
};

const getGender = (member: FamilyMemberConfig): 'male' | 'female' => {
  if (member.gender) return member.gender;
  // Fallback heuristics
  if (['father', 'grandpa', 'uncle', 'brother', 'son', 'me'].some(k => member.id.toLowerCase().includes(k))) return 'male';
  return 'female';
};

const formatQuestion = (template: string, relativeName: string): string => {
    return template.replace('{relative}', relativeName);
};

export const generateQuestions = (
  config: FamilyMemberConfig[], 
  customNames: Record<string, string>,
  templates: QuestionTemplate[],
  staticQuestions: StaticQuestion[] = []
): QuizQuestion[] => {
  const dynamicQuestions: QuizQuestion[] = [];
  
  // 1. Process Static Questions (High Priority, First Person Aspect)
  const activeStaticQuestions: QuizQuestion[] = [];
  staticQuestions.forEach(sq => {
      // Check if target member exists in the current tree
      if (config.some(m => m.id === sq.targetMemberId)) {
          activeStaticQuestions.push({
              id: sq.id,
              targetMemberId: sq.targetMemberId,
              text: sq.text,
              difficulty: 'VERY_EASY'
          });
      }
  });

  // 2. Helper to add questions for a given ruleId
  const addQuestionsForRule = (ruleId: string, targetId: string, relativeName: string) => {
      const matchingTemplates = templates.filter(t => t.ruleId === ruleId);
      matchingTemplates.forEach(tmpl => {
          dynamicQuestions.push({
              id: `q_${ruleId}_${targetId}_${tmpl.id}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
              targetMemberId: targetId,
              text: formatQuestion(tmpl.template, relativeName),
              difficulty: tmpl.difficulty
          });
      });
  };

  config.forEach(target => {
    const targetName = getDisplayName(target.id, config, customNames);
    const targetGender = getGender(target);

    // 1. Direct Relationships (1 hop)
    
    // 1a. "Who is {Parent}'s {Son/Daughter}?" (Target is child)
    if (target.parents && target.parents.length > 0) {
      target.parents.forEach(parentId => {
        const parentName = getDisplayName(parentId, config, customNames);
        
        // Check for siblings same gender ambiguity
        const siblings = config.filter(m => m.parents?.includes(parentId) && m.id !== target.id);
        const hasSameGenderSibling = siblings.some(s => getGender(s) === targetGender);

        if (!hasSameGenderSibling) {
             const ruleId = targetGender === 'male' ? 'child_male' : 'child_female';
             addQuestionsForRule(ruleId, target.id, parentName);
        }
      });
    }

    // 1b. "Who is {Child}'s {Father/Mother}?" (Target is parent)
    const children = config.filter(m => m.parents?.includes(target.id));
    children.forEach(child => {
        const childName = getDisplayName(child.id, config, customNames);
        const ruleId = targetGender === 'male' ? 'parent_father' : 'parent_mother';
        addQuestionsForRule(ruleId, target.id, childName);
    });

    // 1c. Spouse
    if (target.spouse) {
        const spouseName = getDisplayName(target.spouse, config, customNames);
        const ruleId = targetGender === 'male' ? 'spouse_husband' : 'spouse_wife';
        addQuestionsForRule(ruleId, target.id, spouseName);
    }

    // 2. 2-hop Relationships
    
    // 2a. Grandparents -> Grandchild
    if (target.parents) {
        target.parents.forEach(parentId => {
            const parent = config.find(p => p.id === parentId);
            if (parent && parent.parents) {
                parent.parents.forEach(gpId => {
                    const gpName = getDisplayName(gpId, config, customNames);
                    const parentGender = getGender(parent);
                    
                    let ruleId = '';
                    if (parentGender === 'male') {
                        ruleId = targetGender === 'male' ? 'grandchild_son_paternal' : 'grandchild_daughter_paternal';
                    } else {
                        ruleId = targetGender === 'male' ? 'grandchild_son_maternal' : 'grandchild_daughter_maternal';
                    }

                    addQuestionsForRule(ruleId, target.id, gpName);
                });
            }
        });
    }

    // 2b. Child -> Grandparent
    const grandchildren: FamilyMemberConfig[] = [];
    children.forEach(child => {
         const grandKids = config.filter(gc => gc.parents?.includes(child.id));
         grandchildren.push(...grandKids);
    });
    
    grandchildren.forEach(gc => {
        const gcName = getDisplayName(gc.id, config, customNames);
        
        // Find intermediate parent
        const intermediate = children.find(c => c.parents?.includes(target.id) && c.id === gc.parents?.find(p => p === c.id));
        
        if (intermediate) {
            const interGender = getGender(intermediate);
            let ruleId = '';
            
            if (interGender === 'male') {
                ruleId = targetGender === 'male' ? 'grandparent_grandfather_paternal' : 'grandparent_grandmother_paternal';
            } else {
                ruleId = targetGender === 'male' ? 'grandparent_grandfather_maternal' : 'grandparent_grandmother_maternal';
            }

            addQuestionsForRule(ruleId, target.id, gcName);
        }
    });

  });

  const shuffledDynamic = dynamicQuestions.sort(() => Math.random() - 0.5);
  
  // Return Static questions first, then shuffled dynamic ones
  return [...activeStaticQuestions, ...shuffledDynamic];
};