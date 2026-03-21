import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import Header from "@/components/Header";
import CreateTeamModal from "@/components/CreateTeamModal";
import { Plus, Users, ArrowRight, Crown } from "lucide-react";
import GrapeIcon from "@/components/GrapeIcon";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

interface Team {
  id: string;
  name: string;
  max_grapes: number;
  invite_code: string;
  leader_id: string;
  avatar_url?: string | null;
  memberCount?: number;
  activeGoalCount?: number;
}

interface Profile {
  id: string;
  user_id: string;
  nickname: string;
  avatar_url?: string;
  golden_grapes: number;
  current_grape_count: number;
  practice_song_name?: string;
  practice_song_url?: string;
}

const Index = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  const [teams, setTeams] = useState<Team[]>([]);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingTeams, setLoadingTeams] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  useEffect(() => {
    if (!loading && user) {
      loadUserData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, loading]);

  const loadUserData = async () => {
    if (!user) return;
    setLoadingTeams(true);

    // Load profile - 없으면 자동 생성
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (profileError) {
      console.error("Profile load error:", profileError);
    }

    // profile이 없으면 생성
    if (!profileData) {
      const nickname =
        user.user_metadata?.nickname || user.email?.split("@")[0] || "사용자";
      const { data: newProfile, error: createError } = await supabase
        .from("profiles")
        .insert({
          user_id: user.id,
          nickname,
        })
        .select()
        .single();

      if (createError) {
        console.error("Profile creation error:", createError);
        toast.error("프로필 생성 중 오류가 발생했습니다");
      } else if (newProfile) {
        setProfile(newProfile);
      }
    } else {
      setProfile(profileData);
    }

    // Load teams where user is a member using team_members table
    const { data: teamMemberships } = await supabase
      .from("team_members")
      .select("team_id, teams(*)")
      .eq("user_id", user.id);

    if (teamMemberships && teamMemberships.length > 0) {
      // Get member counts + active goal counts for each team
      const today = new Date().toISOString().split("T")[0];
      const teamsWithCounts = await Promise.all(
        teamMemberships.map(async (membership) => {
          const team = membership.teams as Team;
          const [{ count: memberCount }, { count: activeGoalCount }] = await Promise.all([
            supabase
              .from("team_members")
              .select("*", { count: "exact", head: true })
              .eq("team_id", team.id),
            supabase
              .from("practice_goals")
              .select("*", { count: "exact", head: true })
              .eq("team_id", team.id)
              .lte("start_date", today)
              .gte("end_date", today),
          ]);

          return {
            ...team,
            memberCount: memberCount || 0,
            activeGoalCount: activeGoalCount || 0,
          };
        }),
      );

      setTeams(teamsWithCounts);
    } else {
      setTeams([]);
    }

    setLoadingTeams(false);
  };

  const handleCreateTeam = async (name: string) => {
    if (!user) return;

    const { data: team, error } = await supabase
      .from("teams")
      .insert({
        name,
        leader_id: user.id,
      })
      .select()
      .single();

    if (error) {
      toast.error("팀 생성에 실패했습니다");
      return;
    }

    // Add creator as team member
    const { error: memberError } = await supabase.from("team_members").insert({
      user_id: user.id,
      team_id: team.id,
    });

    if (memberError) {
      toast.error("팀 멤버 등록에 실패했습니다");
      return;
    }

    toast.success(`'${name}' 팀이 생성되었습니다!`, {
      description: "팀원을 초대해보세요",
    });
    loadUserData();
  };

  const handleJoinTeam = () => {
    const code = prompt("초대 코드를 입력하세요:");
    if (code) {
      joinTeamByCode(code);
    }
  };

  const joinTeamByCode = async (code: string) => {
    if (!user) return;

    const { data: team, error } = await supabase
      .from("teams")
      .select("*")
      .eq("invite_code", code)
      .single();

    if (error || !team) {
      toast.error("유효하지 않은 초대 코드입니다");
      return;
    }

    // Check if already a member
    const { data: existingMembership } = await supabase
      .from("team_members")
      .select("id")
      .eq("user_id", user.id)
      .eq("team_id", team.id)
      .single();

    if (existingMembership) {
      toast.info("이미 해당 팀의 멤버입니다");
      return;
    }

    // Join the team
    const { error: joinError } = await supabase.from("team_members").insert({
      user_id: user.id,
      team_id: team.id,
    });

    if (joinError) {
      toast.error("팀 가입에 실패했습니다");
      return;
    }

    toast.success(`'${team.name}' 팀에 가입했습니다!`);
    loadUserData();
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

  if (!user) {
    return null; // Will redirect to /auth
  }

  return (
    <div className="min-h-screen gradient-hero pb-8">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Welcome Section */}
          <div className="text-center space-y-2 animate-fade-in">
            <h1 className="text-2xl font-bold">
              안녕하세요,{" "}
              <span className="text-gradient-grape">
                {profile?.nickname || "연습생"}님
              </span>
              !
            </h1>
            <p className="text-muted-foreground text-sm">
              {(() => {
                const quotes = [
                  "오늘도 한 알씩, 포도송이를 완성해봐요 🎵",
                  "꾸준한 연습이 실력을 만들어요 💪",
                  "작은 연습이 쌓여 큰 무대가 돼요 🎸",
                  "오늘의 연습이 내일의 자신감이에요 ✨",
                  "함께 연습하면 더 멀리 갈 수 있어요 🤝",
                  "포도알 하나하나가 당신의 노력이에요 🍇",
                  "오늘도 최선을 다해봐요, 응원해요! 🌟",
                  "연습은 배신하지 않아요 🎶",
                  "지금 이 순간도 실력이 늘고 있어요 📈",
                  "팀원들과 함께라면 무엇이든 가능해요 🎼",
                ];
                const idx = new Date().getDate() % quotes.length;
                return quotes[idx];
              })()}
            </p>
          </div>

          {/* Teams Section */}
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />내 팀
              </h2>
            </div>

            {loadingTeams ? (
              <div className="text-center py-8">
                <GrapeIcon size={40} className="animate-bounce" />
                <p className="mt-2 text-muted-foreground">팀 정보 로딩 중...</p>
              </div>
            ) : teams.length === 0 ? (
              <Card className="bg-card/50 border-dashed">
                <CardContent className="py-12 text-center space-y-4">
                  <GrapeIcon size={52} />
                  <div>
                    <h3 className="font-semibold text-lg">
                      아직 소속된 팀이 없습니다
                    </h3>
                    <p className="text-muted-foreground text-sm mt-1">
                      팀을 만들거나 초대 코드로 참가하세요
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
                    <Button
                      className="gradient-grape shadow-grape hover:opacity-90"
                      onClick={() => setIsCreateModalOpen(true)}
                    >
                      <Plus className="w-4 h-4 mr-2" />팀 만들기
                    </Button>
                    <Button variant="outline" onClick={handleJoinTeam}>
                      <Users className="w-4 h-4 mr-2" />
                      초대 코드로 참가
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <div className="flex flex-col" style={{ gap: "8px" }}>
                {teams.map((team) => (
                  <Link key={team.id} to={`/team?id=${team.id}`}>
                    <Card className="bg-card hover:bg-accent/50 transition-colors cursor-pointer">
                      <CardContent className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full gradient-grape shadow-grape flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {team.avatar_url ? (
                              <img
                                src={team.avatar_url}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span style={{ fontSize: "22px", lineHeight: 1 }}>🎸</span>
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h3 className="font-semibold">{team.name}</h3>
                              {team.leader_id === user.id && (
                                <Crown className="w-4 h-4 text-yellow-500" />
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {team.memberCount}명의 멤버
                              {(team.activeGoalCount ?? 0) > 0 && (
                                <span className="ml-2 font-medium" style={{ color: "#C698F5" }}>
                                  · {team.activeGoalCount}개 진행중
                                </span>
                              )}
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-5 h-5 text-muted-foreground" />
                      </CardContent>
                    </Card>
                  </Link>
                ))}

                {/* Add more teams buttons */}
                <div className="flex gap-3 pt-4">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setIsCreateModalOpen(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" />새 팀 만들기
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={handleJoinTeam}
                  >
                    <Users className="w-4 h-4 mr-2" />팀 참가
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      </main>

      <CreateTeamModal
        open={isCreateModalOpen}
        onOpenChange={setIsCreateModalOpen}
        onCreateTeam={handleCreateTeam}
      />
    </div>
  );
};

export default Index;
