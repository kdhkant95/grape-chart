import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import UserAvatar from "@/components/UserAvatar";
import GrapeIcon from "@/components/GrapeIcon";
import { Button } from "@/components/ui/button";

const Header = () => {
  const { user, profile } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-50 w-full bg-background/80 backdrop-blur-lg border-b border-border">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-14">
          {/* Logo → 홈 */}
          <Link to="/" className="flex items-center gap-2">
            <GrapeIcon size={28} />
            <span className="font-bold text-lg text-gradient-grape">포도알</span>
          </Link>

          {/* 우측 영역 */}
          <div className="flex items-center gap-2">
            <a
              href="https://www.buymeacoffee.com/kdhkant95"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button
                variant="ghost"
                size="sm"
                className="h-8 px-3 text-sm text-muted-foreground/60 hover:text-foreground"
              >
                후원하기
              </Button>
            </a>

            {/* 로그인 / 아바타 */}
            {user && profile ? (
              <button
                type="button"
                onClick={() => navigate("/profile")}
                className="rounded-full hover:ring-2 hover:ring-primary/30 transition-all"
                aria-label="프로필"
              >
                <UserAvatar
                  userId={user.id}
                  nickname={profile.nickname}
                  avatarUrl={profile.avatarUrl}
                  avatarType={profile.avatarType}
                  size="sm"
                />
              </button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                className="h-8 px-3 text-sm rounded-lg border-primary text-primary hover:bg-primary/5"
                onClick={() => navigate("/auth")}
              >
                로그인
              </Button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
