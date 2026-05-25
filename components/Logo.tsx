import React from 'react';

interface LogoProps {
  className?: string;
  variant?: 'default' | 'white';
}

const Logo: React.FC<LogoProps> = ({ className = "h-16 w-auto", variant = 'default' }) => {
  const sunColor = "#FFD700";
  const panelColor = variant === 'white' ? "#FFFFFF" : "#003366";
  const textMainColor = variant === 'white' ? "#FFFFFF" : "#003366";
  const textProColor = "#FFD700";

  return (
    <svg
      viewBox="0 0 1024 1024"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Sole giallo */}
      <circle cx="420" cy="350" r="80" fill={sunColor}/>

      {/* Raggi del sole */}
      <rect x="345" y="220" width="25" height="50" fill={sunColor} rx="5"/>
      <rect x="390" y="240" width="25" height="50" fill={sunColor} rx="5" transform="rotate(-45 402.5 265)"/>
      <rect x="470" y="240" width="25" height="50" fill={sunColor} rx="5" transform="rotate(45 482.5 265)"/>
      <rect x="510" y="335" width="50" height="25" fill={sunColor} rx="5"/>
      <rect x="300" y="335" width="50" height="25" fill={sunColor} rx="5"/>
      <rect x="360" y="420" width="25" height="50" fill={sunColor} rx="5" transform="rotate(45 372.5 445)"/>
      <rect x="450" y="420" width="25" height="50" fill={sunColor} rx="5" transform="rotate(-45 462.5 445)"/>

      {/* Pannello solare */}
      <path
        d="M 340 490 Q 500 430 660 490 L 640 520 Q 500 460 360 520 Z"
        fill={panelColor}
        stroke={panelColor}
        strokeWidth="5"
      />

      {/* Testo PV Planner */}
      <text x="160" y="670" fontFamily="Arial, sans-serif" fontSize="120" fontWeight="bold" fill={textMainColor}>
        PV Planner
      </text>

      {/* Testo PRO */}
      <text x="370" y="800" fontFamily="Arial, sans-serif" fontSize="120" fontWeight="bold" fill={textProColor}>
        PRO
      </text>
    </svg>
  );
};

export default Logo;
