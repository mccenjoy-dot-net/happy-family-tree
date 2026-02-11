import React from 'react';

// This component draws the connecting lines for the family tree structure
// It is hardcoded for the specific 3-generation layout:
// Row 1: GP-F + GM-F   GP-M + GM-M
//          |             |
// Row 2:   Father   +   Mother
//              |
// Row 3:     Me + Sister

export const ConnectionLines: React.FC = () => {
  return (
    <div className="absolute inset-0 pointer-events-none z-0 hidden md:block">
       <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
         {/* Grandparents Paternal to Father */}
         {/* Assuming grid columns roughly: 1, 2, 3, 4, 5, 6, 7, 8 */}
         
         {/* Line between GP-F and GM-F */}
         <path d="M 20% 15% L 40% 15%" stroke="#cbd5e1" strokeWidth="4" />
         {/* Line down to Father */}
         <path d="M 30% 15% L 30% 45%" stroke="#cbd5e1" strokeWidth="4" />

         {/* Line between GP-M and GM-M */}
         <path d="M 60% 15% L 80% 15%" stroke="#cbd5e1" strokeWidth="4" />
         {/* Line down to Mother */}
         <path d="M 70% 15% L 70% 45%" stroke="#cbd5e1" strokeWidth="4" />

         {/* Line between Father and Mother */}
         <path d="M 30% 50% L 70% 50%" stroke="#cbd5e1" strokeWidth="4" />
         
         {/* Line down to Children */}
         <path d="M 50% 50% L 50% 80%" stroke="#cbd5e1" strokeWidth="4" />
         
         {/* Bracket for Children */}
         <path d="M 40% 80% L 60% 80%" stroke="#cbd5e1" strokeWidth="4" />
       </svg>
    </div>
  );
};
