import React from 'react';
import { Loader2, ImagePlus } from 'lucide-react';

interface DraggableMemberProps {
  id: string;
  name: string;
  imageUrl?: string;
  isPlaced: boolean;
  onGenerateImage: (id: string) => void;
  isGenerating: boolean;
}

export const DraggableMember: React.FC<DraggableMemberProps> = ({ 
  id, 
  name, 
  imageUrl, 
  isPlaced,
  onGenerateImage,
  isGenerating
}) => {
  const handleDragStart = (e: React.DragEvent) => {
    if (!imageUrl || isPlaced) {
        e.preventDefault();
        return;
    }
    e.dataTransfer.setData('text/family-member-id', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  if (isPlaced) {
    return (
        <div className="w-20 h-20 md:w-24 md:h-24 rounded-xl border-2 border-gray-200 bg-gray-100 opacity-50 flex items-center justify-center grayscale">
            <img src={imageUrl} alt={name} className="w-full h-full object-cover rounded-xl" />
        </div>
    );
  }

  return (
    <div 
      className={`
        relative flex flex-col items-center justify-between
        w-20 h-24 md:w-28 md:h-32 
        bg-white rounded-xl shadow-md border-2 border-indigo-100
        transition-transform hover:scale-105
        ${imageUrl ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}
      `}
      draggable={!!imageUrl}
      onDragStart={handleDragStart}
    >
      <div className="w-full h-20 md:h-24 bg-gray-100 rounded-t-xl overflow-hidden flex items-center justify-center relative group">
        {imageUrl ? (
          <img src={imageUrl} alt={name} className="w-full h-full object-cover pointer-events-none" />
        ) : (
          <div className="flex flex-col items-center justify-center h-full w-full p-2 text-center text-gray-400">
             {isGenerating ? (
                 <Loader2 className="w-6 h-6 animate-spin text-indigo-500" />
             ) : (
                 <button 
                    onClick={() => onGenerateImage(id)}
                    className="flex flex-col items-center gap-1 hover:text-indigo-600 transition-colors"
                    title="Generate AI Image"
                 >
                    <ImagePlus className="w-6 h-6" />
                    <span className="text-[10px] leading-tight">產生照片</span>
                 </button>
             )}
          </div>
        )}
      </div>
      <div className="w-full py-1 text-center text-sm font-bold text-gray-700 bg-indigo-50 rounded-b-xl border-t border-indigo-100">
        {name}
      </div>
    </div>
  );
};
