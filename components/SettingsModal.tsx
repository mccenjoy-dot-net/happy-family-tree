import React, { useState, useRef } from 'react';
import { X, Save, Upload, Wand2, Image as ImageIcon, Download, FileJson, MessageCircleQuestion, Plus, Trash2, ListChecks } from 'lucide-react';
import { FamilyMemberConfig, QuestionTemplate, StaticQuestion } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: FamilyMemberConfig[];
  customNames: Record<string, string>;
  onSaveConfig: (
      updatedMembers: FamilyMemberConfig[], 
      customNames: Record<string, string>, 
      updatedTemplates?: QuestionTemplate[],
      updatedStaticQuestions?: StaticQuestion[]
  ) => void;
  
  // Image handling
  onGenerate: (id: string, prompt: string, refImage?: string) => Promise<void>;
  onSetImageDirectly: (id: string, base64: string) => void;
  memberImages: Record<string, string>;
  isGenerating: Record<string, string>; // loading status

  // Question Templates
  questionTemplates?: QuestionTemplate[];
  staticQuestions?: StaticQuestion[];

  // Export/Import
  onExport: () => void;
  onImport: (file: File) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  members,
  customNames,
  onSaveConfig,
  onGenerate,
  onSetImageDirectly,
  memberImages,
  isGenerating,
  questionTemplates = [],
  staticQuestions = [],
  onExport,
  onImport
}) => {
  // Tabs: 'members' | 'questions' | 'static'
  const [mainTab, setMainTab] = useState<'members' | 'questions' | 'static'>('members');
  
  const [activeMemberId, setActiveMemberId] = useState<string>(members[0]?.id || '');
  const [localMembers, setLocalMembers] = useState<FamilyMemberConfig[]>(members);
  const [localNames, setLocalNames] = useState<Record<string, string>>(customNames);
  const [localTemplates, setLocalTemplates] = useState<QuestionTemplate[]>(questionTemplates);
  const [localStaticQuestions, setLocalStaticQuestions] = useState<StaticQuestion[]>(staticQuestions);
  
  // Staging for uploaded images before they are applied or used for generation
  const [uploadedRefImages, setUploadedRefImages] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setLocalMembers(members);
      setLocalNames(customNames);
      setLocalTemplates(questionTemplates);
      setLocalStaticQuestions(staticQuestions);
    }
  }, [isOpen, members, customNames, questionTemplates, staticQuestions]);

  if (!isOpen) return null;

  const activeMember = localMembers.find(m => m.id === activeMemberId);

  // Member handlers
  const handleNameChange = (val: string) => {
    setLocalNames(prev => ({ ...prev, [activeMemberId]: val }));
  };

  const handlePromptChange = (val: string) => {
    setLocalMembers(prev => prev.map(m => m.id === activeMemberId ? { ...m, prompt: val } : m));
  };
  
  const handleTeachingMessageChange = (val: string) => {
    setLocalMembers(prev => prev.map(m => m.id === activeMemberId ? { ...m, teachingMessage: val } : m));
  };

  // Dynamic Template handlers
  const handleTemplateChange = (id: string, field: 'template' | 'difficulty', value: string) => {
    setLocalTemplates(prev => prev.map(t => 
        t.id === id ? { ...t, [field]: value } : t
    ));
  };

  const handleAddTemplate = (ruleId: string, label: string) => {
      const newTemplate: QuestionTemplate = {
          id: `${ruleId}_${Date.now()}`,
          ruleId,
          label,
          template: '',
          difficulty: 'VERY_EASY' // Default
      };
      setLocalTemplates(prev => [...prev, newTemplate]);
  };

  const handleDeleteTemplate = (id: string) => {
      if (confirm('確定要刪除這道題目嗎？ (Are you sure you want to delete this question?)')) {
          setLocalTemplates(prev => prev.filter(t => t.id !== id));
      }
  };

  // Static Question Handlers
  const handleStaticQuestionChange = (id: string, val: string) => {
      setLocalStaticQuestions(prev => prev.map(sq => 
          sq.id === id ? { ...sq, text: val } : sq
      ));
  };

  const handleDeleteStaticQuestion = (id: string) => {
      if (confirm('確定要刪除這道基礎題目嗎？ (Delete basic question?)')) {
          setLocalStaticQuestions(prev => prev.filter(sq => sq.id !== id));
      }
  };

  const handleAddStaticQuestion = () => {
      const newSQ: StaticQuestion = {
          id: `sq_${Date.now()}`,
          targetMemberId: localMembers[0]?.id || 'me',
          text: '新的問題...'
      };
      setLocalStaticQuestions(prev => [...prev, newSQ]);
  };

  const handleStaticTargetChange = (id: string, newTargetId: string) => {
      setLocalStaticQuestions(prev => prev.map(sq => 
          sq.id === id ? { ...sq, targetMemberId: newTargetId } : sq
      ));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          setUploadedRefImages(prev => ({ ...prev, [activeMemberId]: evt.target!.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onSaveConfig(localMembers, localNames, localTemplates, localStaticQuestions);
    onClose();
  };

  const inputClass = "w-full p-2 bg-white text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder-gray-400";

  // Group templates by ruleId for display
  const groupedTemplates = localTemplates.reduce((acc, curr) => {
      if (!acc[curr.ruleId]) {
          acc[curr.ruleId] = { label: curr.label, templates: [] };
      }
      acc[curr.ruleId].templates.push(curr);
      return acc;
  }, {} as Record<string, { label: string, templates: QuestionTemplate[] }>);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 md:p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
             <h2 className="text-xl font-bold">家長設定中心 (Config Center)</h2>
             
             {/* Main Tabs */}
             <div className="flex bg-slate-800 rounded-lg p-1 gap-1 ml-4 overflow-x-auto no-scrollbar">
                 <button 
                    onClick={() => setMainTab('members')}
                    className={`px-3 py-1 rounded text-sm font-bold transition whitespace-nowrap ${mainTab === 'members' ? 'bg-indigo-500 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                 >
                    成員 (Members)
                 </button>
                 <button 
                    onClick={() => setMainTab('static')}
                    className={`px-3 py-1 rounded text-sm font-bold flex items-center gap-1 transition whitespace-nowrap ${mainTab === 'static' ? 'bg-indigo-500 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                 >
                    <ListChecks className="w-3 h-3" />
                    基礎題 (Basic Quiz)
                 </button>
                 <button 
                    onClick={() => setMainTab('questions')}
                    className={`px-3 py-1 rounded text-sm font-bold flex items-center gap-1 transition whitespace-nowrap ${mainTab === 'questions' ? 'bg-indigo-500 text-white shadow' : 'text-gray-400 hover:text-white'}`}
                 >
                    <MessageCircleQuestion className="w-3 h-3" />
                    進階規則 (Rules)
                 </button>
             </div>

             <div className="flex gap-2 ml-4">
               <button 
                  onClick={onExport}
                  className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs flex items-center gap-1 transition"
                  title="Export Config & Images"
               >
                 <Download className="w-3 h-3" /> Backup
               </button>
               <label className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs flex items-center gap-1 cursor-pointer transition">
                 <FileJson className="w-3 h-3" /> Restore
                 <input 
                   type="file" 
                   ref={importInputRef}
                   className="hidden" 
                   accept=".zip"
                   onChange={(e) => {
                     if(e.target.files?.[0]) onImport(e.target.files[0]);
                   }}
                 />
               </label>
             </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-700 rounded-full">
            <X className="w-6 h-6" />
          </button>
        </div>
        
        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          
          {mainTab === 'members' && (
              <>
                {/* Sidebar */}
                <div className="w-1/3 md:w-1/4 border-r border-gray-200 bg-gray-50 overflow-y-auto">
                    {localMembers.map(member => (
                    <button
                        key={member.id}
                        onClick={() => setActiveMemberId(member.id)}
                        className={`w-full text-left p-4 border-b border-gray-100 transition-colors flex items-center gap-3
                        ${activeMemberId === member.id ? 'bg-white border-l-4 border-l-indigo-600 shadow-sm' : 'hover:bg-gray-100'}
                        `}
                    >
                        <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden flex-shrink-0 border border-gray-300">
                            {(memberImages[member.id] || uploadedRefImages[member.id]) ? (
                                <img 
                                src={memberImages[member.id] || uploadedRefImages[member.id]} 
                                className="w-full h-full object-cover" 
                                />
                            ) : (
                                <span className="flex items-center justify-center h-full text-xs text-gray-500">?</span>
                            )}
                        </div>
                        <div>
                        <div className="font-bold text-gray-800">{localNames[member.id] || member.defaultName}</div>
                        <div className="text-xs text-gray-500 truncate w-24">{member.defaultName}</div>
                        </div>
                    </button>
                    ))}
                </div>

                {/* Content Area */}
                <div className="flex-1 p-6 overflow-y-auto bg-white">
                    {activeMember && (
                    <div className="space-y-8 max-w-2xl mx-auto">
                        
                        {/* Section: Basic Info */}
                        <div className="space-y-4">
                        <h3 className="text-lg font-bold text-gray-800 border-b pb-2">基本資訊 (Info)</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">顯示名稱 (Display Name)</label>
                                <input
                                type="text"
                                value={localNames[activeMember.id] || activeMember.defaultName}
                                onChange={(e) => handleNameChange(e.target.value)}
                                className={inputClass}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-600 mb-1">預設ID (System ID)</label>
                                <input disabled value={activeMember.id} className="w-full p-2 bg-gray-100 border border-gray-300 rounded-lg text-gray-500 cursor-not-allowed" />
                            </div>
                        </div>
                        
                        <div className="grid grid-cols-1 gap-4">
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">教學模式文字 (Teaching Message)</label>
                                    <input
                                    type="text"
                                    value={activeMember.teachingMessage || ""}
                                    onChange={(e) => handleTeachingMessageChange(e.target.value)}
                                    className={inputClass}
                                    placeholder="這是「{name}」！請點擊{name}的照片。"
                                    />
                                    <p className="text-xs text-gray-400 mt-1">Teaching mode: Use <code>{'{name}'}</code> as placeholder for the display name.</p>
                                </div>
                        </div>
                        </div>

                        {/* Section: Avatar Generation */}
                        <div className="space-y-4">
                        <h3 className="text-lg font-bold text-gray-800 border-b pb-2 flex items-center gap-2">
                            頭像設定 (Avatar)
                            {isGenerating[activeMember.id] === 'loading' && <span className="text-xs text-indigo-600 animate-pulse">Generating...</span>}
                        </h3>

                        <div className="flex gap-6">
                            {/* Current/Preview Image */}
                            <div className="w-32 h-32 md:w-48 md:h-48 bg-gray-100 rounded-xl border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden relative group shrink-0">
                                {uploadedRefImages[activeMember.id] ? (
                                    <>
                                    <img src={uploadedRefImages[activeMember.id]} className="w-full h-full object-cover opacity-80" />
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/30 text-white text-xs font-bold">Uploaded Preview</div>
                                    </>
                                ) : memberImages[activeMember.id] ? (
                                    <img src={memberImages[activeMember.id]} className="w-full h-full object-cover" />
                                ) : (
                                    <span className="text-gray-400">No Image</span>
                                )}
                            </div>

                            {/* Controls */}
                            <div className="flex-1 space-y-4">
                                {/* Prompt Input */}
                                <div>
                                    <label className="block text-sm font-medium text-gray-600 mb-1">AI Prompt</label>
                                    <textarea 
                                    rows={3}
                                    className={inputClass}
                                    value={activeMember.prompt}
                                    onChange={(e) => handlePromptChange(e.target.value)}
                                    />
                                </div>

                                {/* Upload */}
                                <div>
                                    <input 
                                    type="file" 
                                    ref={fileInputRef} 
                                    className="hidden" 
                                    accept="image/*"
                                    onChange={handleImageUpload}
                                    />
                                    <button 
                                    onClick={() => fileInputRef.current?.click()}
                                    className="text-sm flex items-center gap-2 text-indigo-600 hover:text-indigo-800"
                                    >
                                    <Upload className="w-4 h-4" />
                                    {uploadedRefImages[activeMember.id] ? 'Change Uploaded Image' : 'Upload Reference Image'}
                                    </button>
                                </div>

                                {/* Actions */}
                                <div className="flex flex-wrap gap-2 pt-2">
                                    {/* Generate Button */}
                                    <button
                                    onClick={() => onGenerate(activeMember.id, activeMember.prompt, uploadedRefImages[activeMember.id])}
                                    disabled={isGenerating[activeMember.id] === 'loading'}
                                    className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-lg hover:shadow-lg transition-all disabled:opacity-50"
                                    >
                                    <Wand2 className="w-4 h-4" />
                                    {uploadedRefImages[activeMember.id] ? 'Restyle Image (AI)' : 'Generate (AI)'}
                                    </button>

                                    {/* Use Direct Button (Only if uploaded) */}
                                    {uploadedRefImages[activeMember.id] && (
                                        <button
                                        onClick={() => {
                                            onSetImageDirectly(activeMember.id, uploadedRefImages[activeMember.id]!);
                                            // Clear upload preview after setting
                                            setUploadedRefImages(prev => {
                                                const next = {...prev};
                                                delete next[activeMember.id];
                                                return next;
                                            });
                                        }}
                                        className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-all"
                                        >
                                        <ImageIcon className="w-4 h-4" />
                                        Use Directly
                                        </button>
                                    )}
                                </div>
                                {uploadedRefImages[activeMember.id] && (
                                    <p className="text-xs text-gray-500">
                                    * "Restyle" uses AI to modify your uploaded image based on the prompt.<br/>
                                    * "Use Directly" uses your uploaded image exactly as is.
                                    </p>
                                )}
                            </div>
                        </div>
                        </div>

                    </div>
                    )}
                </div>
              </>
          )}

          {mainTab === 'static' && (
              <div className="flex-1 p-6 overflow-y-auto bg-gray-50">
                  <div className="max-w-4xl mx-auto space-y-6">
                      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                          <div className="flex justify-between items-center mb-4">
                             <div>
                                <h3 className="text-lg font-bold text-gray-800">基礎問題設定 (Basic Questions)</h3>
                                <p className="text-sm text-gray-500">
                                    這些問題會優先在挑戰模式中出現。它們通常是針對「我 (小朋友)」的直接親屬關係。
                                </p>
                             </div>
                             <button 
                                onClick={handleAddStaticQuestion}
                                className="flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 font-bold transition"
                             >
                                <Plus size={16} /> 新增問題
                             </button>
                          </div>

                          <div className="space-y-3">
                              {localStaticQuestions.map((sq, index) => (
                                  <div key={sq.id} className="flex gap-3 items-center p-3 border border-gray-200 rounded-lg bg-gray-50 hover:bg-white transition-colors">
                                      <div className="text-gray-400 font-mono text-xs w-6">{index + 1}.</div>
                                      
                                      <div className="flex-1">
                                          <input 
                                              type="text" 
                                              value={sq.text}
                                              onChange={(e) => handleStaticQuestionChange(sq.id, e.target.value)}
                                              className={inputClass}
                                              placeholder="輸入問題文字..."
                                          />
                                      </div>
                                      
                                      <div className="w-40 md:w-56">
                                          <select 
                                              value={sq.targetMemberId}
                                              onChange={(e) => handleStaticTargetChange(sq.id, e.target.value)}
                                              className="w-full p-2 bg-white border border-gray-300 rounded-lg text-sm"
                                          >
                                              {localMembers.map(m => (
                                                  <option key={m.id} value={m.id}>
                                                      答案: {localNames[m.id] || m.defaultName} ({m.defaultName})
                                                  </option>
                                              ))}
                                          </select>
                                      </div>

                                      <button 
                                          onClick={() => handleDeleteStaticQuestion(sq.id)}
                                          className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50"
                                      >
                                          <Trash2 size={18} />
                                      </button>
                                  </div>
                              ))}
                              
                              {localStaticQuestions.length === 0 && (
                                  <div className="text-center py-8 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl">
                                      目前沒有基礎問題 (No basic questions configured)
                                  </div>
                              )}
                          </div>
                      </div>
                  </div>
              </div>
          )}

          {mainTab === 'questions' && (
              <div className="flex-1 p-6 overflow-y-auto bg-gray-50">
                  <div className="max-w-4xl mx-auto space-y-6">
                      <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">進階規則產生 (Dynamic Rules)</h3>
                        <p className="text-sm text-gray-500 mb-4">
                            系統會根據家庭樹結構自動產生更多問題。您可以為每種關係新增多個變體。
                            <br/> Use <code>{'{relative}'}</code> to represent the person's name (e.g. Grandma, Father).
                        </p>

                        <div className="space-y-6">
                            {Object.entries(groupedTemplates).map(([ruleId, group]) => {
                                const typedGroup = group as { label: string, templates: QuestionTemplate[] };
                                return (
                                <div key={ruleId} className="border border-gray-200 rounded-xl overflow-hidden">
                                    <div className="bg-gray-100 p-3 flex justify-between items-center">
                                        <div>
                                            <span className="font-bold text-gray-700">{typedGroup.label}</span>
                                            <span className="ml-2 text-xs text-gray-400 font-mono">ID: {ruleId}</span>
                                        </div>
                                        <button 
                                            onClick={() => handleAddTemplate(ruleId, typedGroup.label)}
                                            className="flex items-center gap-1 text-xs bg-white border border-gray-300 px-2 py-1 rounded hover:bg-indigo-50 hover:text-indigo-600 transition"
                                        >
                                            <Plus size={14} /> Add Variant
                                        </button>
                                    </div>
                                    
                                    <div className="divide-y divide-gray-100">
                                        {typedGroup.templates.map(tmpl => (
                                            <div key={tmpl.id} className="p-3 bg-white hover:bg-gray-50 transition grid grid-cols-12 gap-3 items-center">
                                                <div className="col-span-12 md:col-span-8">
                                                    <input 
                                                        type="text" 
                                                        value={tmpl.template}
                                                        onChange={(e) => handleTemplateChange(tmpl.id, 'template', e.target.value)}
                                                        className={`${inputClass} font-mono text-sm`}
                                                        placeholder="Enter question template..."
                                                    />
                                                </div>
                                                <div className="col-span-10 md:col-span-3">
                                                    <select 
                                                        value={tmpl.difficulty}
                                                        onChange={(e) => handleTemplateChange(tmpl.id, 'difficulty', e.target.value as any)}
                                                        className="w-full p-2 bg-white border border-gray-300 rounded-lg text-sm"
                                                    >
                                                        <option value="VERY_EASY">Very Easy (一級)</option>
                                                        <option value="EASY">Easy (二級)</option>
                                                    </select>
                                                </div>
                                                <div className="col-span-2 md:col-span-1 flex justify-end">
                                                    <button 
                                                        onClick={() => handleDeleteTemplate(tmpl.id)}
                                                        className="text-gray-400 hover:text-red-500 transition p-2"
                                                        title="Delete Question"
                                                        disabled={typedGroup.templates.length <= 1} // Prevent deleting last one per rule
                                                    >
                                                        <Trash2 size={16} />
                                                    </button>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                                );
                            })}
                        </div>
                      </div>
                  </div>
              </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 bg-gray-50 flex justify-end gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="px-6 py-2 text-gray-600 hover:bg-gray-200 rounded-lg transition"
          >
            Cancel
          </button>
          <button 
            onClick={handleSave}
            className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-bold shadow-lg shadow-indigo-200 transition-transform active:scale-95"
          >
            <Save className="w-5 h-5" />
            Save Configuration
          </button>
        </div>
      </div>
    </div>
  );
};