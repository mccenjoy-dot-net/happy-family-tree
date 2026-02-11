import React, { useState, useEffect, useRef } from 'react';
import { DEFAULT_FAMILY_TREE_CONFIG, DEFAULT_TEACHING_SEQUENCE } from './constants';
import { DropSlot } from './components/DropSlot';
import { TreeBackground } from './components/TreeBackground';
import { SettingsModal } from './components/SettingsModal';
import { FamilyConnections } from './components/FamilyConnections';
import { ConfirmDialog } from './components/ConfirmDialog';
import { generateFamilyMemberImage } from './services/geminiService';
import { exportDataToZip, importDataFromZip } from './services/dataManager';
import { RefreshCw, Trophy, Settings, BookOpen, BrainCircuit, Play, Move, Plus, Link as LinkIcon, XCircle, Trash2 } from 'lucide-react';
import { FamilyMemberConfig, ImageGenerationStatus, GameMode } from './types';

const App: React.FC = () => {
  // Config State
  const [config, setConfig] = useState<FamilyMemberConfig[]>(DEFAULT_FAMILY_TREE_CONFIG);
  const [teachingSequence, setTeachingSequence] = useState<string[]>(DEFAULT_TEACHING_SEQUENCE);
  
  // Game Data State
  const [generatedImages, setGeneratedImages] = useState<Record<string, string>>({});
  const [customNames, setCustomNames] = useState<Record<string, string>>({});
  const [genStatus, setGenStatus] = useState<ImageGenerationStatus>({});
  
  // Game Mode State
  const [gameMode, setGameMode] = useState<GameMode>('BUILD'); // Internal state: BUILD serves as "View/Setup" now
  const [isDecorMode, setIsDecorMode] = useState(false); // Decor / Layout Mode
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

  // Quiz State
  const [currentQuestionId, setCurrentQuestionId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{msg: string, type: 'success' | 'error' | 'info'} | null>(null);
  const [wrongAnswers, setWrongAnswers] = useState<string[]>([]);
  const [correctAnswers, setCorrectAnswers] = useState<string[]>([]);

  // Dragging Logic
  const draggingNode = useRef<{id: string, startX: number, startY: number, initialLeft: number, initialTop: number} | null>(null);
  const draggingLine = useRef<{parentId: string, startY: number, initialYPct: number} | null>(null);
  const isDraggingRef = useRef(false); 
  const containerRef = useRef<HTMLDivElement>(null);

  // --- Persistence & Initialization ---
  
  useEffect(() => {
    try {
        const savedImages = localStorage.getItem('family_tree_images');
        if (savedImages) setGeneratedImages(JSON.parse(savedImages));

        const savedNames = localStorage.getItem('family_tree_names');
        if (savedNames) setCustomNames(JSON.parse(savedNames));

        const savedConfig = localStorage.getItem('family_tree_config');
        if (savedConfig) {
            setConfig(JSON.parse(savedConfig));
        } else {
            // Initial load: Backfill spouse info based on shared parents
            // This ensures default config or old saves work with new couple logic
            setConfig(prev => {
                const newConfig = [...prev];
                // Find members who share the exact same parents (siblings) -> No, we want parents.
                // We want to find members who ARE listed as parents together.
                
                const coupleMap = new Map<string, string>(); // A -> B
                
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
    } catch (e) {
        console.error("Failed to load from local storage", e);
    }
  }, []);

  // Save changes
  useEffect(() => {
    if (Object.keys(generatedImages).length > 0) {
      localStorage.setItem('family_tree_images', JSON.stringify(generatedImages));
    }
  }, [generatedImages]);

  useEffect(() => {
     localStorage.setItem('family_tree_names', JSON.stringify(customNames));
  }, [customNames]);

  useEffect(() => {
     localStorage.setItem('family_tree_config', JSON.stringify(config));
  }, [config]);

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
    
    draggingNode.current = {
        id: member.id,
        startX: e.clientX,
        startY: e.clientY,
        initialLeft: member.x,
        initialTop: member.y
    };
    isDraggingRef.current = false; // Reset drag flag
  };

  const handleLineDragStart = (e: React.PointerEvent, parentId: string, startY: number, currentYPct: number) => {
      if (!isDecorMode) return;
      e.preventDefault();
      draggingLine.current = {
          parentId,
          startY,
          initialYPct: currentYPct
      };
      isDraggingRef.current = false;
  };
  
  const handleSlotInteraction = (memberId: string) => {
    if (!isDecorMode) return;

    // Check if we just finished a drag
    if (isDraggingRef.current) {
        setSelectedNodeId(memberId);
        isDraggingRef.current = false; 
        return;
    }

    // Selection & Linking Logic
    if (!selectedNodeId) {
        // Nothing selected -> Select this
        setSelectedNodeId(memberId);
        return;
    }

    if (selectedNodeId === memberId) {
        // Clicking same node -> Deselect
        setSelectedNodeId(null);
        return;
    }

    // If we have a selected node and clicked a DIFFERENT node -> Link as Spouse
    const member1 = config.find(m => m.id === selectedNodeId);
    const member2 = config.find(m => m.id === memberId);

    if (member1 && member2) {
        // Toggle spouse relationship
        if (member1.spouse === member2.id) {
            // Already spouses -> Do nothing (use button to unlink)
             setSelectedNodeId(memberId); // Just switch selection
        } else {
            // Link them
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
                setSelectedNodeId(null); // Clear selection after action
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

      // Handle Node Dragging
      if (draggingNode.current) {
          isDraggingRef.current = true;
          
          const { startX, startY, initialLeft, initialTop } = draggingNode.current;
          
          const deltaXPixels = e.clientX - startX;
          const deltaYPixels = e.clientY - startY;

          const deltaXPercent = (deltaXPixels / rect.width) * 100;
          const deltaYPercent = (deltaYPixels / rect.height) * 100;

          const newX = Math.min(Math.max(initialLeft + deltaXPercent, 0), 100);
          const newY = Math.min(Math.max(initialTop + deltaYPercent, 0), 100);

          setConfig(prev => prev.map(m => 
              m.id === draggingNode.current?.id ? { ...m, x: newX, y: newY } : m
          ));
      }

      // Handle Line Dragging
      if (draggingLine.current) {
          isDraggingRef.current = true;
          
          const { startY, initialYPct } = draggingLine.current;
          const deltaYPixels = e.clientY - startY;
          const deltaYPercent = (deltaYPixels / rect.height) * 100;
          
          const newY = Math.min(Math.max(initialYPct + deltaYPercent, 0), 100);

          setConfig(prev => prev.map(m => 
            m.id === draggingLine.current?.parentId ? { ...m, childrenConnectionY: newY } : m
          ));
      }
  };

  const handleContainerPointerUp = () => {
      draggingNode.current = null;
      draggingLine.current = null;
  };

  const handleAddMember = (parents: string[] = []) => {
      const id = `member_${Date.now()}`;
      
      // Calculate position based on parents
      let startX = 50;
      let startY = 50;
      
      if (parents.length > 0) {
          const parentObjs = config.filter(m => parents.includes(m.id));
          if (parentObjs.length > 0) {
            const avgX = parentObjs.reduce((sum, p) => sum + p.x, 0) / parentObjs.length;
            const maxY = Math.max(...parentObjs.map(p => p.y));
            startX = avgX;
            startY = maxY + 25; // 25% below parents
            
            // Boundary checks
            startY = Math.min(startY, 90);
          }
      }

      const newMember: FamilyMemberConfig = {
          id: id,
          defaultName: '新成員',
          relationshipDescription: '這位是誰？',
          teachingMessage: '這是「{name}」',
          slotId: `slot_${id}`,
          prompt: 'Cute cartoon avatar, asian, friendly, vector art style, white background',
          x: startX,
          y: startY,
          parents: parents
      };
      
      setConfig(prev => [...prev, newMember]);
      setTeachingSequence(prev => [...prev, id]);
      if (isDecorMode) setSelectedNodeId(id);
  };
  
  const handleDeleteMember = (e: React.MouseEvent, id: string) => {
      e.stopPropagation();
      setConfirmState({
          isOpen: true,
          type: 'DELETE_MEMBER',
          data: { id },
          title: '刪除成員',
          message: `確定要刪除這位成員 (${getName(id)}) 嗎？`
      });
  };

  const handleConfirmAction = () => {
    if (confirmState.type === 'DELETE_MEMBER') {
        const { id } = confirmState.data;
        setSelectedNodeId(null); // Clear selection

        setConfig(prev => {
            // 1. Remove member
            const filtered = prev.filter(m => m.id !== id);
            
            // 2. Clean references
            return filtered.map(m => ({
                ...m,
                parents: m.parents ? m.parents.filter(pid => pid !== id) : [],
                spouse: m.spouse === id ? undefined : m.spouse
            }));
        });

        setTeachingSequence(prev => prev.filter(mid => mid !== id));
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
        setGameMode('BUILD');
        setCorrectAnswers([]);
        setFeedback(null);
        setCurrentQuestionId(null);
    }

    // Close dialog
    setConfirmState(prev => ({ ...prev, isOpen: false }));
  };

  // --- Image Generation & Handling ---

  const handleGenerateImage = async (memberId: string, customPromptOverride?: string, refImage?: string) => {
    const member = config.find(m => m.id === memberId);
    if (!member) return;

    setGenStatus(prev => ({ ...prev, [memberId]: 'loading' }));
    
    // Use override prompt if provided, otherwise use config prompt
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

  const handleSetImageDirectly = (memberId: string, base64: string) => {
      setGeneratedImages(prev => ({ ...prev, [memberId]: base64 }));
  };

  const handleResetGameRequest = () => {
    setConfirmState({
        isOpen: true,
        type: 'RESET_GAME',
        data: null,
        title: '重置遊戲',
        message: "確定要重置遊戲進度嗎？(圖片會保留)"
    });
  };

  // --- Import / Export ---
  
  const handleExport = () => {
      exportDataToZip(config, customNames, teachingSequence, generatedImages);
  };

  const handleImport = async (file: File) => {
      try {
          const data = await importDataFromZip(file);
          if (confirm("Import successful! This will overwrite current data. Continue?")) {
              setConfig(data.config);
              setCustomNames(data.customNames);
              setTeachingSequence(data.teachingSequence);
              setGeneratedImages(data.images);
              setCorrectAnswers([]);
              setWrongAnswers([]);
              alert("Data restored!");
          }
      } catch (e) {
          alert("Import failed. Please check the file format.");
      }
  };

  const handleSaveConfig = (updatedMembers: FamilyMemberConfig[], updatedNames: Record<string, string>) => {
      setConfig(updatedMembers);
      setCustomNames(updatedNames);
  };

  // --- Quiz Logic ---

  const startMode = (mode: GameMode) => {
    if (isDecorMode) setIsDecorMode(false); // Exit decor mode if starting game
    setGameMode(mode);
    setCorrectAnswers([]);
    setWrongAnswers([]);
    setFeedback(null);
    
    if (mode === 'BUILD') {
      setCurrentQuestionId(null);
    } else {
      // Start with the first question
      const firstId = teachingSequence[0];
      setCurrentQuestionId(firstId);
      setFeedback({ msg: getQuestionText(mode, firstId), type: 'info' });
    }
  };

  const getQuestionText = (mode: GameMode, targetId: string) => {
    const member = config.find(m => m.id === targetId);
    if (!member) return '';
    const name = getName(targetId);

    if (mode === 'TEACHING') {
      let msg = member.teachingMessage || '這是「{name}」！請點擊{name}的照片。';
      return msg.split('{name}').join(name);
    } else {
      return member.relationshipDescription || `誰是${name}？`;
    }
  };

  const handleSlotClick = (clickedMemberId: string) => {
    // Determine context: Decor or Quiz
    if (isDecorMode) {
        handleSlotInteraction(clickedMemberId);
        return;
    }

    if (gameMode === 'BUILD' || !currentQuestionId) return;

    if (clickedMemberId === currentQuestionId) {
      // Correct!
      const audio = new Audio('https://codeskulptor-demos.commondatastorage.googleapis.com/pang/pop.mp3'); 
      audio.play().catch(() => {});
      
      setFeedback({ msg: "答對了！好棒喔！ 🎉", type: 'success' });
      setCorrectAnswers(prev => [...prev, currentQuestionId]);
      setWrongAnswers([]);
      
      // Next question delay
      setTimeout(() => {
        const currentIndex = teachingSequence.indexOf(currentQuestionId);
        if (currentIndex < teachingSequence.length - 1) {
          const nextId = teachingSequence[currentIndex + 1];
          setCurrentQuestionId(nextId);
          setFeedback({ msg: getQuestionText(gameMode, nextId), type: 'info' });
        } else {
          setFeedback({ msg: "恭喜你！全部都完成了！ 🏆", type: 'success' });
          setCurrentQuestionId(null);
        }
      }, 1500);

    } else {
      // Wrong
      setWrongAnswers(prev => [...prev, clickedMemberId]);
      setFeedback({ msg: "哎呀，不是這位喔，再試試看！", type: 'error' });
    }
  };

  const handleDrop = (slotId: string, memberId: string) => {
    console.log(`Dropped ${memberId} into ${slotId}`);
  };

  const toggleDecorMode = () => {
      setIsDecorMode(!isDecorMode);
      setSelectedNodeId(null);
      if (!isDecorMode) {
          setGameMode('BUILD'); // Ensure we are in build/view mode underlying
      }
  };

  return (
    <div className="min-h-screen bg-sky-100 text-gray-800 font-sans selection:bg-pink-200 overflow-x-hidden">
      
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
      <header className="bg-white/80 backdrop-blur shadow-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="bg-gradient-to-br from-pink-400 to-rose-500 text-white p-2 rounded-xl shadow-md">
                <Trophy className="w-5 h-5" />
            </div>
            <h1 className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-600 to-purple-600 tracking-tight">
              小小家庭樹
            </h1>
          </div>
          
          <div className="flex gap-2">
             <button 
               onClick={toggleDecorMode}
               className={`flex items-center gap-1 px-3 py-2 rounded-lg transition-colors border ${isDecorMode ? 'bg-amber-100 border-amber-400 text-amber-800' : 'bg-gray-100 border-transparent text-gray-600 hover:bg-gray-200'}`}
             >
                <Move className="w-4 h-4" /> 
                <span className="hidden md:inline">裝飾模式 (Decor)</span>
             </button>
             <button 
              onClick={() => setShowSettings(true)}
              className="hidden md:flex items-center gap-1 px-3 py-2 text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              <Settings className="w-4 h-4" /> 家長設定
            </button>
            <div className="h-8 w-px bg-gray-300 mx-1 hidden md:block"></div>
            <button 
              onClick={handleResetGameRequest}
              className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
            >
              <RefreshCw className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-2 py-4 flex flex-col gap-4 h-[calc(100vh-80px)]">
        
        {/* Mode Switcher */}
        {!isDecorMode && (
        <div className="flex justify-center gap-2 md:gap-4 z-40 transition-opacity">
           <button 
             onClick={() => startMode('TEACHING')}
             className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold shadow-sm transition-all ${gameMode === 'TEACHING' ? 'bg-green-500 text-white scale-105 ring-2 ring-green-200' : 'bg-white text-gray-600 hover:bg-green-50'}`}
           >
             <BookOpen className="w-4 h-4" /> 教學模式
           </button>
           <button 
             onClick={() => startMode('CHALLENGE')}
             className={`flex items-center gap-2 px-4 py-2 rounded-full font-bold shadow-sm transition-all ${gameMode === 'CHALLENGE' ? 'bg-purple-500 text-white scale-105 ring-2 ring-purple-200' : 'bg-white text-gray-600 hover:bg-purple-50'}`}
           >
             <BrainCircuit className="w-4 h-4" /> 挑戰模式
           </button>
        </div>
        )}

        {/* Decor Mode Toolbar */}
        {isDecorMode && (
            <div className="flex justify-center gap-2 z-40 bg-amber-100 p-2 rounded-lg mx-auto border border-amber-200 shadow-sm animate-fade-in flex-wrap items-center">
                <span className="text-amber-800 font-bold flex items-center gap-2 px-2 text-sm">
                    <Move className="w-4 h-4"/> 1. 拖曳成員
                </span>
                <div className="h-4 w-px bg-amber-300 mx-1"></div>
                <span className="text-amber-800 font-bold flex items-center gap-2 px-2 text-sm">
                    <LinkIcon className="w-4 h-4"/> 2. 點擊兩人以連結伴侶
                </span>
                <div className="h-4 w-px bg-amber-300 mx-1"></div>
                
                <button 
                  onClick={() => handleAddMember([])}
                  className="bg-white hover:bg-amber-50 text-amber-800 px-3 py-1 rounded border border-amber-300 flex items-center gap-1 text-sm font-bold shadow-sm"
                >
                    <Plus className="w-4 h-4"/> 新增成員
                </button>
            </div>
        )}

        {/* Game Area */}
        <div className="flex-1 relative bg-white/40 rounded-3xl shadow-xl border-4 border-amber-900/10 overflow-hidden flex flex-col">
            
            {/* 1. Tree Background (Bottom Layer) */}
            <TreeBackground />

            {/* 2. Connection Lines (Middle Layer) */}
            <FamilyConnections 
                config={config} 
                isDecorMode={isDecorMode} 
                onLineDragStart={handleLineDragStart}
                onUnlinkCouple={handleUnlinkCouple}
                onAddChildToCouple={handleAddMember}
            />

            {/* Toast Feedback */}
            {toast && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-black/70 text-white px-4 py-2 rounded-full text-sm font-bold animate-fade-in pointer-events-none">
                    {toast}
                </div>
            )}

            {/* Questions / Feedback Overlay (Top) */}
            {!isDecorMode && gameMode !== 'BUILD' && feedback && (
               <div className="absolute top-16 md:top-4 left-0 right-0 z-30 flex justify-center px-4 pointer-events-none">
                  <div className={`
                    pointer-events-auto
                    max-w-lg w-full px-6 py-4 rounded-2xl shadow-xl border-4 text-center transform transition-all duration-300
                    ${feedback.type === 'success' ? 'bg-green-100 border-green-400 text-green-800 scale-110' : ''}
                    ${feedback.type === 'error' ? 'bg-red-100 border-red-400 text-red-800 animate-shake' : ''}
                    ${feedback.type === 'info' ? 'bg-white border-blue-400 text-blue-900' : ''}
                  `}>
                     <h3 className="text-xl md:text-2xl font-bold">{feedback.msg}</h3>
                  </div>
               </div>
            )}

            {/* 3. Slots / Avatars Layer (Dynamic Layout) */}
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
                       {isDecorMode && selectedNodeId === member.id && (
                           <>
                               {/* Selection Ring */}
                               <div className="absolute inset-[-8px] border-4 border-blue-400 rounded-full animate-pulse pointer-events-none"></div>
                           </>
                       )}

                       {/* Decor Mode Action Buttons (Overlay) */}
                       {isDecorMode && (
                           <>
                             {/* Delete Button (Top Right) */}
                             <button
                               onClick={(e) => handleDeleteMember(e, member.id)}
                               className="absolute -top-3 -right-3 z-30 bg-red-500 text-white rounded-full p-1 shadow-md hover:scale-110 hover:bg-red-600 transition-transform"
                               title="刪除"
                             >
                               <XCircle size={16} />
                             </button>

                             {/* Add Child Button (Bottom - Only if Single Parent) */}
                             {!member.spouse && (
                                 <button
                                     onClick={(e) => {
                                         e.stopPropagation();
                                         handleAddMember([member.id]);
                                     }}
                                     className="absolute -bottom-10 left-1/2 -translate-x-1/2 z-30 bg-green-500 text-white rounded-full p-1 shadow-md hover:scale-110 hover:bg-green-600 transition-transform flex items-center gap-1 px-2 text-xs"
                                     title="新增子女 (Single)"
                                 >
                                     <Plus size={12} /> 子女
                                 </button>
                             )}
                           </>
                       )}
                       
                       <Slot id={member.slotId} memberId={member.id} />
                   </div>
               ))}
            </div>
        </div>
      </main>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }

        @keyframes attention {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.15); box-shadow: 0 0 15px rgba(251, 191, 36, 0.6); }
        }
        .animate-attention {
          animation: attention 1.5s infinite ease-in-out;
        }
        
        .animate-fade-in {
            animation: fadeIn 0.3s ease-out forwards;
        }
        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );

  function Slot({ id, memberId }: { id: string, memberId: string }) {
    // Show image if available
    const imageToShow = generatedImages[memberId];

    // Highlight logic: Only in TEACHING mode and if it's the current target
    const isTarget = currentQuestionId === memberId;
    const shouldHighlight = gameMode === 'TEACHING' && isTarget;

    // In Decor mode, pass gameMode as BUILD but utilize onclick to selection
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
        />
    );
  }
};

export default App;