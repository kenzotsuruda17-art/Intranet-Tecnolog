import React from 'react';

interface OrgConnectorSVGProps {
  type: 'vertical' | 'horizontal-with-drops' | 't-junction';
  count?: number; // Para horizontal-with-drops: número de drops
  width?: number;
  height?: number;
  className?: string;
}

/**
 * Componente SVG para desenhar conectores do organograma
 * Elimina fendas brancas usando paths contínuos
 */
export const OrgConnectorSVG: React.FC<OrgConnectorSVGProps> = ({
  type,
  count = 1,
  width = 100,
  height = 100,
  className = ''
}) => {
  const strokeWidth = 3;
  const color = 'currentColor'; // Usa a cor do texto (blue-600 via className)
  const radius = 24; // Raio para cantos arredondados

  const renderPath = () => {
    switch (type) {
      case 'vertical':
        // Linha vertical simples
        return (
          <line
            x1={width / 2}
            y1={0}
            x2={width / 2}
            y2={height}
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        );

      case 'horizontal-with-drops':
        // Linha horizontal com drops verticais (para múltiplos cards)
        if (count === 1) {
          // Apenas uma linha vertical
          return (
            <line
              x1={width / 2}
              y1={0}
              x2={width / 2}
              y2={height}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          );
        }

        // Calcula posições dos drops
        const cardWidth = 256;
        const gap = 32;
        const totalWidth = (count - 1) * (cardWidth + gap) + cardWidth;
        const startX = (width - totalWidth) / 2 + cardWidth / 2;
        const dropY = 40; // Altura da linha horizontal
        const dropHeight = height - dropY;

        const paths: JSX.Element[] = [];

        // Linha horizontal principal com cantos arredondados
        const leftX = startX;
        const rightX = startX + (count - 1) * (cardWidth + gap);
        
        paths.push(
          <path
            key="horizontal"
            d={`
              M ${leftX - radius} ${dropY}
              Q ${leftX} ${dropY} ${leftX} ${dropY - radius}
              M ${leftX} ${dropY}
              L ${rightX} ${dropY}
              Q ${rightX} ${dropY} ${rightX} ${dropY - radius}
            `}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
          />
        );

        // Drops verticais para cada card
        for (let i = 0; i < count; i++) {
          const x = startX + i * (cardWidth + gap);
          paths.push(
            <line
              key={`drop-${i}`}
              x1={x}
              y1={dropY}
              x2={x}
              y2={dropY + dropHeight}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
            />
          );
        }

        return <>{paths}</>;

      case 't-junction':
        // Junção em T: linha vertical que se conecta a linha horizontal
        const centerX = width / 2;
        const junctionY = height - 40;

        return (
          <path
            d={`
              M ${centerX} 0
              L ${centerX} ${junctionY}
              M ${centerX - radius} ${junctionY}
              Q ${centerX} ${junctionY} ${centerX} ${junctionY + radius}
              M ${centerX} ${junctionY}
              Q ${centerX} ${junctionY} ${centerX + radius} ${junctionY}
            `}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );

      default:
        return null;
    }
  };

  return (
    <svg
      width={width}
      height={height}
      className={className}
      style={{ overflow: 'visible' }}
    >
      {renderPath()}
    </svg>
  );
};
