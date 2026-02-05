import { useState, useEffect } from "react";
import GrapeSticker from "./GrapeSticker";
import { cn } from "@/lib/utils";

interface GrapeBoardProps {
  totalSlots?: number;
  filledCount: number;
  goldenGrapes?: number;
  onGrapeClick?: (index: number) => void;
  canClick?: boolean;
  className?: string;
  showGoldenAnimation?: boolean;
}

const GrapeBoard = ({ 
  totalSlots = 30, 
  filledCount, 
  goldenGrapes = 0,
  onGrapeClick,
  canClick = true,
  className,
  showGoldenAnimation = false,
}: GrapeBoardProps) => {
  const [animatingIndex, setAnimatingIndex] = useState<number | null>(null);
  
  const currentBoardFilled = filledCount % totalSlots;
  const displayFilled = currentBoardFilled === 0 && filledCount > 0 ? totalSlots : currentBoardFilled;

  const handleGrapeClick = (index: number) => {
    if (onGrapeClick && canClick && index === displayFilled) {
      setAnimatingIndex(index);
      onGrapeClick(index);
      setTimeout(() => setAnimatingIndex(null), 600);
    }
  };

  // Generate grape cluster rows based on totalSlots
  const generateRows = (total: number) => {
    if (total <= 30) {
      return [
        { count: 4, offset: 0 },
        { count: 5, offset: -0.5 },
        { count: 6, offset: 0 },
        { count: 5, offset: 0.5 },
        { count: 5, offset: 0 },
        { count: 3, offset: 0.5 },
        { count: 2, offset: 0 },
      ];
    } else if (total <= 50) {
      return [
        { count: 5, offset: 0 },
        { count: 6, offset: -0.5 },
        { count: 7, offset: 0 },
        { count: 7, offset: 0.5 },
        { count: 7, offset: 0 },
        { count: 6, offset: 0.5 },
        { count: 5, offset: 0 },
        { count: 4, offset: 0.5 },
        { count: 3, offset: 0 },
      ];
    } else {
      return [
        { count: 6, offset: 0 },
        { count: 7, offset: -0.5 },
        { count: 8, offset: 0 },
        { count: 8, offset: 0.5 },
        { count: 8, offset: 0 },
        { count: 8, offset: 0.5 },
        { count: 7, offset: 0 },
        { count: 6, offset: 0.5 },
        { count: 5, offset: 0 },
        { count: 4, offset: 0.5 },
        { count: 3, offset: 0 },
      ];
    }
  };

  const rows = generateRows(totalSlots);
  let stickerIndex = 0;

  return (
    <div className={cn("flex flex-col items-center gap-6", className)}>
      {/* Golden Grapes Counter */}
      {goldenGrapes > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-golden/10 border border-golden/30">
          <span className="text-2xl">🍇</span>
          <span className="font-bold text-golden-dark">황금 포도 {goldenGrapes}개</span>
        </div>
      )}

      {/* Grape Cluster */}
      <div className={cn(
        "relative p-8 rounded-3xl bg-card shadow-card transition-all duration-500",
        showGoldenAnimation && "animate-golden-shimmer"
      )}>
        {/* Stem */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-2 h-6 bg-gradient-to-b from-green-600 to-green-500 rounded-full" />
        <div className="absolute top-6 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div className="w-8 h-4 border-t-4 border-green-500 rounded-t-full" />
        </div>

        <div className="flex flex-col items-center gap-1 pt-4">
          {rows.map((row, rowIndex) => {
            const rowStickers = [];
            for (let i = 0; i < row.count && stickerIndex < totalSlots; i++) {
              const currentIndex = stickerIndex;
              const isFilled = currentIndex < displayFilled;
              const isNextToFill = currentIndex === displayFilled;
              const isAnimating = currentIndex === animatingIndex;
              
              rowStickers.push(
                <GrapeSticker
                  key={currentIndex}
                  filled={isFilled || showGoldenAnimation}
                  isGolden={showGoldenAnimation}
                  size="md"
                  delay={isFilled ? currentIndex * 30 : 0}
                  onClick={isNextToFill && canClick ? () => handleGrapeClick(currentIndex) : undefined}
                  animated={isAnimating}
                />
              );
              stickerIndex++;
            }
            return (
              <div 
                key={rowIndex} 
                className="flex gap-1"
                style={{ marginLeft: `${row.offset * 44}px` }}
              >
                {rowStickers}
              </div>
            );
          })}
        </div>

        {/* Progress Text */}
        <div className="mt-4 text-center">
          <p className="text-sm text-muted-foreground">
            {showGoldenAnimation ? (
              <span className="text-golden font-semibold">🎉 한 판 완성!</span>
            ) : (
              <>
                <span className="font-bold text-primary">{displayFilled}</span>
                <span className="mx-1">/</span>
                <span>{totalSlots}</span>
              </>
            )}
          </p>
        </div>
      </div>

      {/* Click instruction */}
      {canClick && !showGoldenAnimation && (
        <p className="text-sm text-muted-foreground animate-pulse">
          연습을 완료했다면 다음 포도알을 클릭하세요! 🍇
        </p>
      )}
    </div>
  );
};

export default GrapeBoard;
