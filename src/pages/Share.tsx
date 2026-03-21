import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import GrapeBoard from "@/components/GrapeBoard";
import { supabase } from "@/integrations/supabase/client";
import { Trophy } from "lucide-react";
import GrapeIcon from "@/components/GrapeIcon";

interface ProfileData {
  nickname: string;
  avatar_url: string | null;
  current_grape_count: number;
  golden_grapes: number;
}

const Share = () => {
  const { userId } = useParams<{ userId: string }>();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [todayCount, setTodayCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const maxGrapes = 30; // Default max grapes for display

  useEffect(() => {
    if (userId) {
      loadProfile();
    }
  }, [userId]);

  useEffect(() => {
    // Update OG meta tags dynamically
    if (profile) {
      document.title = `${profile.nickname}님의 연습 현황 | 포도 스티커`;
      
      // Update or create meta tags
      updateMetaTag("og:title", `${profile.nickname}님의 연습 현황`);
      updateMetaTag("og:description", `🍇 포도알 ${profile.current_grape_count}개 수집 중 | 황금 포도 ${profile.golden_grapes}개 획득!`);
      updateMetaTag("og:type", "website");
      updateMetaTag("og:url", window.location.href);
    }
  }, [profile]);

  const updateMetaTag = (property: string, content: string) => {
    let meta = document.querySelector(`meta[property="${property}"]`) as HTMLMetaElement;
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("property", property);
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", content);
  };

  const loadProfile = async () => {
    if (!userId) return;
    setLoading(true);

    const { data, error: profileError } = await supabase
      .from("profiles")
      .select("nickname, avatar_url, current_grape_count, golden_grapes")
      .eq("user_id", userId)
      .maybeSingle();

    if (profileError || !data) {
      setError(true);
      setLoading(false);
      return;
    }
    
    setProfile(data);

    // Get today's practice count
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const { count } = await supabase
      .from("practice_logs")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .gte("checked_at", today.toISOString());

    setTodayCount(count || 0);
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="text-center">
          <GrapeIcon size={64} className="animate-bounce" />
          <p className="mt-4 text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="text-center space-y-4">
          <span className="text-6xl">😢</span>
          <h1 className="text-2xl font-bold">사용자를 찾을 수 없습니다</h1>
          <p className="text-muted-foreground">
            링크가 잘못되었거나 사용자가 존재하지 않습니다.
          </p>
          <Link to="/auth">
            <Button className="gradient-grape">
              포도 스티커 시작하기
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  const progress = Math.round((profile.current_grape_count / maxGrapes) * 100);

  return (
    <div className="min-h-screen gradient-hero pb-8">
      {/* Header */}
      <header className="py-6 text-center">
        <Link to="/" className="inline-flex items-center gap-2">
          <GrapeIcon size={32} />
          <span className="font-bold text-xl text-gradient-grape">포도 스티커</span>
        </Link>
      </header>

      <main className="container mx-auto px-4">
        <div className="max-w-md mx-auto space-y-6">
          {/* Profile Card */}
          <Card className="p-6 text-center space-y-4">
            <Avatar className="w-24 h-24 mx-auto border-4 border-primary/20">
              <AvatarImage src={profile.avatar_url || undefined} />
              <AvatarFallback className="text-3xl bg-primary/10">
                {profile.nickname.charAt(0)}
              </AvatarFallback>
            </Avatar>

            <div>
              <h1 className="text-2xl font-bold">{profile.nickname}</h1>
              <p className="text-muted-foreground">열심히 연습 중! 🎸</p>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-4 rounded-xl bg-primary/10">
                <div className="text-2xl font-bold text-primary">
                  {profile.current_grape_count}/{maxGrapes}
                  {todayCount > 0 && (
                    <span className="text-sm font-medium ml-1">(오늘 +{todayCount})</span>
                  )}
                </div>
                <div className="text-sm text-muted-foreground">현재 진척도</div>
              </div>
              <div className="p-4 rounded-xl bg-golden/10">
                <div className="flex items-center justify-center gap-1 text-2xl font-bold text-golden-dark">
                  <Trophy className="w-5 h-5" />
                  {profile.golden_grapes}
                </div>
                <div className="text-sm text-muted-foreground">황금 포도</div>
              </div>
            </div>
          </Card>

          {/* Grape Board */}
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-center mb-4">
              <span className="inline-flex items-center gap-1.5"><GrapeIcon size={20} />포도 보드</span>
            </h2>
            <GrapeBoard
              totalSlots={maxGrapes}
              filledCount={profile.current_grape_count}
              goldenGrapes={profile.golden_grapes}
              canClick={false}
            />
          </Card>

          {/* Progress Bar */}
          <Card className="p-6">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="font-medium">황금 포도까지</span>
                <span className="text-muted-foreground">{progress}%</span>
              </div>
              <div className="h-3 rounded-full bg-muted overflow-hidden">
                <div 
                  className="h-full gradient-grape rounded-full transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground text-center pt-2">
                {maxGrapes - profile.current_grape_count}개 더 모으면 황금 포도!
              </p>
            </div>
          </Card>

          {/* CTA Button */}
          <Link to="/auth" className="block">
            <Button 
              size="lg" 
              className="w-full h-14 text-lg font-bold gradient-grape shadow-grape hover:opacity-90"
            >
              <span className="inline-flex items-center gap-2"><GrapeIcon size={20} />나도 연습 시작하기</span>
            </Button>
          </Link>

          <p className="text-center text-sm text-muted-foreground">
            팀원들과 함께 연습 습관을 만들어보세요!
          </p>
        </div>
      </main>
    </div>
  );
};

export default Share;
