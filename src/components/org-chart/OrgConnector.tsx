import React from 'react';

interface OrgConnectorProps {
  type: 'vertical' | 'horizontal' | 't-junction' | 'multi-branch';
  width?: number;
  height?: number;
  branches?: number; // Para multi-branch
  className?: string;
}

/**
 * Componente de conector SVG para o organograma
 * Cria linhas fluidas e conectadas com cantos arredondados
 */
export const OrgConnector: React.FC<OrgConnectorProps> = ({
  type,
  width = 100,
  height = 100,
  branches = 2,
  className = ''
}) => {
  const strokeWidth = 3;
  const strokeColor = 'currentColor'; // Usa a cor do texto (azul via className)
  const cornerRadius = 8;

  // Linha vertical simples
  if (type === 'vertical') {
    return (
      <svg 
        width={strokeWidth} 
        height={height} 
        className={className}
        style={{ display: 'block', margin: '0 auto' }}
      >
        <line
          x1={strokeWidth / 2}
          y1={0}
          x2={strokeWidth / 2}
          y2={height}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Linha horizontal simples
  if (type === 'horizontal') {
    return (
      <svg 
        width={width} 
        height={strokeWidth} 
        className={className}
        style={{ display: 'block' }}
      >
        <line
          x1={0}
          y1={strokeWidth / 2}
          x2={width}
          y2={strokeWidth / 2}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Junção em T (linha vertical que se conecta a uma horizontal)
  if (type === 't-junction') {
    return (
      <svg 
        width={width} 
        height={height} 
        className={className}
        style={{ display: 'block', margin: '0 auto' }}
      >
        {/* Linha vertical */}
        <line
          x1={width / 2}
          y1={0}
          x2={width / 2}
          y2={height - cornerRadius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Linha horizontal com cantos arredondados */}
        <path
          d={`
            M ${cornerRadius} ${height - strokeWidth / 2}
            L ${width / 2 - cornerRadius} ${height - strokeWidth / 2}
            Q ${width / 2} ${height - strokeWidth / 2} ${width / 2} ${height - strokeWidth / 2 - cornerRadius}
            M ${width / 2} ${height - strokeWidth / 2 - cornerRadius}
            Q ${width / 2} ${height - strokeWidth / 2} ${width / 2 + cornerRadius} ${height - strokeWidth / 2}
            L ${width - cornerRadius} ${height - strokeWidth / 2}
          `}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
        />
      </svg>
    );
  }

  // Multi-branch (linha horizontal com múltiplas ramificações verticais)
  if (type === 'multi-branch') {
    const branchSpacing = width / (branches + 1);
    
    return (
      <svg 
        width={width} 
        height={height} 
        className={className}
        style={{ display: 'block', margin: '0 auto' }}
      >
        {/* Linha horizontal principal */}
        <line
          x1={0}
          y1={strokeWidth / 2}
          x2={width}
          y2={strokeWidth / 2}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />
        {/* Ramificações verticais com cantos arredondados */}
        {Array.from({ length: branches }).map((_, index) => {
          const x = branchSpacing * (index + 1);
          return (
            <path
              key={index}
              d={`
                M ${x} ${strokeWidth / 2}
                L ${x} ${height}
              `}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              fill="none"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    );
  }

  return null;
};
