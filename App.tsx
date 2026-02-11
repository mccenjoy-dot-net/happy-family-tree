import React, { useState, useEffect, useRef } from 'react';
import { DEFAULT_FAMILY_TREE_CONFIG, DEFAULT_TEACHING_SEQUENCE, DEFAULT_QUESTION_TEMPLATES, DEFAULT_STATIC_QUESTIONS } from './constants';
import { DropSlot } from './components/DropSlot';
import { DraggableMember } from './components/DraggableMember';
import { TreeBackground } from './components/TreeBackground';
import { SettingsModal } from './components/SettingsModal';
import { FamilyConnections } from './components/FamilyConnections';
import { ConfirmDialog } from './components/ConfirmDialog';
import { generateFamilyMemberImage } from './services/geminiService';
import { exportDataToZip, importDataFromZip } from './services/dataManager';
import { generateQuestions } from './services/questionGenerator';
import { RefreshCw, Trophy, Settings, BookOpen, BrainCircuit, Play, Move, Plus, Link as LinkIcon, XCircle, Trash2 } from 'lucide-react';
import { FamilyMemberConfig, ImageGenerationStatus, GameMode, ChallengePhase, QuizQuestion, QuestionTemplate, StaticQuestion } from './types';

const App: React.FC = () => {
  // Config State
  const [config, setConfig] = useState<FamilyMemberConfig[]>(DEFAULT_FAMILY_TREE_CONFIG);
  const [teachingSequence, setTeachingSequence] = useState<string[]>(DEFAULT_TEACHING_SEQUENCE);
  const [questionTemplates, setQuestionTemplates] = useState<QuestionTemplate[]>(DEFAULT_QUESTION_TEMPLATES);
  const [staticQuestions, setStaticQuestions] = useState<StaticQuestion[]>(DEFAULT_STATIC_QUESTIONS);
  
  // Game Data State
  const [generatedImages, setGeneratedImages] = useState<Record<string, string>>({});
  const [placedMembers, setPlacedMembers] = useState<Record<string, boolean>>({});
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [genStatus, setGenStatus] = useState<ImageGenerationStatus>({});
  
  // Game Mode State
  const [gameMode, setGameMode] = useState<GameMode>('BUILD'); 
  const [isDecorMode, setIsDecorMode] = useState(false); 
  const [showSettings, setShowSettings] = useState(false);
  
  // Decor Interaction State
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Confirmation Dialog State
  const [confirmState, setConfirmState] = useState<{
    isOpen: boolean;
    type: 'DELETE_MEMBER' | 'UNLINK_COUPLE' | 'RESET_GAME' | null;
    data: any;
    title: string;
    message: string;
  }>({ isOpen: false, type: null, data: null, title: '', message: '' });

  // Quiz State (Teaching & Challenge)
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(null); // For Teaching
  const [feedback, setFeedback] = useState<{msg: string, type: 'success' | 'error' | 'info'} | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<string[]>([]);
  const [correctAnswers, setCorrectAnswers] = useState<string[]>([]);
  
  // NEW: Challenge Mode Specific State
  const [challengePhase, setChallengePhase] = useState<ChallengePhase>('WARM_UP_VERY_EASY');
  const [quizQueue, setQuizQueue] = useState<QuizQuestion[]>([]);
  const [currentQuiz, setCurrentQuiz] = useState<QuizQuestion | null>(null);
  const [revealedLabels, setRevealedLabels] = useState<Set<string>>(new Set());

  // Dragging Logic
  const draggingNode = useRef<{id: string, startX: number, startY: number, initialLeft: number, initialTop: number} | null>(null);
  const draggingLine = useRef<{parentId: string, startY: number, initialYPct: number} | null>(null);
  const isDraggingRef = useRef(false); 
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Persistence & Initialization ---
  
  useEffect(() => {
    try {
        const savedImages = localStorage.getItem('family_tree_images');
        let initialImages = {};
        if (savedImages) {
            initialImages = JSON.parse(savedImages);
            setGeneratedImages(initialImages);
        }

        const savedPlaced = localStorage.getItem('family_tree_placed');
        if (savedPlaced) {
            setPlacedMembers(JSON.parse(savedPlaced));
        } else if (savedImages) {
            // Migration: if we have images but no placement record, assume placed
            const initialPlaced: Record<string, boolean> = {};
            Object.keys(initialImages).forEach(k => initialPlaced[k] = true);
            setPlacedMembers(initialPlaced);
        }

        const savedNames = localStorage.getItem('family_tree_names');
        if (savedNames) setCustomNames(JSON.parse(savedNames));

        const savedConfig = localStorage.getItem('family_tree_config');
        if (savedConfig) {
            setConfig(JSON.parse(savedConfig));
        } else {
            // Initial load: Backfill spouse info based on shared parents
            setConfig(prev => {
                const newConfig = [...prev];
                const coupleMap = new Map<string, string>();
                
                newConfig.forEach(child => {
                    if (child.parents && child.parents.length === 2) {
                        const [p1, p2] = child.parents;
                        coupleMap.set(p1, p2);
                        coupleMap.set(p2, p1);
                    }
                });

                return newConfig.map(m => {
                    if (coupleMap.has(m.id) && !m.spouse) {
                        return { ...m, spouse: coupleMap.get(m.id) };
                    }
                    return m;
                });
            });
        }
        
        const savedTemplates = localStorage.getItem('family_tree_templates');
        if (savedTemplates) {
            setQuestionTemplates(JSON.parse(savedTemplates));
        }

        const savedStaticQuestions = localStorage.getItem('family_tree_static_questions');
        if (savedStaticQuestions) {
            setStaticQuestions(JSON.parse(savedStaticQuestions));
        }

    } catch (e) {
        console.error("Failed to load from local storage", e);
    }
  }, []);

  useEffect(() => {
    if (Object.keys(generatedImages).length > 0) {
      localStorage.setItem('family_tree_images', JSON.stringify(generatedImages));
    }
  }, [generatedImages]);

  useEffect(() => {
     localStorage.setItem('family_tree_placed', JSON.stringify(placedMembers));
  }, [placedMembers]);

  useEffect(() => {
     localStorage.setItem('family_tree_names', JSON.stringify(customNames));
  }, [customNames]);

  useEffect(() => {
     localStorage.setItem('family_tree_config', JSON.stringify(config));
  }, [config]);

  useEffect(() => {
     localStorage.setItem('family_tree_templates', JSON.stringify(questionTemplates));
  }, [questionTemplates]);

  useEffect(() => {
     localStorage.setItem('family_tree_static_questions', JSON.stringify(staticQuestions));
  }, [staticQuestions]);

  // --- Helpers ---

  const getName = (id: string) => customNames[id] || config.find(m => m.id === id)?.defaultName || id;

  const showToast = (msg: string) => {
      setToast(msg);
      setTimeout(() => setToast(null), 2000);
  };

  // --- Decor Mode Logic ---
  const handleNodePointerDown = (e: React.PointerEvent, member: FamilyMemberConfig) => {
    if (!isDecorMode) return;
    e.preventDefault();
    e.stopPropagation();
    draggingNode.current = { id: member.id, startX: e.clientX, startY: e.clientY, initialLeft: member.x, initialTop: member.y };
    isDraggingRef.current = false;
  };

  const handleLineDragStart = (e: React.PointerEvent, parentId: string, startY: number, currentYPct: number) => {
      if (!isDecorMode) return;
      e.preventDefault();
      draggingLine.current = { parentId, startY, initialYPct: currentYPct };
      isDraggingRef.current = false;
  };
  
  const handleSlotInteraction = (memberId: string) => {
    if (!isDecorMode) return;
    if (isDraggingRef.current) { setSelectedNodeId(memberId); isDraggingRef.current = false; return; }

    if (!selectedNodeId) { setSelectedNodeId(memberId); return; }
    if (selectedNodeId === memberId) { setSelectedNodeId(null); return; }

    const member1 = config.find(m => m.id === selectedNodeId);
    const member2 = config.find(m => m.id === memberId);

    if (member1 && member2) {
        if (member1.spouse === member2.id) { setSelectedNodeId(memberId); } 
        else {
            if (member1.spouse || member2.spouse) {
                showToast("其中一位成員已有伴侶，無法連結");
                setSelectedNodeId(memberId);
            } else {
                setConfig(prev => prev.map(m => {
                    if (m.id === selectedNodeId) return { ...m, spouse: memberId };
                    if (m.id === memberId) return { ...m, spouse: selectedNodeId };
                    return m;
                }));
                showToast(`已連結伴侶: ${getName(selectedNodeId)} & ${getName(memberId)}`);
                setSelectedNodeId(null);
            }
        }
    }
  };

  const handleUnlinkCouple = (id1: string, id2: string) => {
    setConfirmState({
        isOpen: true,
        type: 'UNLINK_COUPLE',
        data: { id1, id2 },
        title: '解除關係',
        message: `確定要解除 ${getName(id1)} 和 ${getName(id2)} 的關係嗎？`
    });
  };

  const handleContainerPointerMove = (e: React.PointerEvent) => {
      if (!isDecorMode || !containerRef.current) return;
      e.preventDefault();
      const rect = containerRef.current.getBoundingClientRect();
      if (draggingNode.current) {
          isDraggingRef.current = true;
          const { startX, startY, initialLeft, initialTop } = draggingNode.current;
          const newX = Math.min(Math.max(initialLeft + ((e.clientX - startX) / rect.width) * 100, 0), 100);
          const newY = Math.min(Math.max(initialTop + ((e.clientY - startY) / rect.height) * 100, 0), 100);
          setConfig(prev => prev.map(m => m.id === draggingNode.current?.id ? { ...m, x: newX, y: newY } : m));
      }
      if (draggingLine.current) {
          isDraggingRef.current = true;
          const { startY, initialYPct } = draggingLine.current;
          const newY = Math.min(Math.max(initialYPct + ((e.clientY - startY) / rect.height) * 100, 0), 100);
          setConfig(prev => prev.map(m => m.id === draggingLine.current?.parentId ? { ...m, childrenConnectionY: newY } : m));
      }
  };

  const handleContainerPointerUp = () => { draggingNode.current = null; draggingLine.current = null; };

  const handleAddMember = (parents: string[] = []) => {
      const id = `member_${Date.now()}`;
      let startX = 50, startY = 50;
      if (parents.length > 0) {
          const parentObjs = config.filter(m => parents.includes(m.id));
          if (parentObjs.length > 0) {
            startX = parentObjs.reduce((sum, p) => sum + p.x, 0) / parentObjs.length;
            startY = Math.min(Math.max(...parentObjs.map(p => p.y)) + 25, 90);
          }
      }
      const newMember: FamilyMemberConfig = {
          id: id, defaultName: '新成員', teachingMessage: '這是「{name}」',
          slotId: `slot_${id}`, prompt: 'Cute cartoon avatar, asian, friendly, vector art style',
          x: startX, y: startY, parents: parents, gender: 'male'
      };
      setConfig(prev => [...prev, newMember]);
      setTeachingSequence(prev => [...prev, id]);
      if (isDecorMode) setSelectedNodeId(id);
  };
  
  const handleDeleteMember = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setConfirmState({ isOpen: true, type: 'DELETE_MEMBER', data: { id }, title: '刪除成員', message: `確定要刪除這位成員 (${getName(id)}) 嗎？` });
  };

  const handleConfirmAction = () => {
    if (confirmState.type === 'DELETE_MEMBER') {
        const { id } = confirmState.data;
        setSelectedNodeId(null);
        setConfig(prev => {
            const filtered = prev.filter(m => m.id !== id);
            return filtered.map(m => ({ ...m, parents: m.parents ? m.parents.filter(pid => pid !== id) : [], spouse: m.spouse === id ? undefined : m.spouse }));
        });
        setTeachingSequence(prev => prev.filter(mid => mid !== id));
        setPlacedMembers(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
        showToast("成員已刪除");
    } 
    else if (confirmState.type === 'UNLINK_COUPLE') {
        const { id1, id2 } = confirmState.data;
        setConfig(prev => prev.map(m => {
            if (m.id === id1) return { ...m, spouse: undefined };
            if (m.id === id2) return { ...m, spouse: undefined };
            return m;
        }));
        showToast("關係已解除");
    }
    else if (confirmState.type === 'RESET_GAME') {
        setGameMode('BUILD'); setCorrectAnswers([]); setFeedback(null); setCurrentQuestionId(null); setCurrentQuiz(null);
        setPlacedMembers({});
    }
    setConfirmState(prev => ({ ...prev, isOpen: false }));
  };

  const handleGenerateImage = async (memberId: string, customPromptOverride?: string, refImage?: string) => {
    const member = config.find(m => m.id === memberId);
    if (!member) return;
    setGenStatus(prev => ({ ...prev, [memberId]: 'loading' }));
    const promptToUse = customPromptOverride || member.prompt;
    const base64Image = await generateFamilyMemberImage(promptToUse, refImage);
    if (base64Image) {
      setGeneratedImages(prev => ({ ...prev, [memberId]: base64Image }));
      setGenStatus(prev => ({ ...prev, [memberId]: 'success' }));
    } else {
      setGenStatus(prev => ({ ...prev, [memberId]: 'error' }));
      alert("生成圖片失敗 (Generation Failed). Please check API Key.");
    }
  };

  const handleSetImageDirectly = (memberId: string, base64: string) => setGeneratedImages(prev => ({ ...prev, [memberId]: base64 }));
  
  const handleResetGameRequest = () => setConfirmState({ isOpen: true, type: 'RESET_GAME', data: null, title: '重置遊戲', message: "確定要重置遊戲進度嗎？(圖片會保留，但需要重新放置)" });

  const handleExport = () => exportDataToZip(config, customNames, teachingSequence, generatedImages, questionTemplates, staticQuestions);
  
  const handleImport = async (file: File) => {
      try {
          const data = await importDataFromZip(file);
          if (confirm("Import successful! Continue?")) {
              setConfig(data.config); setCustomNames(data.customNames); setTeachingSequence(data.teachingSequence); setGeneratedImages(data.images);
              if (data.questionTemplates) setQuestionTemplates(data.questionTemplates);
              if (data.staticQuestions) setStaticQuestions(data.staticQuestions);
              
              setPlacedMembers({}); 
              // Auto fill placement for imported images
              const newPlaced: Record<string, boolean> = {};
              Object.keys(data.images).forEach(k => newPlaced[k] = true);
              setPlacedMembers(newPlaced);

              setCorrectAnswers([]); setWrongAnswers([]); alert("Data restored!");
          }
      } catch (e) { alert("Import failed."); }
  };

  const handleSaveConfig = (
      updatedMembers: FamilyMemberConfig[], 
      updatedNames: Record<string, string>, 
      updatedTemplates?: QuestionTemplate[],
      updatedStaticQuestions?: StaticQuestion[]
  ) => { 
      setConfig(updatedMembers); 
      setCustomNames(updatedNames); 
      if (updatedTemplates) setQuestionTemplates(updatedTemplates);
      if (updatedStaticQuestions) setStaticQuestions(updatedStaticQuestions);
  };

  // --- Quiz Logic (Teaching & Challenge) ---

  const startMode = (mode: GameMode) => {
    if (isDecorMode) setIsDecorMode(false);
    setGameMode(mode);
    setCorrectAnswers([]);
    setWrongAnswers([]);
    setFeedback(null);
    
    if (mode === 'BUILD') {
      setCurrentQuestionId(null);
      setCurrentQuiz(null);
    } else if (mode === 'TEACHING') {
      const firstId = teachingSequence[0];
      setCurrentQuestionId(firstId);
      setFeedback({ msg: getQuestionText('TEACHING', firstId), type: 'info' });
    } else if (mode === 'CHALLENGE') {
        // Start Challenge Logic
        // Pass both dynamic templates and static questions
        const questions = generateQuestions(config, customNames, questionTemplates, staticQuestions);
        const veryEasy = questions.filter(q => q.difficulty === 'VERY_EASY');
        const easy = questions.filter(q => q.difficulty === 'EASY');
        
        // Phase 1: All Very Easy
        setQuizQueue([...veryEasy, ...easy]);
        setChallengePhase('WARM_UP_VERY_EASY'); // Logic will pop very easy first
        
        // Initially show all labels
        setRevealedLabels(new Set(config.map(m => m.id)));

        // Pop first
        const first = veryEasy.length > 0 ? veryEasy[0] : (easy.length > 0 ? easy[0] : null);
        
        if (first) {
            setQuizQueue(prev => prev.slice(1));
            setCurrentQuiz(first);
            setFeedback({ msg: first.text, type: 'info' });
        } else {
            setFeedback({ msg: "沒有足夠的關係來建立問題！請先連結成員。", type: 'error' });
        }
    }
  };

  const getQuestionText = (mode: GameMode, targetId: string) => {
    if (mode === 'CHALLENGE') return currentQuiz?.text || '';
    const member = config.find(m => m.id === targetId);
    if (!member) return '';
    const name = getName(targetId);
    let msg = member.teachingMessage || '這是「{name}」！請點擊{name}的照片。';
    return msg.split('{name}').join(name);
  };

  const advanceChallenge = () => {
      if (quizQueue.length > 0) {
          const next = quizQueue[0];
          setQuizQueue(prev => prev.slice(1));
          setCurrentQuiz(next);
          setFeedback({ msg: next.text, type: 'info' });
      } else {
          if (challengePhase !== 'FINAL_BLITZ') {
              setChallengePhase('FINAL_BLITZ');
              setFeedback({ msg: "太棒了！現在進入終極挑戰！標籤消失了！", type: 'success' });
              
              setRevealedLabels(new Set()); 
              
              const questions = generateQuestions(config, customNames, questionTemplates, staticQuestions);
              const shuffled = questions.sort(() => Math.random() - 0.5);
              
              const questionsWithOptions = shuffled.map(q => {
                  const otherIds = config.map(m => m.id).filter(id => id !== q.targetMemberId);
                  const randomOthers = otherIds.sort(() => Math.random() - 0.5).slice(0, 3);
                  const options = [...randomOthers, q.targetMemberId].sort(() => Math.random() - 0.5);
                  return { ...q, options };
              });

              setQuizQueue(questionsWithOptions);
              
              setTimeout(() => {
                  if (questionsWithOptions.length > 0) {
                      const first = questionsWithOptions[0];
                      setQuizQueue(prev => prev.slice(1));
                      setCurrentQuiz(first);
                      setFeedback({ msg: first.text, type: 'info' });
                  } else {
                      setFeedback({ msg: "恭喜你！全部都完成了！ 🏆", type: 'success' });
                      setCurrentQuiz(null);
                  }
              }, 2000);
          } else {
              setFeedback({ msg: "恭喜你！你是家庭樹專家！ 🏆", type: 'success' });
              setCurrentQuiz(null);
              setRevealedLabels(new Set(config.map(m => m.id)));
          }
      }
  };

  const handleSlotClick = (clickedMemberId: string) => {
    if (isDecorMode) { handleSlotInteraction(clickedMemberId); return; }
    if (gameMode === 'BUILD') return;
    
    // Teaching Mode
    if (gameMode === 'TEACHING') {
        if (!currentQuestionId) return;
        if (clickedMemberId === currentQuestionId) {
            playPopSound();
            setFeedback({ msg: "答對了！好棒喔！ 🎉", type: 'success' });
            setCorrectAnswers(prev => [...prev, currentQuestionId]);
            setWrongAnswers([]);
            setTimeout(() => {
                const currentIndex = teachingSequence.indexOf(currentQuestionId);
                if (currentIndex < teachingSequence.length - 1) {
                    const nextId = teachingSequence[currentIndex + 1];
                    setCurrentQuestionId(nextId);
                    setFeedback({ msg: getQuestionText('TEACHING', nextId), type: 'info' });
                } else {
                    setFeedback({ msg: "恭喜你！全部都完成了！ 🏆", type: 'success' });
                    setCurrentQuestionId(null);
                }
            }, 1500);
        } else {
            setWrongAnswers(prev => [...prev, clickedMemberId]);
            setFeedback({ msg: "哎呀，不是這位喔，再試試看！", type: 'error' });
        }
        return;
    }

    // Challenge Mode (Warm Up Phase) - Click interaction
    if (gameMode === 'CHALLENGE' && challengePhase !== 'FINAL_BLITZ') {
        if (!currentQuiz) return;
        if (clickedMemberId === currentQuiz.targetMemberId) {
            playPopSound();
            setFeedback({ msg: "答對了！好棒喔！ 🎉", type: 'success' });
            setCorrectAnswers(prev => [...prev, currentQuiz.targetMemberId]); 
            setWrongAnswers([]);
            setTimeout(() => {
                setCorrectAnswers([]); 
                advanceChallenge();
            }, 1000);
        } else {
            setWrongAnswers(prev => [...prev, clickedMemberId]);
            setFeedback({ msg: "哎呀，不是這位喔，再試試看！", type: 'error' });
        }
    }
  };

  const handleOptionClick = (selectedId: string) => {
      if (!currentQuiz) return;
      if (selectedId === currentQuiz.targetMemberId) {
          playPopSound();
          setFeedback({ msg: "答對了！ 🎉", type: 'success' });
          setRevealedLabels(prev => new Set(prev).add(currentQuiz.targetMemberId));
          setCorrectAnswers([currentQuiz.targetMemberId]); 
          setTimeout(() => {
              setCorrectAnswers([]);
              advanceChallenge();
          }, 1000);
      } else {
          setFeedback({ msg: "再想一想喔...", type: 'error' });
      }
  };

  const handleDrop = (slotId: string, memberId: string) => {
      if (gameMode !== 'BUILD') return;
      setPlacedMembers(prev => ({ ...prev, [memberId]: true }));
      playPopSound();
  };

  const playPopSound = () => {
      const audio = new Audio('https://codeskulptor-demos.commondatastorage.googleapis.com/pang/pop.mp3'); 
      audio.play().catch(() => {});
  };

  const toggleDecorMode = () => {
      setIsDecorMode(!isDecorMode); setSelectedNodeId(null);
      if (!isDecorMode) { setGameMode('BUILD'); }
  };

  return (
    <div className="min-h-screen bg-sky-100 text-gray-800 font-sans selection:bg-pink-200 overflow-x-hidden flex flex-col">
      
      <SettingsModal 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)}
        members={config}
        customNames={customNames}
        onSaveConfig={handleSaveConfig}
        onGenerate={handleGenerateImage}
        onSetImageDirectly={handleSetImageDirectly}
        memberImages={generatedImages}
        isGenerating={genStatus}
        questionTemplates={questionTemplates}
        staticQuestions={staticQuestions}
        onExport={handleExport}
        onImport={handleImport}
      />

      <ConfirmDialog 
        isOpen={confirmState.isOpen}
        title={confirmState.title}
        message={confirmState.message}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmState(prev => ({ ...prev, isOpen: false }))}
      />

      {/* Header */}
      <header className="bg-white/80 backdrop-blur shadow-sm sticky top-0 z-50 shrink-0 h-14 md:h-16 flex items-center">
        <div className="max-w-6xl w-full mx-auto px-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-pink-400 to-rose-500 text-white p-2 rounded-xl shadow-md">
                <Trophy className="w-5 h-5" />
            </div>
            <h1 className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-600 to-purple-600 tracking-tight">
              小小家庭樹
            </h1>
          </div>
          
          <div className="flex gap-2">
             <button onClick={toggleDecorMode} className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors border ${isDecorMode ? 'bg-amber-100 border-amber-400 text-amber-800' : 'bg-gray-100 border-transparent text-gray-600 hover:bg-gray-200'}`}>
                <Move className="w-4 h-4" /> <span className="hidden md:inline">裝飾模式</span>
             </button>
             <button onClick={() => setShowSettings(true)} className="hidden md:flex items-center gap-1 px-3 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200">
              <Settings className="w-4 h-4" /> 家長設定
            </button>
            <div className="h-8 w-px bg-gray-300 mx-1 hidden md:block"></div>
            <button onClick={handleResetGameRequest} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors">
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-2 py-4 flex flex-col gap-4 overflow-hidden h-[calc(100vh-64px)]">
        
        {/* Mode Switcher */}
        {!isDecorMode && (
        <div className="flex justify-center gap-2 md:gap-4 z-40 transition-opacity shrink-0">
           <button onClick={() => startMode('TEACHING')} className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold shadow-sm transition-all ${gameMode === 'TEACHING' ? 'bg-green-500 text-white scale-105 ring-2 ring-green-200' : 'bg-white text-gray-600 hover:bg-green-50'}`}>
             <BookOpen className="w-4 h-4" /> 教學模式
           </button>
           <button onClick={() => startMode('CHALLENGE')} className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold shadow-sm transition-all ${gameMode === 'CHALLENGE' ? 'bg-purple-500 text-white scale-105 ring-2 ring-purple-200' : 'bg-white text-gray-600 hover:bg-purple-50'}`}>
             <BrainCircuit className="w-4 h-4" /> 挑戰模式
           </button>
        </div>
        )}

        {/* Decor Mode Toolbar */}
        {isDecorMode && (
            <div className="flex justify-center gap-2 z-40 bg-amber-100 p-2 rounded-lg mx-auto border border-amber-200 shadow-sm animate-fade-in flex-wrap items-center shrink-0">
                <span className="text-amber-800 font-bold flex items-center gap-2 px-2 text-sm">
                    <Move className="w-4 h-4"/> 1. 拖曳成員
                </span>
                <div className="h-4 w-px bg-amber-300 mx-1"></div>
                <span className="text-amber-800 font-bold flex items-center gap-2 px-2 text-sm">
                    <LinkIcon className="w-4 h-4"/> 2. 點擊兩人以連結伴侶
                </span>
                <div className="h-4 w-px bg-amber-300 mx-1"></div>
                <button onClick={() => handleAddMember([])} className="bg-white hover:bg-amber-50 text-amber-800 px-3 py-1 rounded border border-amber-300 flex items-center gap-1 text-sm font-bold shadow-sm">
                    <Plus className="w-4 h-4"/> 新增成員
                </button>
            </div>
        )}

        {/* Game Area */}
        <div className="flex-1 relative bg-white/40 rounded-3xl shadow-xl border-4 border-amber-900/10 overflow-hidden flex flex-col">
            
            <TreeBackground />

            <FamilyConnections 
                config={config} 
                isDecorMode={isDecorMode} 
                onLineDragStart={handleLineDragStart}
                onUnlinkCouple={handleUnlinkCouple}
                onAddChildToCouple={handleAddMember}
            />

            {toast && (<div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-black/70 text-white px-4 py-2 rounded-full text-sm font-bold animate-fade-in pointer-events-none">{toast}</div>)}

            {/* Questions / Feedback Overlay */}
            {!isDecorMode && gameMode !== 'BUILD' && feedback && (
               <div className="absolute top-16 md:top-4 left-0 right-0 z-30 flex flex-col items-center px-4 pointer-events-none gap-2">
                  <div className={`
                    pointer-events-auto
                    max-w-lg w-full px-6 py-4 rounded-2xl shadow-xl border-4 text-center transform transition-all duration-300
                    ${feedback.type === 'success' ? 'bg-green-100 border-green-400 text-green-800 scale-110' : ''}
                    ${feedback.type === 'error' ? 'bg-red-100 border-red-400 text-red-800 animate-shake' : ''}
                    ${feedback.type === 'info' ? 'bg-white border-blue-400 text-blue-900' : ''}
                  `}>
                     <h3 className="text-xl md:text-2xl font-bold">{feedback.msg}</h3>
                  </div>

                  {/* Multiple Choice Options for Final Blitz */}
                  {gameMode === 'CHALLENGE' && challengePhase === 'FINAL_BLITZ' && currentQuiz?.options && (
                      <div className="pointer-events-auto grid grid-cols-2 gap-2 mt-4 animate-fade-in">
                          {currentQuiz.options.map(optId => (
                              <button
                                key={optId}
                                onClick={() => handleOptionClick(optId)}
                                className="px-6 py-3 bg-white border-2 border-indigo-200 text-indigo-900 rounded-xl font-bold shadow-md hover:bg-indigo-50 hover:scale-105 active:scale-95 transition-all"
                              >
                                  {getName(optId)}
                              </button>
                          ))}
                      </div>
                  )}
               </div>
            )}

            {/* Slots Layer */}
            <div 
                ref={containerRef}
                className={`absolute inset-0 z-20 ${isDecorMode ? 'cursor-move' : ''}`}
                onPointerMove={handleContainerPointerMove}
                onPointerUp={handleContainerPointerUp}
                onPointerLeave={handleContainerPointerUp}
            >
               {config.map(member => (
                   <div 
                    key={member.id}
                    style={{ 
                        left: `${member.x}%`, 
                        top: `${member.y}%`,
                        position: 'absolute',
                        transform: 'translate(-50%, -50%)', 
                        touchAction: 'none'
                    }}
                    onPointerDown={(e) => handleNodePointerDown(e, member)}
                    className={isDecorMode ? "transition-none" : "transition-all duration-500 ease-out"}
                   >
                       {isDecorMode && selectedNodeId === member.id && (<div className="absolute inset-[-8px] border-4 border-blue-400 rounded-full animate-pulse pointer-events-none"></div>)}

                       {isDecorMode && (
                           <>
                             <button onClick={(e) => handleDeleteMember(e, member.id)} className="absolute -top-3 -right-3 z-30 bg-red-500 text-white rounded-full p-1 shadow-md hover:scale-110 hover:bg-red-600 transition-transform"><XCircle size={16} /></button>
                             {!member.spouse && (<button onClick={(e) => {e.stopPropagation(); handleAddMember([member.id]);}} className="absolute -bottom-10 left-1/2 -translate-x-1/2 z-30 bg-green-500 text-white rounded-full p-1 shadow-md hover:scale-110 hover:bg-green-600 transition-transform flex items-center gap-1 px-2 text-xs"><Plus size={12} /> 子女</button>)}
                           </>
                       )}
                       
                       <Slot id={member.slotId} memberId={member.id} />
                   </div>
               ))}
            </div>
        </div>

        {/* Draggable Members Dock (Build Mode) */}
        {!isDecorMode && gameMode === 'BUILD' && (
            <div className="h-32 md:h-40 bg-white/60 backdrop-blur-sm rounded-2xl border-2 border-white/50 shadow-lg p-2 flex items-center gap-2 overflow-x-auto shrink-0 z-40">
                {config.map(member => (
                    <DraggableMember 
                        key={member.id}
                        id={member.id}
                        name={getName(member.id)}
                        imageUrl={generatedImages[member.id]}
                        isPlaced={!!placedMembers[member.id]}
                        onGenerateImage={(id) => handleGenerateImage(id)}
                        isGenerating={genStatus[member.id] === 'loading'}
                    />
                ))}
            </div>
        )}

      </main>

      <style>{`
        @keyframes shake { 0%, 100% { transform: translateX(0); } 25% { transform: translateX(-5px); } 75% { transform: translateX(5px); } }
        .animate-shake { animation: shake 0.4s ease-in-out; }
        @keyframes attention { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.15); box-shadow: 0 0 15px rgba(251, 191, 36, 0.6); } }
        .animate-attention { animation: attention 1.5s infinite ease-in-out; }
        .animate-fade-in { animation: fadeIn 0.3s ease-out forwards; }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );

  function Slot({ id, memberId }: { id: string, memberId: string }) {
    const isPlaced = placedMembers[memberId];
    const imageToShow = isPlaced ? generatedImages[memberId] : undefined;
    
    // Highlight logic
    let shouldHighlight = false;
    if (gameMode === 'TEACHING' && currentQuestionId === memberId) shouldHighlight = true;
    
    // Label Logic for Challenge Final
    const isLabelHidden = gameMode === 'CHALLENGE' && challengePhase === 'FINAL_BLITZ' && !revealedLabels.has(memberId);

    const modeForSlot = isDecorMode ? 'BUILD' : gameMode;

    return (
        <DropSlot 
            slotId={id}
            label={getName(memberId)}
            accepts={memberId}
            isOccupiedBy={imageToShow ? memberId : null}
            onDrop={handleDrop}
            imageUrl={imageToShow}
            gameMode={modeForSlot}
            onClick={handleSlotClick}
            isActive={shouldHighlight}
            isCorrect={correctAnswers.includes(memberId)}
            isWrong={wrongAnswers.includes(memberId)}
            isLabelHidden={isLabelHidden}
        />
    );
  }
};

export default App;