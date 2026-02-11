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
  isLabelHidden?: boolean; // New prop for Challenge Phase 3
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
  isWrong: externalIsWrong,
  isLabelHidden = false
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
    if (onClick) {
        onClick(accepts);
    }
  };

  // Label Visibility Logic
  // 1. If Hidden by Game Logic (Final Blitz) -> Hide unless correct
  // 2. Otherwise follow standard rules
  let showLabel = true;
  if (isLabelHidden) {
    showLabel = !!isCorrect; // Only show if they guessed it right
  } else {
    // Standard rules
    showLabel = gameMode === 'BUILD' || (gameMode !== 'BUILD' && isActive) || !!isCorrect || true; 
    // Actually, design says "display all relationship label" initially for Easy/Very Easy phases.
    // So default is true unless isLabelHidden is strictly true.
  }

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
        transition-all duration-300 pointer-events-none
        ${showLabel ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}
      `}>
        {showLabel ? label : '???'}
      </div>
    </div>
  );
};