import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import TeamMemberCard from "@/components/TeamMemberCard";
import MemberDetailModal from "@/components/MemberDetailModal";
import CreateTeamModal from "@/components/CreateTeamModal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Copy, UserPlus, Settings, Check, Save, LogOut, Link2, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import grapeShareImage from "@/GrapeShare.png";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const Team = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const teamId = searchParams.get("id");
  
  const [copied, setCopied] = useState(false);
  const [team, setTeam] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [isLeader, setIsLeader] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [maxGrapes, setMaxGrapes] = useState(30);
  const [sortBy, setSortBy] = useState<"progress" | "golden" | "name">("progress");
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [checkingMyTeam, setCheckingMyTeam] = useState(true);
  const [showNoTeamView, setShowNoTeamView] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  // teamId가 없을 때: 내 팀이 있으면 해당 팀 페이지로 이동, 없으면 팀 추가 권장 화면 표시
  useEffect(() => {
    if (loading || !user) return;
    if (teamId) {
      setCheckingMyTeam(false);
      setShowNoTeamView(false);
      loadTeamData();
      return;
    }
    const checkMyTeam = async () => {
      setCheckingMyTeam(true);
      const { data: memberships } = await supabase
        .from("team_members")
        .select("team_id")
        .eq("user_id", user.id)
        .limit(1);
      if (memberships && memberships.length > 0) {
        navigate(`/team?id=${memberships[0].team_id}`, { replace: true });
        return;
      }
      setShowNoTeamView(true);
      setCheckingMyTeam(false);
    };
    checkMyTeam();
  }, [user, loading, teamId]);

  const loadTeamData = async () => {
    if (!user || !teamId) return;

    try {
      // Check if user is a member of this team
      const { data: membership, error: memberError } = await supabase
        .from("team_members")
        .select("*")
        .eq("user_id", user.id)
        .eq("team_id", teamId)
        .maybeSingle();

      if (memberError || !membership) {
        toast.error("이 팀의 멤버가 아닙니다");
        navigate("/");
        return;
      }

      // Load team data
      const { data: teamData, error: teamError } = await supabase
        .from("teams")
        .select("*")
        .eq("id", teamId)
        .maybeSingle();

      if (teamError || !teamData) {
        toast.error("팀 정보를 불러올 수 없습니다");
        navigate("/");
        return;
      }

      setTeam(teamData);
      setMaxGrapes(teamData.max_grapes || 30);
      setIsLeader(teamData.leader_id === user.id);

      // Load team members using team_members table
      const { data: memberships } = await supabase
        .from("team_members")
        .select("user_id, profiles(*)")
        .eq("team_id", teamId);

      if (memberships) {
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);

        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const membersWithCounts = await Promise.all(
          memberships.map(async (membership) => {
            const member = membership.profiles as any;
            if (!member) return null;
            const { count } = await supabase
              .from("practice_logs")
              .select("*", { count: "exact", head: true })
              .eq("user_id", member.user_id)
              .gte("checked_at", startOfMonth.toISOString());

            const { count: todayCount } = await supabase
              .from("practice_logs")
              .select("*", { count: "exact", head: true })
              .eq("user_id", member.user_id)
              .gte("checked_at", today.toISOString());

            return {
              ...member,
              monthlyCount: count || 0,
              todayChecked: (todayCount || 0) > 0,
              todayCount: todayCount || 0,
              isCurrentUser: member.user_id === user.id,
              progress: ((member.current_grape_count || 0) / (teamData.max_grapes || 30)) * 100,
              practice_song_name: member.practice_song_name,
              practice_song_url: member.practice_song_url,
            };
          })
        );

        setTeamMembers(membersWithCounts.filter(Boolean));
      }
    } catch (err) {
      console.error("loadTeamData error:", err);
      toast.error("팀 정보를 불러오는 중 오류가 발생했습니다");
      navigate("/");
    }
  };

  const handleCreateTeam = async (name: string) => {
    if (!user) return;

    const { data: newTeam, error } = await supabase
      .from("teams")
      .insert({ name, leader_id: user.id })
      .select()
      .single();

    if (error) {
      toast.error("팀 생성에 실패했습니다");
      return;
    }

    const { error: memberError } = await supabase
      .from("team_members")
      .insert({ user_id: user.id, team_id: newTeam.id });

    if (memberError) {
      toast.error("팀 멤버 등록에 실패했습니다");
      return;
    }

    toast.success(`'${name}' 팀이 생성되었습니다!`, { description: "팀원을 초대해보세요" });
    setIsCreateModalOpen(false);
    navigate(`/team?id=${newTeam.id}`, { replace: true });
  };

  const handleJoinTeam = () => {
    const code = prompt("초대 코드를 입력하세요:");
    if (code) joinTeamByCode(code.trim());
  };

  const joinTeamByCode = async (code: string) => {
    if (!user) return;

    const { data: teamData, error } = await supabase
      .from("teams")
      .select("*")
      .eq("invite_code", code)
      .single();

    if (error || !teamData) {
      toast.error("유효하지 않은 초대 코드입니다");
      return;
    }

    const { data: existingMembership } = await supabase
      .from("team_members")
      .select("id")
      .eq("user_id", user.id)
      .eq("team_id", teamData.id)
      .single();

    if (existingMembership) {
      toast.info("이미 해당 팀의 멤버입니다");
      navigate(`/team?id=${teamData.id}`, { replace: true });
      return;
    }

    const { error: joinError } = await supabase
      .from("team_members")
      .insert({ user_id: user.id, team_id: teamData.id });

    if (joinError) {
      toast.error("팀 가입에 실패했습니다");
      return;
    }

    toast.success(`'${teamData.name}' 팀에 가입했습니다!`);
    navigate(`/team?id=${teamData.id}`, { replace: true });
  };

  const handleCopyLink = () => {
    const inviteLink = `${window.location.origin}/invite/${team?.invite_code}`;
    navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    toast.success("초대 링크가 복사되었습니다!");
    setTimeout(() => setCopied(false), 2000);
  };

  // 연습 현황 공유 URL 복사 함수 (기존 기능, 나중에 수정 가능하도록 분리)
  const handleCopyShareUrl = () => {
    const currentMember = teamMembers.find(m => m.isCurrentUser);
    if (currentMember) {
      const shareUrl = `${window.location.origin}/share/${currentMember.user_id}`;
      navigator.clipboard.writeText(shareUrl);
      toast.success("✅ 링크가 복사되었어요!", {
        description: "친구들에게 공유해보세요",
      });
    }
  };

  // 이미지 복사 함수 (모바일 호환성 개선)
  const handleCopyShareImage = async () => {
    try {
      // 이미지 파일 가져오기 (import된 이미지 URL 사용)
      const response = await fetch(grapeShareImage);
      if (!response.ok) {
        throw new Error('이미지를 불러올 수 없습니다');
      }
      
      const blob = await response.blob();
      const file = new File([blob], 'grape-share.png', { type: blob.type });
      
      // 모바일에서 Web Share API 사용 시도
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        try {
          await navigator.share({
            files: [file],
            title: '연습 현황 공유',
            text: '포도알 연습 현황을 공유합니다!',
          });
          toast.success("✅ 이미지가 공유되었어요!", {
            description: "친구들에게 공유해보세요",
          });
          return;
        } catch (shareError: any) {
          // 사용자가 공유를 취소한 경우는 정상 동작이므로 return
          if (shareError.name === 'AbortError') {
            return;
          }
          // 다른 에러는 fallback으로 진행
        }
      }
      
      // 데스크탑 또는 Web Share API가 없는 경우: Clipboard API 사용
      if (navigator.clipboard && navigator.clipboard.write) {
        try {
          const clipboardItem = new ClipboardItem({ [blob.type]: blob });
          await navigator.clipboard.write([clipboardItem]);
          toast.success("✅ 이미지가 복사되었어요!", {
            description: "친구들에게 공유해보세요",
          });
          return;
        } catch (clipboardError) {
          // Clipboard API 실패 시 fallback
          console.warn('Clipboard API 실패:', clipboardError);
        }
      }
      
      // 모든 방법 실패 시: 이미지 다운로드 제공
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'grape-share.png';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      toast.success("✅ 이미지 다운로드가 시작되었어요!", {
        description: "다운로드된 이미지를 공유해보세요",
      });
    } catch (error) {
      console.error('이미지 공유 실패:', error);
      // 최종 fallback: URL 복사
      try {
        const currentMember = teamMembers.find(m => m.isCurrentUser);
        if (currentMember) {
          const shareUrl = `${window.location.origin}/share/${currentMember.user_id}`;
          await navigator.clipboard.writeText(shareUrl);
          toast.success("✅ 링크가 복사되었어요!", {
            description: "이미지 대신 링크를 공유해보세요",
          });
        } else {
          toast.error("이미지 공유에 실패했습니다");
        }
      } catch (fallbackError) {
        toast.error("이미지 공유에 실패했습니다");
      }
    }
  };

  const handleSaveSettings = async () => {
    if (!team || !isLeader) return;

    const { error } = await supabase
      .from("teams")
      .update({ max_grapes: maxGrapes })
      .eq("id", team.id);

    if (error) {
      toast.error("설정 저장에 실패했습니다");
      return;
    }

    toast.success("팀 설정이 저장되었습니다!");
    setIsSettingsOpen(false);
    loadTeamData();
  };

  const handleLeaveTeam = async () => {
    if (!user || !teamId) return;

    // If user is the leader, check if there are other members
    if (isLeader && teamMembers.length > 1) {
      toast.error("팀장은 다른 멤버가 있을 때 팀을 나갈 수 없습니다. 팀장을 위임하거나 다른 멤버를 먼저 내보내주세요.");
      setIsLeaveDialogOpen(false);
      return;
    }

    const { error } = await supabase
      .from("team_members")
      .delete()
      .eq("user_id", user.id)
      .eq("team_id", teamId);

    if (error) {
      toast.error("팀 탈퇴에 실패했습니다");
      return;
    }

    // If user was the only member (and leader), delete the team
    if (isLeader && teamMembers.length === 1) {
      await supabase.from("teams").delete().eq("id", teamId);
    }

    toast.success("팀에서 탈퇴했습니다");
    navigate("/");
  };

  const getSortedMembers = () => {
    const sorted = [...teamMembers];
    switch (sortBy) {
      case "progress":
        return sorted.sort((a, b) => b.progress - a.progress);
      case "golden":
        return sorted.sort((a, b) => b.golden_grapes - a.golden_grapes);
      case "name":
        return sorted.sort((a, b) => a.nickname.localeCompare(b.nickname));
      default:
        return sorted;
    }
  };

  const todayCheckCount = teamMembers.filter(m => m.todayChecked).length;
  const totalMembers = teamMembers.length;
  const totalMonthlyPractices = teamMembers.reduce((sum, m) => sum + m.monthlyCount, 0);
  const totalGoldenGrapes = teamMembers.reduce((sum, m) => sum + (m.golden_grapes || 0), 0);

  // 로그인 필요
  if (!loading && !user) {
    navigate("/auth");
    return null;
  }

  // 팀이 없을 때: 새 팀 만들기 / 팀 참가 권장 화면
  if (showNoTeamView) {
    return (
      <div className="min-h-screen gradient-hero pb-24 md:pb-8">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-xl mx-auto">
            <Card className="bg-card/50 border-dashed">
              <CardContent className="py-12 text-center space-y-4">
                <div className="text-5xl">🍇</div>
                <div>
                  <h3 className="font-semibold text-lg">아직 소속된 팀이 없습니다</h3>
                  <p className="text-muted-foreground text-sm mt-1">
                    팀을 만들거나 초대 코드로 참가하세요
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                  <Button
                    className="gradient-grape shadow-grape hover:opacity-90"
                    onClick={() => setIsCreateModalOpen(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    새 팀 만들기
                  </Button>
                  <Button variant="outline" onClick={handleJoinTeam}>
                    <Users className="w-4 h-4 mr-2" />
                    팀 참가
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
        <CreateTeamModal
          open={isCreateModalOpen}
          onOpenChange={setIsCreateModalOpen}
          onCreateTeam={handleCreateTeam}
        />
      </div>
    );
  }

  // 팀 확인 중 또는 팀 데이터 로딩 중
  if (loading || checkingMyTeam || (teamId && !team)) {
    return (
      <div className="min-h-screen gradient-hero flex items-center justify-center">
        <div className="text-center">
          <span className="text-6xl animate-bounce">🍇</span>
          <p className="mt-4 text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero pb-24 md:pb-8">
      <Header />
      
      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Team Header */}
          <div className="text-center space-y-4 relative">
            {/* Share Button - Top Right */}
            <Button
              variant="outline"
              size="sm"
              className="absolute top-0 right-0"
              onClick={handleCopyShareImage}
            >
              <Link2 className="w-4 h-4 mr-2" />
              연습 현황 공유
            </Button>

            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full gradient-grape shadow-grape">
              <span className="text-4xl">🎸</span>
            </div>
            <div>
              <h1 className="text-2xl font-bold">{team.name}</h1>
              <p className="text-muted-foreground">
                {totalMembers}명의 멤버 • 오늘 {todayCheckCount}명 연습 완료
              </p>
            </div>
          </div>

          {/* Invite Card */}
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">팀원 초대하기</h3>
                <p className="text-sm text-muted-foreground">링크를 공유해서 팀원을 초대하세요</p>
              </div>
            </div>
            
            <div className="flex gap-2">
              <div className="flex-1 px-4 py-3 rounded-xl bg-muted text-sm truncate">
                {`${window.location.origin}/invite/${team.invite_code}`}
              </div>
              <Button 
                onClick={handleCopyLink}
                className={copied ? "bg-green-500 hover:bg-green-600" : "gradient-grape"}
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
          </Card>

          {/* Team Members */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">팀원 목록</h2>
              <div className="flex items-center gap-2">
                <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="progress">진행률 순</SelectItem>
                    <SelectItem value="golden">황금 포도 순</SelectItem>
                    <SelectItem value="name">이름 순</SelectItem>
                  </SelectContent>
                </Select>
                {isLeader && (
                  <Button variant="ghost" size="sm" onClick={() => setIsSettingsOpen(true)}>
                    <Settings className="w-4 h-4 mr-2" />
                    관리
                  </Button>
                )}
              </div>
            </div>

            <div className="space-y-3">
              {getSortedMembers().map((member, index) => (
                <div 
                  key={member.id} 
                  className="cursor-pointer transition-transform hover:scale-[1.01] active:scale-[0.99]"
                  onClick={() => {
                    setSelectedMember(member);
                    setIsMemberModalOpen(true);
                  }}
                >
                  <TeamMemberCard
                    name={member.nickname}
                    avatar={member.avatar_url}
                    todayChecked={member.todayChecked}
                    monthlyCount={member.monthlyCount ?? 0}
                    goldenGrapes={member.golden_grapes ?? 0}
                    currentGrapeCount={member.current_grape_count ?? 0}
                    maxGrapes={team.max_grapes ?? 30}
                    todayCount={member.todayCount ?? 0}
                    rank={sortBy === "progress" ? index + 1 : undefined}
                    isCurrentUser={member.isCurrentUser}
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Team Stats */}
          <Card className="p-6">
            <h3 className="font-semibold mb-4">이번 달 팀 통계</h3>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-primary">{totalMonthlyPractices}</div>
                <div className="text-xs text-muted-foreground">총 연습 횟수</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-golden">{totalGoldenGrapes}</div>
                <div className="text-xs text-muted-foreground">총 황금포도</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-green-500">
                  {totalMembers > 0 ? Math.round((todayCheckCount / totalMembers) * 100) : 0}%
                </div>
                <div className="text-xs text-muted-foreground">오늘 출석률</div>
              </div>
            </div>
          </Card>

          {/* Leave Team Button */}
          <Button 
            variant="outline" 
            className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => setIsLeaveDialogOpen(true)}
          >
            <LogOut className="w-4 h-4 mr-2" />
            팀 탈퇴하기
          </Button>
        </div>
      </main>

      {/* Settings Modal */}
      <Dialog open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>팀 설정</DialogTitle>
            <DialogDescription>
              팀장만 팀 설정을 변경할 수 있습니다.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="maxGrapes">포도 최대 개수</Label>
              <div className="flex items-center gap-4">
                <Input
                  id="maxGrapes"
                  type="number"
                  min={10}
                  max={100}
                  value={maxGrapes}
                  onChange={(e) => setMaxGrapes(Number(e.target.value))}
                  className="w-24"
                />
                <span className="text-sm text-muted-foreground">
                  10 ~ 100개 설정 가능
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                포도를 {maxGrapes}개 모으면 황금 포도 1개로 전환됩니다.
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsSettingsOpen(false)}>
              취소
            </Button>
            <Button onClick={handleSaveSettings} className="gradient-grape">
              <Save className="w-4 h-4 mr-2" />
              저장
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Member Detail Modal */}
      <MemberDetailModal
        open={isMemberModalOpen}
        onOpenChange={setIsMemberModalOpen}
        member={selectedMember}
        maxGrapes={team?.max_grapes || 30}
        onUpdate={loadTeamData}
      />

      {/* Leave Team Confirmation Dialog */}
      <AlertDialog open={isLeaveDialogOpen} onOpenChange={setIsLeaveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>팀을 탈퇴하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              {isLeader && teamMembers.length === 1 
                ? "마지막 멤버이므로 팀이 삭제됩니다."
                : "팀에서 탈퇴하면 해당 팀의 활동 기록은 유지되지만, 더 이상 팀 정보를 볼 수 없습니다."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleLeaveTeam}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              탈퇴하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Team;