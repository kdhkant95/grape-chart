import { useState, useEffect } from "react";
import GrapeSticker from "./GrapeSticker";
import { cn } from "@/lib/utils";
import grapeHeadImg from "@/assets/grape/grape-head@2x.png";
import GrapeIcon from "./GrapeIcon";

interface GrapeBoardProps {
  totalSlots?: number;
  filledCount: number;
  goldenGrapes?: number;
  onGrapeClick?: (index: number) => void;
  canClick?: boolean;
  className?: string;
  showGoldenAnimation?: boolean;
  variant?: "card" | "plain";
  showProgressText?: boolean;
  showInstruction?: boolean;
  stickerSizePx?: number;
  gapPx?: number;
}

const GrapeBoard = ({ 
  totalSlots = 30, 
  filledCount, 
  goldenGrapes = 0,
  onGrapeClick,
  canClick = true,
  className,
  showGoldenAnimation = false,
  variant = "card",
  showProgressText = true,
  showInstruction = true,
  stickerSizePx,
  gapPx,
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
    // 10-slot layout (matches design asset)
    if (total <= 10) {
      return [
        { count: 2, offset: 0 },
        { count: 3, offset: 0 },
        { count: 3, offset: 0 },
        { count: 2, offset: 0 },
      ];
    }

    // 20-slot layout (matches design asset)
    if (total <= 20) {
      return [
        { count: 2, offset: 0 },
        { count: 4, offset: 0 },
        { count: 4, offset: 0 },
        { count: 4, offset: 0 },
        { count: 3, offset: 0 },
        { count: 2, offset: 0 },
        { count: 1, offset: 0 },
      ];
    }

    if (total <= 30) {
      return [
        { count: 2, offset: 0 },
        { count: 4, offset: 0 },
        { count: 5, offset: 0 },
        { count: 5, offset: 0 },
        { count: 5, offset: 0 },
        { count: 4, offset: 0 },
        { count: 3, offset: 0 },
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
  const resolvedGapPx = gapPx ?? 6;
  const rowStep = (stickerSizePx ?? 40) + resolvedGapPx;

  return (
    <div className={cn("flex flex-col items-center gap-6", className)}>
      {/* Golden Grapes Counter */}
      {goldenGrapes > 0 && (
        <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-golden/10 border border-golden/30">
          <GrapeIcon size={22} />
          <span className="font-bold text-golden-dark">황금 포도 {goldenGrapes}개</span>
        </div>
      )}

      {/* Grape Cluster */}
      <div
        className={cn(
          "relative transition-all duration-500",
          variant === "card" && "p-8 rounded-3xl bg-card shadow-card",
          variant === "plain" && "p-0",
          showGoldenAnimation && "animate-golden-shimmer",
        )}
      >
        {/* Stem */}
        <img
          src={grapeHeadImg}
          alt=""
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2"
          style={{ top: 0, width: "48px", height: "24px", objectFit: "contain" }}
        />

        <div className="flex flex-col items-center pt-[28px]"
          style={{ rowGap: `${resolvedGapPx}px` }}>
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
                  customSizePx={stickerSizePx}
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
                className="flex justify-center"
                style={{
                  gap: `${resolvedGapPx}px`,
                  ...(row.offset ? { transform: `translateX(${row.offset * rowStep}px)` } : {}),
                }}
              >
                {rowStickers}
              </div>
            );
          })}
        </div>

        {/* Progress Text */}
        {showProgressText && (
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
        )}
      </div>

      {/* Click instruction */}
      {showInstruction && canClick && !showGoldenAnimation && (
        <p className="text-sm text-muted-foreground animate-pulse">
          연습을 완료했다면 다음 포도알을 클릭하세요! <GrapeIcon size={14} className="inline-block align-middle" />
        </p>
      )}
    </div>
  );
};

export default GrapeBoard;
