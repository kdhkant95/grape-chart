import { useState } from "react";
import { cn } from "@/lib/utils";

interface GrapeStickerProps {
  filled?: boolean;
  isGolden?: boolean;
  size?: "sm" | "md" | "lg";
  onClick?: () => void;
  animated?: boolean;
  delay?: number;
}

const GrapeSticker = ({ 
  filled = false, 
  isGolden = false, 
  size = "md",
  onClick,
  animated = true,
  delay = 0 
}: GrapeStickerProps) => {
  const [isHovered, setIsHovered] = useState(false);

  const sizeClasses = {
    sm: "w-6 h-6",
    md: "w-10 h-10",
    lg: "w-14 h-14",
  };

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      disabled={!onClick}
      className={cn(
        "relative rounded-full transition-all duration-300 flex items-center justify-center",
        sizeClasses[size],
        filled ? (
          isGolden 
            ? "gradient-golden shadow-golden animate-golden-shimmer" 
            : "gradient-grape shadow-grape"
        ) : (
          onClick 
            ? "bg-secondary border-2 border-dashed border-grape-light hover:border-grape-medium hover:bg-grape-light/20 animate-pulse" 
            : "bg-secondary border-2 border-dashed border-grape-light/50"
        ),
        animated && filled && "animate-grape-pop",
        isHovered && filled && "scale-110",
        onClick && "cursor-pointer hover:scale-110 active:scale-95",
        !onClick && !filled && "opacity-60",
        !onClick && "cursor-default"
      )}
      style={{ animationDelay: `${delay}ms` }}
    >
      {filled && (
        <div className={cn(
          "absolute inset-1 rounded-full",
          isGolden 
            ? "bg-gradient-to-br from-golden-light/40 to-transparent" 
            : "bg-gradient-to-br from-white/30 to-transparent"
        )} />
      )}
      {isGolden && filled && (
        <span className="text-xs font-bold text-golden-dark">✦</span>
      )}
    </button>
  );
};

export default GrapeSticker;
