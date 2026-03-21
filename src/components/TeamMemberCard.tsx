import { cn } from "@/lib/utils";
import Badge, { getBadgeForGoldenGrapes } from "./Badge";
import GrapeSticker from "./GrapeSticker";
import GrapeIcon from "./GrapeIcon";

interface TeamMemberCardProps {
  name: string;
  avatar?: string;
  todayChecked: boolean;
  monthlyCount: number;
  goldenGrapes: number;
  currentGrapeCount: number;
  maxGrapes: number;
  todayCount: number;
  rank?: number;
  isCurrentUser?: boolean;
}

const TeamMemberCard = ({
  name,
  avatar,
  todayChecked,
  monthlyCount,
  goldenGrapes,
  currentGrapeCount,
  maxGrapes,
  todayCount,
  rank,
  isCurrentUser = false,
}: TeamMemberCardProps) => {
  const badgeLevel = getBadgeForGoldenGrapes(goldenGrapes);

  return (
    <div
      className={cn(
        "relative p-4 rounded-2xl bg-card shadow-card transition-all duration-300 hover:shadow-lg-custom",
        isCurrentUser && "ring-2 ring-primary"
      )}
    >
      {/* Rank Badge */}
      {rank && rank <= 3 && (
        <div
          className={cn(
            "absolute -top-2 -right-2 w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
            rank === 1 && "bg-golden text-golden-dark",
            rank === 2 && "bg-gray-300 text-gray-700",
            rank === 3 && "bg-amber-600 text-amber-100"
          )}
        >
          {rank}
        </div>
      )}

      <div className="flex items-center gap-4">
        {/* Avatar */}
        <div className="relative">
          <div
            className={cn(
              "w-14 h-14 rounded-full flex items-center justify-center text-2xl",
              "bg-gradient-to-br from-grape-light to-grape-medium"
            )}
          >
            {avatar || name.charAt(0)}
          </div>
          {todayChecked && (
            <div className="absolute -bottom-1 -right-1">
              <GrapeSticker filled size="sm" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold truncate">{name}</h3>
            {isCurrentUser && (
              <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                나
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground flex-wrap">
            <span className="hidden sm:inline">이번 달 {monthlyCount}회</span>
            <span className="hidden sm:inline">•</span>
            <span className="flex items-center gap-1">
              <GrapeIcon size={14} className="inline-block" /> {currentGrapeCount}/{maxGrapes}
              {todayCount > 0 && (
                <span className="text-primary font-medium ml-1">(오늘 +{todayCount})</span>
              )}
            </span>
            <span className="hidden sm:inline">•</span>
            <span className="hidden sm:flex items-center gap-1">🏆 {goldenGrapes}</span>
          </div>
        </div>

        {/* Badge */}
        <Badge level={badgeLevel} size="sm" />
      </div>
    </div>
  );
};

export default TeamMemberCard;
