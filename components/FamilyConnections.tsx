import React from 'react';
import { FamilyMemberConfig } from '../types';
import { Minus, Plus } from 'lucide-react';

interface FamilyConnectionsProps {
  config: FamilyMemberConfig[];
  isDecorMode: boolean;
  onLineDragStart?: (e: React.PointerEvent, parentId: string, startY: number, currentYPct: number) => void;
  onUnlinkCouple?: (id1: string, id2: string) => void;
  onAddChildToCouple?: (parents: string[]) => void;
}

export const FamilyConnections: React.FC<FamilyConnectionsProps> = ({ 
  config, 
  isDecorMode, 
  onLineDragStart,
  onUnlinkCouple,
  onAddChildToCouple
}) => {
  
  // Helper to find children for a specific set of parents
  const getChildrenForParents = (parentIds: string[]) => {
    return config.filter(m => {
        if (!m.parents) return false;
        const p = [...m.parents].sort();
        const target = [...parentIds].sort();
        return p.length === target.length && p.every((val, index) => val === target[index]);
    });
  };

  const svgElements: React.ReactNode[] = [];
  const htmlElements: React.ReactNode[] = [];
  const processedCouples = new Set<string>();

  // 1. Process Couples
  config.forEach(member => {
    if (member.spouse && !processedCouples.has(member.id)) {
        const spouse = config.find(m => m.id === member.spouse);
        if (!spouse) return;

        processedCouples.add(member.id);
        processedCouples.add(spouse.id);

        const cx = (member.x + spouse.x) / 2;
        const cy = (member.y + spouse.y) / 2;

        // SVG: Couple Line
        svgElements.push(
            <line 
                key={`line-couple-${member.id}`}
                x1={`${member.x}%`} y1={`${member.y}%`}
                x2={`${spouse.x}%`} y2={`${spouse.y}%`}
                stroke="#8d6e63" strokeWidth="2" strokeLinecap="round"
            />
        );

        // HTML: Interactive Buttons (Overlay)
        if (isDecorMode) {
            htmlElements.push(
                <div 
                    key={`btns-couple-${member.id}`}
                    className="absolute flex items-center gap-1 transform -translate-x-1/2 -translate-y-1/2 pointer-events-auto"
                    style={{ left: `${cx}%`, top: `${cy}%` }}
                >
                    <button 
                        onClick={(e) => { e.stopPropagation(); onUnlinkCouple?.(member.id, spouse.id); }}
                        className="bg-red-500 text-white rounded-md px-1.5 py-0.5 text-[10px] flex items-center gap-1 hover:bg-red-600 shadow-sm whitespace-nowrap border border-white/50"
                        title="解除關係"
                    >
                        <Minus size={10} /> 解除
                    </button>
                    
                    <button 
                        onClick={(e) => { e.stopPropagation(); onAddChildToCouple?.([member.id, spouse.id]); }}
                        className="bg-green-500 text-white rounded-md px-1.5 py-0.5 text-[10px] flex items-center gap-1 hover:bg-green-600 shadow-sm whitespace-nowrap border border-white/50"
                        title="新增子女"
                    >
                        <Plus size={10} /> 子女
                    </button>
                </div>
            );
        }

        // Children Connections
        const children = getChildrenForParents([member.id, spouse.id]);
        if (children.length > 0) {
            const childXs = children.map(c => c.x);
            const minChildX = Math.min(...childXs);
            const maxChildX = Math.max(...childXs);
            const avgChildY = children.reduce((sum, c) => sum + c.y, 0) / children.length;

            const defaultMidY = (cy + avgChildY) / 2;
            const midY = member.childrenConnectionY ?? defaultMidY;

            // SVG: Drop Lines
            svgElements.push(
                <path
                    key={`path-drop-${member.id}`}
                    d={`M ${cx} ${cy} V ${midY}`}
                    stroke="#8d6e63" strokeWidth="2" strokeLinecap="round" fill="none"
                    vectorEffect="non-scaling-stroke"
                />
            );
            svgElements.push(
                <path
                    key={`path-bar-${member.id}`}
                    d={`M ${children.length > 1 ? minChildX : Math.min(minChildX, cx)} ${midY} H ${children.length > 1 ? maxChildX : Math.max(maxChildX, cx)}`}
                    stroke="#8d6e63" strokeWidth="2" strokeLinecap="round" fill="none"
                    vectorEffect="non-scaling-stroke"
                />
            );
            children.forEach(child => {
                svgElements.push(
                    <path
                        key={`path-child-${child.id}`}
                        d={`M ${child.x} ${midY} V ${child.y}`}
                        stroke="#8d6e63" strokeWidth="2" strokeLinecap="round" fill="none"
                        vectorEffect="non-scaling-stroke"
                    />
                );
            });
        }
    }
  });

  // 2. Process Single Parents
  config.forEach(member => {
    if (!member.spouse) {
        const children = getChildrenForParents([member.id]);
        if (children.length > 0) {
            const cx = member.x;
            const cy = member.y;

            const childXs = children.map(c => c.x);
            const minChildX = Math.min(...childXs);
            const maxChildX = Math.max(...childXs);
            const avgChildY = children.reduce((sum, c) => sum + c.y, 0) / children.length;

            const defaultMidY = (cy + avgChildY) / 2;
            const midY = member.childrenConnectionY ?? defaultMidY;

            // SVG: Lines
            svgElements.push(
                <path
                    key={`path-single-drop-${member.id}`}
                    d={`M ${cx} ${cy} V ${midY}`}
                    stroke="#8d6e63" strokeWidth="2" strokeLinecap="round" fill="none"
                    vectorEffect="non-scaling-stroke"
                />
            );
            svgElements.push(
                <path
                    key={`path-single-bar-${member.id}`}
                    d={`M ${children.length > 1 ? minChildX : Math.min(minChildX, cx)} ${midY} H ${children.length > 1 ? maxChildX : Math.max(maxChildX, cx)}`}
                    stroke="#8d6e63" strokeWidth="2" strokeLinecap="round" fill="none"
                    vectorEffect="non-scaling-stroke"
                />
            );
            children.forEach(child => {
                svgElements.push(
                    <path
                        key={`path-single-child-${child.id}`}
                        d={`M ${child.x} ${midY} V ${child.y}`}
                        stroke="#8d6e63" strokeWidth="2" strokeLinecap="round" fill="none"
                        vectorEffect="non-scaling-stroke"
                    />
                );
            });
        }
    }
  });

  return (
    <>
      <svg 
        className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible"
        viewBox="0 0 100 100" 
        preserveAspectRatio="none"
      >
        {svgElements}
      </svg>
      
      {/* HTML Layer for Interactions (Standard Pixel Sizing) */}
      <div className="absolute inset-0 z-30 pointer-events-none overflow-hidden">
        {htmlElements}
      </div>
    </>
  );
};