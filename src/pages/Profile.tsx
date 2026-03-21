import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Header from "@/components/Header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import Badge, { getBadgeForGoldenGrapes, BadgeLevel } from "@/components/Badge";
import GrapeSticker from "@/components/GrapeSticker";
import UserAvatar from "@/components/UserAvatar";
import ProfileEditSheet from "@/components/ProfileEditSheet";
import { Pencil, LogOut, Award, Calendar, Target, UserX } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const allBadges: { level: BadgeLevel; threshold: number }[] = [
  { level: "beginner", threshold: 0 },
  { level: "trainee", threshold: 10 },
  { level: "pro", threshold: 50 },
  { level: "master", threshold: 100 },
  { level: "legend", threshold: 200 },
];

const Profile = () => {
  const { user, loading, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState<any>(null);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [leaderBlockedTeam, setLeaderBlockedTeam] = useState<string | null>(null);
  const [practiceHistory, setPracticeHistory] = useState<Date[]>([]);
  const [monthlyCount, setMonthlyCount] = useState(0);
  const [totalPractices, setTotalPractices] = useState(0);
  const [currentStreak, setCurrentStreak] = useState(0);
  const [longestStreak, setLongestStreak] = useState(0);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    } else if (user) {
      loadProfileData();
    }
  }, [user, loading]);

  const loadProfileData = async () => {
    if (!user) return;

    // Load profile
    const { data: profileData } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (profileData) {
      setProfile(profileData);
    }

    // Load all practice logs
    const { data: logs } = await supabase
      .from("practice_logs")
      .select("checked_at")
      .eq("user_id", user.id)
      .order("checked_at", { ascending: false });

    if (logs) {
      const dates = logs.map(log => new Date(log.checked_at));
      setPracticeHistory(dates);
      setTotalPractices(logs.length);

      // Calculate monthly count
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      const monthlyLogs = dates.filter(d => d >= startOfMonth);
      setMonthlyCount(monthlyLogs.length);

      // Calculate streaks
      const uniqueDays = new Set(dates.map(d => d.toDateString()));
      const sortedDays = Array.from(uniqueDays).sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
      
      let streak = 0;
      let maxStreak = 0;
      let currentDate = new Date();
      currentDate.setHours(0, 0, 0, 0);

      for (let i = 0; i < sortedDays.length; i++) {
        const logDate = new Date(sortedDays[i]);
        const expectedDate = new Date(currentDate);
        expectedDate.setDate(expectedDate.getDate() - i);
        expectedDate.setHours(0, 0, 0, 0);

        if (logDate.toDateString() === expectedDate.toDateString()) {
          streak++;
          maxStreak = Math.max(maxStreak, streak);
        } else if (i === 0) {
          // Check if yesterday
          const yesterday = new Date(currentDate);
          yesterday.setDate(yesterday.getDate() - 1);
          if (logDate.toDateString() === yesterday.toDateString()) {
            streak = 1;
          } else {
            break;
          }
        } else {
          break;
        }
      }

      setCurrentStreak(streak);
      setLongestStreak(maxStreak);
    }
  };

  const handleLogout = async () => {
    await signOut();
    toast.success("로그아웃되었습니다");
    navigate("/");
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    setIsDeleting(true);
    setLeaderBlockedTeam(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const accessToken = session?.access_token;
      if (!accessToken) throw new Error("세션이 만료되었습니다. 다시 로그인해 주세요.");

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const res = await fetch(`${supabaseUrl}/functions/v1/delete-account`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
      });

      const body = await res.json();

      if (!res.ok) {
        if (body.error === "leader_with_members") {
          setLeaderBlockedTeam(body.teamName || "팀");
          setIsDeleteDialogOpen(false);
          return;
        }
        throw new Error(body.details ?? body.error ?? "탈퇴 처리 중 오류가 발생했습니다.");
      }

      toast.success("회원 탈퇴가 완료되었습니다.");
      await signOut();
      navigate("/");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "탈퇴 처리 중 오류가 발생했습니다.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
      setIsDeleteDialogOpen(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="text-center">
          <span className="text-6xl animate-bounce">🍇</span>
          <p className="mt-4 text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  const currentBadge = getBadgeForGoldenGrapes(profile.golden_grapes || 0);
  const monthlyGoal = 20;
  const progressPercentage = (monthlyCount / monthlyGoal) * 100;

  // Get next badge info
  const nextBadge = allBadges.find(b => b.threshold > (profile.golden_grapes || 0));
  const nextBadgeNeeded = nextBadge ? nextBadge.threshold - (profile.golden_grapes || 0) : 0;

  // Generate practice history grid (last 28 days)
  const generateHistoryGrid = () => {
    const grid = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    for (let i = 27; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const isPracticed = practiceHistory.some(
        d => d.toDateString() === date.toDateString()
      );
      grid.push({ date, isPracticed });
    }
    return grid;
  };

  return (
    <div className="min-h-screen gradient-hero pb-8">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Profile Header */}
          <div className="text-center space-y-4">
            <div className="relative inline-block">
              <UserAvatar
                userId={user!.id}
                nickname={profile.nickname}
                avatarUrl={profile.avatar_url}
                avatarType={profile.avatar_type ?? "initial"}
                size="xl"
                className="shadow-grape"
              />
              <div className="absolute -bottom-2 -right-2">
                <Badge level={currentBadge} showLabel={false} size="md" />
              </div>
            </div>
            <div>
              <div className="flex items-center justify-center gap-2">
                <h1 className="text-2xl font-bold">{profile.nickname}</h1>
                <button
                  type="button"
                  onClick={() => setIsEditOpen(true)}
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  aria-label="프로필 수정"
                >
                  <Pencil className="w-4 h-4" />
                </button>
              </div>
              <p className="text-muted-foreground">{user?.email}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {new Date(profile.created_at).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long' })}부터 함께
              </p>
            </div>
          </div>

          {/* Profile Edit Sheet */}
          {user && (
            <ProfileEditSheet
              open={isEditOpen}
              onOpenChange={setIsEditOpen}
              userId={user.id}
              currentNickname={profile.nickname}
              currentAvatarUrl={profile.avatar_url}
              currentAvatarType={profile.avatar_type ?? "initial"}
              onSaved={(updated) => {
                setProfile((prev: any) => ({
                  ...prev,
                  nickname: updated.nickname,
                  avatar_url: updated.avatarUrl,
                  avatar_type: updated.avatarType,
                }));
                void refreshProfile();
              }}
            />
          )}

          {/* Stats Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card className="p-4 text-center">
              <div className="flex justify-center mb-2">
                <GrapeSticker filled size="md" />
              </div>
              <div className="text-2xl font-bold">{totalPractices}</div>
              <div className="text-xs text-muted-foreground">총 연습</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="flex justify-center mb-2">
                <GrapeSticker filled isGolden size="md" />
              </div>
              <div className="text-2xl font-bold text-golden">{profile.golden_grapes || 0}</div>
              <div className="text-xs text-muted-foreground">황금 포도</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="text-2xl mb-2">🔥</div>
              <div className="text-2xl font-bold">{currentStreak}</div>
              <div className="text-xs text-muted-foreground">연속 연습</div>
            </Card>
            <Card className="p-4 text-center">
              <div className="text-2xl mb-2">⭐</div>
              <div className="text-2xl font-bold">{longestStreak}</div>
              <div className="text-xs text-muted-foreground">최장 연속</div>
            </Card>
          </div>

          {/* Monthly Goal */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold flex items-center gap-2">
                <Target className="w-5 h-5 text-primary" />
                이번 달 목표
              </h3>
              <span className="text-sm text-muted-foreground">
                {monthlyCount}/{monthlyGoal}회
              </span>
            </div>
            <div className="h-4 rounded-full bg-muted overflow-hidden">
              <div 
                className="h-full gradient-grape rounded-full transition-all duration-500"
                style={{ width: `${Math.min(progressPercentage, 100)}%` }}
              />
            </div>
            <p className="text-sm text-muted-foreground text-center">
              {monthlyCount >= monthlyGoal 
                ? "🎉 목표 달성! 대단해요!" 
                : `${monthlyGoal - monthlyCount}회 더 연습하면 목표 달성! 💪`}
            </p>
          </Card>

          {/* Badges Collection */}
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Award className="w-5 h-5 text-primary" />
              칭호 뱃지
            </h3>
            <div className="flex justify-around">
              {allBadges.map((badge) => {
                const unlocked = (profile.golden_grapes || 0) >= badge.threshold;
                return (
                  <div 
                    key={badge.level}
                    className={unlocked ? "" : "opacity-30 grayscale"}
                  >
                    <Badge level={badge.level} size="lg" />
                  </div>
                );
              })}
            </div>
            {nextBadge && (
              <p className="text-sm text-muted-foreground text-center">
                황금 포도 {nextBadgeNeeded}개 더 모으면 "{nextBadge.level === "trainee" ? "연습생" : nextBadge.level === "pro" ? "프로" : nextBadge.level === "master" ? "마스터" : "레전드"}" 달성!
              </p>
            )}
          </Card>

          {/* Practice History */}
          <Card className="p-6 space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary" />
              최근 연습 기록
            </h3>
            <div className="grid grid-cols-7 gap-2">
              {generateHistoryGrid().map((day, i) => (
                <div
                  key={i}
                  className={`aspect-square rounded-md ${
                    day.isPracticed ? "gradient-grape" : "bg-muted"
                  }`}
                  title={`${day.date.toLocaleDateString('ko-KR')} - ${day.isPracticed ? "연습 완료" : "연습 없음"}`}
                />
              ))}
            </div>
            <div className="flex justify-end gap-4 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-sm bg-muted" /> 연습 없음
              </span>
              <span className="flex items-center gap-1">
                <div className="w-3 h-3 rounded-sm gradient-grape" /> 연습 완료
              </span>
            </div>
          </Card>

          {/* Settings */}
          <div className="flex flex-col gap-3">
            <Button variant="outline" className="w-full justify-start h-12" onClick={() => setIsEditOpen(true)}>
              <Pencil className="w-5 h-5 mr-3" />
              프로필 수정
            </Button>
            <Button 
              variant="outline" 
              className="w-full justify-start h-12 text-destructive hover:text-destructive"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5 mr-3" />
              로그아웃
            </Button>
            
            {/* Donation Link */}
            <a
              href="https://www.buymeacoffee.com/kdhkant95"
              target="_blank"
              rel="noopener noreferrer"
              className="w-full"
            >
              <Button 
                variant="ghost" 
                className="w-full justify-start h-10 text-muted-foreground hover:text-foreground"
              >
                ☕ 개발자 후원하기
              </Button>
            </a>

            <Button
              variant="ghost"
              className="w-full justify-start h-10 text-muted-foreground/60 hover:text-destructive hover:bg-destructive/5 text-sm"
              onClick={() => {
                setLeaderBlockedTeam(null);
                setIsDeleteDialogOpen(true);
              }}
            >
              <UserX className="w-4 h-4 mr-3" />
              회원 탈퇴
            </Button>
          </div>
        </div>
      </main>

      {/* 회원 탈퇴 최종 확인 다이얼로그 */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>정말로 탈퇴하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>탈퇴 시 다음 데이터가 <strong className="text-foreground">즉시, 완전히 삭제</strong>됩니다.</p>
                <ul className="list-disc list-inside space-y-1 pl-1">
                  <li>계정 및 이메일 정보</li>
                  <li>프로필 (닉네임, 아바타)</li>
                  <li>모든 연습 기록 및 포도알 기록</li>
                  <li>팀원으로 속한 모든 팀 탈퇴 처리</li>
                  <li>본인이 팀장인 팀 (팀원 없는 경우 팀 해체)</li>
                </ul>
                <p className="text-destructive font-medium pt-1">이 작업은 되돌릴 수 없습니다.</p>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                void handleDeleteAccount();
              }}
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? "탈퇴 처리 중..." : "탈퇴하기"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 팀장 차단 안내 다이얼로그 */}
      <AlertDialog open={!!leaderBlockedTeam} onOpenChange={(open) => { if (!open) setLeaderBlockedTeam(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>팀 해체 또는 리더 양도가 필요합니다</AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-2 text-sm text-muted-foreground">
                <p>
                  <strong className="text-foreground">"{leaderBlockedTeam}"</strong> 팀에 아직 팀원이 남아있어 탈퇴할 수 없습니다.
                </p>
                <p>탈퇴하려면 먼저 아래 중 하나를 진행해 주세요.</p>
                <ul className="list-disc list-inside space-y-1 pl-1">
                  <li>팀원을 모두 강퇴한 후 팀을 해체하기</li>
                  <li>팀장을 다른 팀원에게 양도하기 <span className="text-xs">(기능 준비 중)</span></li>
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogAction onClick={() => setLeaderBlockedTeam(null)}>
              확인
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Profile;
