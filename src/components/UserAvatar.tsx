import { cn } from "@/lib/utils";
import grapeDisabled from "@/assets/grape/grape-disabled@2x.png";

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
  /** 팀 컨텍스트에서의 벌칙 여부 (밤티 포도). 이 prop이 없으면 절대 벌칙 표시 안 함 */
  isPenalty?: boolean;
  size?: keyof typeof SIZE_MAP;
  className?: string;
}

const UserAvatar = ({
  userId,
  nickname,
  avatarUrl,
  avatarType = "initial",
  isPenalty = false,
  size = "md",
  className,
}: UserAvatarProps) => {
  const px = SIZE_MAP[size];
  const fontSize = px <= 24 ? 10 : px <= 32 ? 12 : px <= 40 ? 15 : px <= 56 ? 20 : 28;

  // 1) 벌칙 상태: 포도알 이미지로 표시 (팀 스코프)
  if (isPenalty) {
    return (
      <div
        className={cn("rounded-full overflow-hidden flex-shrink-0 flex items-center justify-center bg-[#F2EEF6]", className)}
        style={{ width: px, height: px }}
        title={`${nickname} (벌칙 중)`}
      >
        <img
          src={grapeDisabled}
          alt="벌칙"
          draggable={false}
          style={{ width: px * 0.75, height: px * 0.75, objectFit: "contain" }}
        />
      </div>
    );
  }

  // 2) 유저 업로드 이미지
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

  // 3) 이니셜 기본 아바타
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
