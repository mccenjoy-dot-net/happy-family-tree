import React, { useState, useRef } from 'react';
import { X, Save, Upload, Wand2, Image as ImageIcon, Download, FileJson } from 'lucide-react';
import { FamilyMemberConfig } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  members: FamilyMemberConfig[];
  customNames: Record<string, string>;
  onSaveConfig: (updatedMembers: FamilyMemberConfig[], customNames: Record<string, string>) => void;
  
  // Image handling
  onGenerate: (id: string, prompt: string, refImage?: string) => Promise<void>;
  onSetImageDirectly: (id: string, base64: string) => void;
  memberImages: Record<string, string>;
  isGenerating: Record<string, string>; // loading status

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
  onExport,
  onImport
}) => {
  const [activeTab, setActiveTab] = useState<string>(members[0]?.id || '');
  const [localMembers, setLocalMembers] = useState<FamilyMemberConfig[]>(members);
  const [localNames, setLocalNames] = useState<Record<string, string>>(customNames);
  
  // Staging for uploaded images before they are applied or used for generation
  const [uploadedRefImages, setUploadedRefImages] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    if (isOpen) {
      setLocalMembers(members);
      setLocalNames(customNames);
    }
  }, [isOpen, members, customNames]);

  if (!isOpen) return null;

  const activeMember = localMembers.find(m => m.id === activeTab);

  const handleNameChange = (val: string) => {
    setLocalNames(prev => ({ ...prev, [activeTab]: val }));
  };

  const handlePromptChange = (val: string) => {
    setLocalMembers(prev => prev.map(m => m.id === activeTab ? { ...m, prompt: val } : m));
  };

  const handleRelationshipChange = (val: string) => {
    setLocalMembers(prev => prev.map(m => m.id === activeTab ? { ...m, relationshipDescription: val } : m));
  };
  
  const handleTeachingMessageChange = (val: string) => {
    setLocalMembers(prev => prev.map(m => m.id === activeTab ? { ...m, teachingMessage: val } : m));
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = (evt) => {
        if (evt.target?.result) {
          setUploadedRefImages(prev => ({ ...prev, [activeTab]: evt.target!.result as string }));
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onSaveConfig(localMembers, localNames);
    onClose();
  };

  const inputClass = "w-full p-2 bg-white text-black border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none placeholder-gray-400";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-2 md:p-6">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
        
        {/* Header */}
        <div className="p-4 bg-slate-900 text-white flex justify-between items-center shrink-0">
          <div className="flex items-center gap-3">
             <h2 className="text-xl font-bold">家長設定中心 (Config Center)</h2>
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
          {/* Sidebar */}
          <div className="w-1/3 md:w-1/4 border-r border-gray-200 bg-gray-50 overflow-y-auto">
            {localMembers.map(member => (
              <button
                key={member.id}
                onClick={() => setActiveTab(member.id)}
                className={`w-full text-left p-4 border-b border-gray-100 transition-colors flex items-center gap-3
                  ${activeTab === member.id ? 'bg-white border-l-4 border-l-indigo-600 shadow-sm' : 'hover:bg-gray-100'}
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
                            <label className="block text-sm font-medium text-gray-600 mb-1">挑戰模式題目 (Challenge Question)</label>
                            <input
                            type="text"
                            value={activeMember.relationshipDescription}
                            onChange={(e) => handleRelationshipChange(e.target.value)}
                            className={inputClass}
                            />
                            <p className="text-xs text-gray-400 mt-1">Challenge mode: "Who is ...?"</p>
                        </div>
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