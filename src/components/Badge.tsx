import { cn } from "@/lib/utils";

export type BadgeLevel = "beginner" | "trainee" | "pro" | "master" | "legend";

interface BadgeProps {
  level: BadgeLevel;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

const badgeConfig: Record<BadgeLevel, { label: string; emoji: string; colors: string; requirement: number }> = {
  beginner: {
    label: "시작",
    emoji: "🌱",
    colors: "from-green-400 to-green-600",
    requirement: 0,
  },
  trainee: {
    label: "연습생",
    emoji: "🎵",
    colors: "from-grape-medium to-grape-dark",
    requirement: 10,
  },
  pro: {
    label: "프로",
    emoji: "⭐",
    colors: "from-blue-400 to-purple-600",
    requirement: 50,
  },
  master: {
    label: "마스터",
    emoji: "👑",
    colors: "from-golden to-golden-dark",
    requirement: 100,
  },
  legend: {
    label: "레전드",
    emoji: "💎",
    colors: "from-pink-400 via-purple-500 to-indigo-600",
    requirement: 200,
  },
};

export const getBadgeForGoldenGrapes = (count: number): BadgeLevel => {
  if (count >= 200) return "legend";
  if (count >= 100) return "master";
  if (count >= 50) return "pro";
  if (count >= 10) return "trainee";
  return "beginner";
};

const Badge = ({ level, showLabel = true, size = "md" }: BadgeProps) => {
  const config = badgeConfig[level];
  
  const sizeClasses = {
    sm: "w-8 h-8 text-sm",
    md: "w-12 h-12 text-xl",
    lg: "w-16 h-16 text-2xl",
  };

  return (
    <div className="flex flex-col items-center gap-1">
      <div
        className={cn(
          "rounded-full flex items-center justify-center bg-gradient-to-br shadow-lg",
          sizeClasses[size],
          config.colors
        )}
      >
        <span>{config.emoji}</span>
      </div>
      {showLabel && (
        <span className="text-xs font-medium text-muted-foreground">
          {config.label}
        </span>
      )}
    </div>
  );
};

export default Badge;
