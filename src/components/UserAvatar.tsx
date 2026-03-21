import { cn } from "@/lib/utils";
import bamtiImg from "@/assets/grape/grape-bamti.png";

const AVATAR_COLORS = [
  "#995CD6", "#E84A6F", "#E8913A", "#3A8FE8",
  "#4AB87E", "#F0B429", "#8B5CF6", "#EC4899",
];

/** userId를 기반으로 일관된 배경 색상 반환 */
export const getAvatarColor = (userId: string): string => {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
};

/** 벌칙 만료까지 남은 일수 (0이면 만료) */
export const getPenaltyDaysLeft = (penaltyExpiresAt?: string | null): number => {
  if (!penaltyExpiresAt) return 0;
  const diff = new Date(penaltyExpiresAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
};

const SIZE_MAP = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 56,
  xl: 72,
} as const;

interface UserAvatarProps {
  userId: string;
  nickname: string;
  avatarUrl?: string | null;
  avatarType?: "image" | "initial";
  /** 팀 컨텍스트 벌칙 여부. prop이 없으면 절대 벌칙 표시 안 함 (팀 격리) */
  isPenalty?: boolean;
  /** 벌칙 만료 시각 ISO string. 만료됐으면 일반 아바타 표시 */
  penaltyExpiresAt?: string | null;
  /** D-N 뱃지 표시 여부 (기본 true) */
  showPenaltyBadge?: boolean;
  size?: keyof typeof SIZE_MAP;
  className?: string;
}

const UserAvatar = ({
  userId,
  nickname,
  avatarUrl,
  avatarType = "initial",
  isPenalty = false,
  penaltyExpiresAt,
  showPenaltyBadge = true,
  size = "md",
  className,
}: UserAvatarProps) => {
  const px = SIZE_MAP[size];
  const fontSize = px <= 24 ? 10 : px <= 32 ? 12 : px <= 40 ? 15 : px <= 56 ? 20 : 28;

  const daysLeft = getPenaltyDaysLeft(penaltyExpiresAt);
  // 만료 시각이 지났으면 벌칙 해제
  const activePenalty = isPenalty && daysLeft > 0;

  // ── 1) 벌칙 상태: 밤티 포도 이미지 (팀 스코프에서만) ──────────────
  if (activePenalty) {
    const badgePx = Math.max(16, Math.round(px * 0.4));
    const badgeFontPx = Math.max(8, Math.round(badgePx * 0.55));

    return (
      <div className={cn("relative flex-shrink-0 inline-flex", className)}>
        {/* 밤티 포도 아바타 */}
        <div
          className="rounded-full overflow-hidden ring-2 ring-[#7B3F00]"
          style={{ width: px, height: px }}
          title={`${nickname} (밤티 포도 D-${daysLeft})`}
        >
          <img
            src={bamtiImg}
            alt="밤티 포도"
            draggable={false}
            style={{ width: px, height: px, objectFit: "cover" }}
          />
        </div>

        {/* D-N 뱃지 */}
        {showPenaltyBadge && (
          <div
            className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-full bg-[#7B3F00] text-white font-bold leading-none"
            style={{ width: badgePx, height: badgePx, fontSize: badgeFontPx }}
            aria-label={`벌칙 ${daysLeft}일 남음`}
          >
            {daysLeft}
          </div>
        )}
      </div>
    );
  }

  // ── 2) 유저 업로드 이미지 ─────────────────────────────────────────
  if (avatarType === "image" && avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={nickname}
        draggable={false}
        className={cn("rounded-full flex-shrink-0 object-cover", className)}
        style={{ width: px, height: px }}
      />
    );
  }

  // ── 3) 이니셜 기본 아바타 ─────────────────────────────────────────
  const letter = (nickname ?? "?").charAt(0).toUpperCase();
  const bg = getAvatarColor(userId);

  return (
    <div
      className={cn("rounded-full flex-shrink-0 flex items-center justify-center font-bold text-white", className)}
      style={{ width: px, height: px, backgroundColor: bg, fontSize }}
      title={nickname}
    >
      {letter}
    </div>
  );
};

export default UserAvatar;
