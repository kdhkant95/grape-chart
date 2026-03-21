import { useState } from "react";
import { cn } from "@/lib/utils";

import grapeChecked  from "@/assets/grape/grape-checked@2x.png";
import grapeDisabled from "@/assets/grape/grape-disabled@2x.png";
import grapeEnabled  from "@/assets/grape/grape-enabled@2x.png";
import grapeEnabledHover from "@/assets/grape/grape-enabled-hover@2x.png";
import grapePressed  from "@/assets/grape/grape-pressed@2x.png";

interface GrapeStickerProps {
  filled?: boolean;
  isGolden?: boolean;
  size?: "sm" | "md" | "lg";
  customSizePx?: number;
  onClick?: () => void;
  animated?: boolean;
  delay?: number;
}

const GrapeSticker = ({
  filled = false,
  isGolden = false,
  size = "md",
  customSizePx,
  onClick,
  animated = true,
  delay = 0,
}: GrapeStickerProps) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isActive, setIsActive] = useState(false);

  // 기준 표시 크기 (px)
  const basePx = customSizePx ?? (size === "sm" ? 24 : size === "lg" ? 56 : 32);

  // ── checked (filled, not golden) ──────────────────────────────────────────
  if (filled && !isGolden) {
    return (
      <button
        type="button"
        disabled={!onClick}
        onClick={onClick}
        className={cn(
          "p-0 border-0 outline-none appearance-none bg-transparent leading-none block flex-shrink-0",
          animated && "animate-grape-pop",
          onClick ? "cursor-pointer" : "cursor-default",
        )}
        style={{ width: basePx, height: basePx, animationDelay: `${delay}ms` }}
      >
        <img
          src={grapeChecked}
          alt=""
          draggable={false}
          style={{ width: basePx, height: basePx, display: "block", objectFit: "contain" }}
        />
      </button>
    );
  }

  // ── golden ────────────────────────────────────────────────────────────────
  if (filled && isGolden) {
    return (
      <button
        type="button"
        disabled={!onClick}
        onClick={onClick}
        className={cn(
          "relative rounded-full flex items-center justify-center p-0 border-0 outline-none appearance-none leading-none",
          "animate-golden-shimmer",
          animated && "animate-grape-pop",
          onClick ? "cursor-pointer" : "cursor-default",
        )}
        style={{
          width: basePx,
          height: basePx,
          animationDelay: `${delay}ms`,
          background: "linear-gradient(135deg, #f5a623 0%, #f8d56b 50%, #f5a623 100%)",
          backgroundSize: "200% 100%",
        }}
      >
        <span className="relative text-xs font-bold text-amber-900">✦</span>
      </button>
    );
  }

  // ── enabled (next-to-fill, 클릭 가능) ────────────────────────────────────
  if (onClick) {
    // 상태에 따라 이미지 선택
    const sprite = isActive ? grapePressed : isHovered ? grapeEnabledHover : grapeEnabled;
    // hover 시 enabled-hover 이미지(38px)를 자연 크기로 표시하되, 컨테이너는 basePx 고정
    // → transform scale로 layout shift 없이 확대
    const scale = isActive ? 0.93 : isHovered ? 38 / 34 : 1; // 38/34 ≈ 1.118

    return (
      <button
        type="button"
        onClick={onClick}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => { setIsHovered(false); setIsActive(false); }}
        onMouseDown={() => setIsActive(true)}
        onMouseUp={() => setIsActive(false)}
        onTouchStart={() => setIsActive(true)}
        onTouchEnd={() => { setIsActive(false); setIsHovered(false); }}
        className="p-0 border-0 outline-none appearance-none bg-transparent leading-none block flex-shrink-0 cursor-pointer"
        style={{
          width: basePx,
          height: basePx,
          transition: "transform 120ms ease",
          transform: `scale(${scale})`,
        }}
      >
        <img
          src={sprite}
          alt=""
          draggable={false}
          style={{ width: basePx, height: basePx, display: "block", objectFit: "contain" }}
        />
      </button>
    );
  }

  // ── disabled (색칠 안 됨, 클릭 불가) ─────────────────────────────────────
  return (
    <div
      className="flex-shrink-0 block"
      style={{ width: basePx, height: basePx }}
    >
      <img
        src={grapeDisabled}
        alt=""
        draggable={false}
        style={{ width: basePx, height: basePx, display: "block", objectFit: "contain" }}
      />
    </div>
  );
};

export default GrapeSticker;
