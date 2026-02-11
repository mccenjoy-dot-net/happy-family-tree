import React from 'react';
import { GameMode } from '../types';

interface DropSlotProps {
  slotId: string;
  label: string;
  accepts: string; // memberId
  isOccupiedBy: string | null;
  onDrop: (slotId: string, memberId: string) => void;
  imageUrl?: string;
  gameMode: GameMode;
  onClick: (memberId: string) => void;
  isActive: boolean; // if we should show interaction hint
  isCorrect?: boolean; // for feedback
  isWrong?: boolean; // for feedback
}

export const DropSlot: React.FC<DropSlotProps> = ({ 
  slotId, 
  label, 
  accepts, 
  isOccupiedBy, 
  onDrop,
  imageUrl,
  gameMode,
  onClick,
  isActive,
  isCorrect,
  isWrong: externalIsWrong
}) => {
  const [isOver, setIsOver] = React.useState(false);
  const [dragError, setDragError] = React.useState(false);

  // Combine internal drag error with external quiz error
  const hasError = dragError || externalIsWrong;

  const handleDragOver = (e: React.DragEvent) => {
    if (gameMode !== 'BUILD') return;
    e.preventDefault();
    setIsOver(true);
  };

  const handleDragLeave = () => {
    setIsOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    if (gameMode !== 'BUILD') return;
    e.preventDefault();
    setIsOver(false);
    const memberId = e.dataTransfer.getData('text/family-member-id');
    
    if (memberId === accepts) {
      onDrop(slotId, memberId);
      setDragError(false);
    } else {
      setDragError(true);
      setTimeout(() => setDragError(false), 500);
    }
  };

  const handleClick = (e: React.MouseEvent) => {
    // We delegate the logic to the parent (App.tsx). 
    // It will decide if the click should do something based on the mode (Quiz vs Decor).
    if (onClick) {
        onClick(accepts);
    }
  };

  // Determine label visibility
  // Show label if:
  // 1. Build mode
  // 2. Teaching mode (isActive is true)
  // 3. Correctly answered
  const showLabel = gameMode === 'BUILD' || (gameMode !== 'BUILD' && isActive) || isCorrect;

  // Animation active only if active and not yet correct
  const isAttentionAnimating = isActive && !isCorrect;

  return (
    <div 
      className={`
        relative flex flex-col items-center justify-center 
        w-24 h-24 md:w-32 md:h-32 lg:w-36 lg:h-36
        rounded-full border-4 transition-all duration-300 transform
        ${gameMode !== 'BUILD' ? 'cursor-pointer hover:scale-105 active:scale-95' : 'cursor-pointer'}
        ${isOccupiedBy || imageUrl ? 'bg-white border-green-400' : 'border-dashed border-amber-800/30 bg-white/50'}
        ${isOver ? 'scale-110 border-blue-400 bg-blue-50' : ''}
        ${hasError ? 'animate-bounce border-red-500 bg-red-100' : ''}
        
        ${isAttentionAnimating ? 'animate-attention ring-4 ring-yellow-400 z-10' : ''}
        ${isCorrect ? 'ring-4 ring-green-500 scale-110 z-20' : ''}
        
        shadow-lg
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
    >
      {/* If we are in build mode, show occupied image. 
          If in quiz mode, show image if available (even if not strictly "placed" by user, 
          though usually we want them placed first. We'll show if URL exists for better UX) 
      */}
      {imageUrl ? (
        <img 
          src={imageUrl} 
          alt={label} 
          className="w-full h-full object-cover rounded-full p-1 animate-fade-in pointer-events-none"
        />
      ) : (
        <div className="text-amber-800/40 text-center p-2 select-none pointer-events-none">
           {gameMode === 'BUILD' && <span className="text-2xl opacity-50">?</span>}
        </div>
      )}
      
      {/* Label Badge */}
      <div className={`
        absolute -bottom-3 
        bg-white text-amber-900 border-amber-200
        text-xs md:text-sm font-bold px-3 py-1 rounded-full shadow-md border 
        transition-opacity duration-300 pointer-events-none
        ${showLabel ? 'opacity-100' : 'opacity-0'}
      `}>
        {label}
      </div>
    </div>
  );
};