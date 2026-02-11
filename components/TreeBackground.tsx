import React from 'react';

export const TreeBackground: React.FC = () => {
  return (
    <div className="absolute inset-0 z-0 pointer-events-none flex items-end justify-center overflow-hidden bg-sky-100">
      <svg 
        viewBox="0 0 800 600" 
        preserveAspectRatio="xMidYMax meet" 
        className="w-full h-full"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Tree Trunk - Flat Color */}
        <path 
          d="M 350 600 Q 380 500 400 450 Q 420 500 450 600 H 350 Z" 
          fill="#8d6e63" 
        />
        <path 
          d="M 400 450 Q 350 400 300 350" 
          stroke="#8d6e63" strokeWidth="40" fill="none" strokeLinecap="round"
        />
        <path 
          d="M 400 450 Q 450 400 500 350" 
          stroke="#8d6e63" strokeWidth="40" fill="none" strokeLinecap="round"
        />
        
        {/* Branch extensions */}
        <path d="M 300 350 Q 250 300 200 250" stroke="#8d6e63" strokeWidth="25" fill="none" strokeLinecap="round" />
        <path d="M 500 350 Q 550 300 600 250" stroke="#8d6e63" strokeWidth="25" fill="none" strokeLinecap="round" />
        <path d="M 350 420 L 200 420" stroke="#8d6e63" strokeWidth="20" fill="none" strokeLinecap="round" />
        <path d="M 450 420 L 600 420" stroke="#8d6e63" strokeWidth="20" fill="none" strokeLinecap="round" />


        {/* Foliage Clusters - Single Flat Green (#4ade80) */}
        <g>
            {/* Top Left (Grandparents Paternal) */}
            <circle cx="180" cy="200" r="90" fill="#4ade80" />
            <circle cx="280" cy="180" r="90" fill="#4ade80" />
            
            {/* Top Right (Grandparents Maternal) */}
            <circle cx="520" cy="180" r="90" fill="#4ade80" />
            <circle cx="620" cy="200" r="90" fill="#4ade80" />

            {/* Middle Left (Aunt/Father) */}
            <circle cx="150" cy="380" r="80" fill="#4ade80" />
            <circle cx="280" cy="350" r="90" fill="#4ade80" />

            {/* Middle Right (Mother/Uncle) */}
            <circle cx="520" cy="350" r="90" fill="#4ade80" />
            <circle cx="650" cy="380" r="80" fill="#4ade80" />

            {/* Bottom Center (Kids) */}
            <circle cx="350" cy="500" r="80" fill="#4ade80" />
            <circle cx="450" cy="500" r="80" fill="#4ade80" />
            
            {/* Extra Decorative Circles */}
            <circle cx="400" cy="250" r="100" fill="#4ade80" />
            <circle cx="400" cy="350" r="100" fill="#4ade80" />
            <circle cx="100" cy="250" r="40" fill="#4ade80" />
            <circle cx="700" cy="250" r="40" fill="#4ade80" />
            <circle cx="700" cy="450" r="50" fill="#4ade80" />
            <circle cx="100" cy="450" r="50" fill="#4ade80" />
        </g>
      </svg>
    </div>
  );
};