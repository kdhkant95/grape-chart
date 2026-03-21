import { useMemo, useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Header from "@/components/Header";
import TeamMemberCard from "@/components/TeamMemberCard";
import MemberDetailModal from "@/components/MemberDetailModal";
import CreateTeamModal from "@/components/CreateTeamModal";
import CreatePracticeGoalModal from "@/components/CreatePracticeGoalModal";
import GrapeBoard from "@/components/GrapeBoard";
import UserAvatar, { getPenaltyDaysLeft } from "@/components/UserAvatar";
import GrapeIcon from "@/components/GrapeIcon";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Copy, UserPlus, Settings, Check, Save, LogOut, Link2, Plus, Users, Trash2, UserX, CalendarDays, Clock, Pencil } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import grapeShareImage from "@/GrapeShare.png";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import useEmblaCarousel from "embla-carousel-react";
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

  // Designer-friendly local preview mode (no DB migrations required)
  // - Enable explicitly via VITE_USE_MOCK_DATA
  // - Or auto-fallback for "Test" team when backend tables/RPC are missing
  const useMockDataFlag =
    String(import.meta.env.VITE_USE_MOCK_DATA ?? "").toLowerCase() === "true" ||
    String(import.meta.env.VITE_USE_MOCK_DATA ?? "") === "1";

  const makeMockGoals = (tid: string) => [
    {
      id: "mock-goal-10",
      team_id: tid,
      name: "10알 목표",
      start_date: "2026-03-26",
      end_date: "2026-03-31",
      grape_count: 10,
      description: "디자인 확인용 목데이터(10알)",
      created_at: new Date().toISOString(),
    },
    {
      id: "mock-goal-20",
      team_id: tid,
      name: "20알 목표",
      start_date: "2026-03-26",
      end_date: "2026-03-31",
      grape_count: 20,
      description: "디자인 확인용 목데이터(20알)",
      created_at: new Date(Date.now() - 1000 * 60).toISOString(),
    },
    {
      id: "mock-goal-30",
      team_id: tid,
      name: "30알 목표",
      start_date: "2026-03-26",
      end_date: "2026-03-31",
      grape_count: 30,
      description: "디자인 확인용 목데이터(30알)",
      created_at: new Date(Date.now() - 1000 * 120).toISOString(),
    },
  ];

  const isMissingBackendForGoals = (err: any) => {
    const msg = String(err?.message ?? "");
    const code = String(err?.code ?? "");
    return (
      code === "42P01" || // relation does not exist
      code === "42883" || // function does not exist
      /practice_goals.*does not exist/i.test(msg) ||
      /practice_goal_logs.*does not exist/i.test(msg) ||
      /get_goal_participants.*does not exist/i.test(msg) ||
      /add_goal_log.*does not exist/i.test(msg) ||
      /Could not find the table/i.test(msg)
    );
  };
  
  const [copied, setCopied] = useState(false);
  const [team, setTeam] = useState<any>(null);
  const [teamMembers, setTeamMembers] = useState<any[]>([]);
  const [practiceGoals, setPracticeGoals] = useState<any[]>([]);
  const [isPracticeModalOpen, setIsPracticeModalOpen] = useState(false);
  const [goalToDelete, setGoalToDelete] = useState<any>(null);
  const [isDeleteGoalDialogOpen, setIsDeleteGoalDialogOpen] = useState(false);
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [goalParticipants, setGoalParticipants] = useState<any[]>([]);
  const [selectedParticipantId, setSelectedParticipantId] = useState<string | null>(null);
  const [goalCountsByUser, setGoalCountsByUser] = useState<Record<string, number>>({});
  // 목표별 진행 데이터 캐시 (카드 전환 시 flash 방지)
  const [goalProgressCache, setGoalProgressCache] = useState<Record<string, {
    participants: any[];
    countsByUser: Record<string, number>;
    participantId: string | null;
  }>>({});
  const [shareEmphasis, setShareEmphasis] = useState(false);
  const [isLeader, setIsLeader] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [maxGrapes, setMaxGrapes] = useState(30);
  const [sortBy, setSortBy] = useState<"progress" | "golden" | "name">("progress");
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [isMemberModalOpen, setIsMemberModalOpen] = useState(false);
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState(false);
  const [isDisbandDialogOpen, setIsDisbandDialogOpen] = useState(false);
  const [checkingMyTeam, setCheckingMyTeam] = useState(true);
  const [showNoTeamView, setShowNoTeamView] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"progress" | "goals" | "members">("progress");
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: false, align: "center" });
  const [goalIndex, setGoalIndex] = useState(0);
  const [memberPage, setMemberPage] = useState(1);
  const MEMBERS_PER_PAGE = 10;
  const [goalsPage, setGoalsPage] = useState(1);
  const [goalsSortOrder, setGoalsSortOrder] = useState<"newest" | "oldest">("newest");
  const GOALS_PER_PAGE = 8;

  // 밤티 포도 벌칙 알림 팝업 (벌칙 받은 본인에게 표시)
  const [myPenaltyNoticeOpen, setMyPenaltyNoticeOpen] = useState(false);
  const [myPenaltyDaysLeft, setMyPenaltyDaysLeft] = useState(0);

  // 참여자 칩 더보기
  const [chipsExpanded, setChipsExpanded] = useState(false);

  // 밤티 포도 벌칙 부여 팝업
  const [penaltyGoalId, setPenaltyGoalId] = useState<string | null>(null);
  const [penaltyTarget, setPenaltyTarget] = useState<any>(null);
  const [penaltyConfirmOpen, setPenaltyConfirmOpen] = useState(false);
  const [penaltyGranting, setPenaltyGranting] = useState(false);

  // 팀 프로필 편집 팝업
  const [isTeamEditOpen, setIsTeamEditOpen] = useState(false);
  const [teamEditName, setTeamEditName] = useState("");
  const [teamEditBio, setTeamEditBio] = useState("");
  const [teamEditAvatarUrl, setTeamEditAvatarUrl] = useState<string | null>(null);
  const [teamEditAvatarFile, setTeamEditAvatarFile] = useState<File | null>(null);
  const [teamEditSaving, setTeamEditSaving] = useState(false);

  // 전체 연습 팝업
  const [popupGoal, setPopupGoal] = useState<any>(null);
  const [popupParticipants, setPopupParticipants] = useState<any[]>([]);
  const [popupCountsByUser, setPopupCountsByUser] = useState<Record<string, number>>({});
  const [popupSelectedParticipantId, setPopupSelectedParticipantId] = useState<string | null>(null);
  const [popupLoading, setPopupLoading] = useState(false);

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

      if (teamError) {
        toast.error("팀 정보를 불러올 수 없습니다");
        navigate("/");
        return;
      }

      if (!teamData) {
        toast.error("팀이 해체되었습니다");
        navigate("/");
        return;
      }

      setTeam(teamData);
      setMaxGrapes(teamData.max_grapes || 30);
      setIsLeader(teamData.leader_id === user.id);

      if (useMockDataFlag && teamData.name === "Test") {
        const mockGoals = makeMockGoals(teamId);
        setPracticeGoals(mockGoals);
        setSelectedGoalId((prev) => prev ?? mockGoals[0]?.id ?? null);
      } else {
        const { data: goalData, error: goalError } = await supabase
          .from("practice_goals")
          .select("*")
          .eq("team_id", teamId)
          .order("created_at", { ascending: false });

        if (goalError) {
          console.error("Practice goals load error:", goalError);
          // auto-fallback for designers when backend is not ready
          if (teamData.name === "Test" && isMissingBackendForGoals(goalError)) {
            const mockGoals = makeMockGoals(teamId);
            setPracticeGoals(mockGoals);
            setSelectedGoalId((prev) => prev ?? mockGoals[0]?.id ?? null);
          }
        } else {
          setPracticeGoals(goalData ?? []);
          const first = (goalData ?? [])[0];
          setSelectedGoalId((prev) => prev ?? first?.id ?? null);
        }
      }

      // Load team members using team_members table
      const { data: memberships } = await (supabase as any)
        .from("team_members")
        .select("user_id, joined_at, is_penalty, penalty_expires_at, profiles(*)")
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

            const { data: lastLog } = await supabase
              .from("practice_logs")
              .select("checked_at")
              .eq("user_id", member.user_id)
              .order("checked_at", { ascending: false })
              .limit(1)
              .maybeSingle();

            return {
              ...member,
              joined_at: (membership as any).joined_at ?? null,
              last_visited_at: lastLog?.checked_at ?? null,
              is_penalty: (membership as any).is_penalty ?? false,
              penalty_expires_at: (membership as any).penalty_expires_at ?? null,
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

        const validMembers = membersWithCounts.filter(Boolean);
        setTeamMembers(validMembers);

        // 내 벌칙 알림: 세션당 1회만 표시
        const me = validMembers.find((m: any) => m?.user_id === user.id);
        if (me && me.is_penalty) {
          const daysLeft = getPenaltyDaysLeft(me.penalty_expires_at);
          if (daysLeft > 0) {
            const sessionKey = `penalty_noticed_${teamId}_${me.penalty_expires_at}`;
            if (!sessionStorage.getItem(sessionKey)) {
              sessionStorage.setItem(sessionKey, "1");
              setMyPenaltyDaysLeft(daysLeft);
              setMyPenaltyNoticeOpen(true);
            }
          }
        }
      }
    } catch (err) {
      console.error("loadTeamData error:", err);
      toast.error("팀 정보를 불러오는 중 오류가 발생했습니다");
      navigate("/");
    }
  };

  // 팀 삭제(해체) 감지: 팀원이 팀 화면을 보고 있을 때 팀이 삭제되면 알림 후 이동
  useEffect(() => {
    if (!user || !teamId) return;

    const channel = supabase
      .channel(`team-delete-${teamId}`)
      .on(
        "postgres_changes",
        {
          event: "DELETE",
          schema: "public",
          table: "teams",
          filter: `id=eq.${teamId}`,
        },
        () => {
          toast.error("팀이 해체되었습니다");
          navigate("/");
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [user, teamId, navigate]);

  const selectedGoal = useMemo(
    () => practiceGoals.find((g) => g.id === selectedGoalId) ?? practiceGoals[0] ?? null,
    [practiceGoals, selectedGoalId],
  );

  useEffect(() => {
    if (!emblaApi) return;
    const onSelect = () => {
      const idx = emblaApi.selectedScrollSnap();
      setGoalIndex(idx);
      const g = practiceGoals[idx];
      if (g?.id && g.id !== selectedGoalId) {
        setSelectedGoalId(g.id);
        // 캐시가 있으면 즉시 복원 → flash 없음, 없으면 null 유지 후 fetch가 설정
        setGoalProgressCache((cache) => {
          const cached = cache[g.id];
          if (cached) {
            setGoalParticipants(cached.participants);
            setGoalCountsByUser(cached.countsByUser);
            setSelectedParticipantId(cached.participantId);
          } else {
            setSelectedParticipantId(null);
          }
          return cache;
        });
      }
    };
    emblaApi.on("select", onSelect);
    onSelect();
    return () => {
      emblaApi.off("select", onSelect);
    };
  }, [emblaApi, practiceGoals, selectedGoalId]);

  useEffect(() => {
    if (!emblaApi) return;
    const idx = practiceGoals.findIndex((g) => g.id === selectedGoalId);
    if (idx >= 0 && idx !== goalIndex) {
      emblaApi.scrollTo(idx);
    }
  }, [emblaApi, practiceGoals, selectedGoalId, goalIndex]);

  useEffect(() => {
    if (!selectedGoal?.id) return;
    setSelectedGoalId(selectedGoal.id);
  }, [selectedGoal?.id]);

  /** 목표의 진행 상태를 반환하는 단일 진실 소스 */
  /** 포도 개수에 따라 스티커 크기/간격 결정 (적은 포도일수록 크게 표시) */
  const getGrapeStickerSize = (grapeCount: number): { stickerSizePx: number; gapPx: number } => {
    if (grapeCount <= 10) return { stickerSizePx: 56, gapPx: 10 };
    if (grapeCount <= 20) return { stickerSizePx: 36, gapPx: 7 };
    return { stickerSizePx: 32, gapPx: 6 };
  };

  const getGoalStatus = (g: any): "upcoming" | "active" | "ended" => {
    const todayStr = new Date().toISOString().slice(0, 10);
    if (todayStr < g.start_date) return "upcoming";
    if (todayStr <= g.end_date)  return "active";
    return "ended";
  };

  /** 기존 호환성 유지: 색칠 가능 여부 (active 상태만 true) */
  const isWithinGoalDate = (g: any) => getGoalStatus(g) === "active";

  const loadGoalProgress = async (goalId: string) => {
    // Mock progress for local UI preview
    if ((useMockDataFlag || goalId.startsWith("mock-goal-")) && team?.name === "Test") {
      const participants =
        teamMembers.length > 0
          ? teamMembers.map((m) => ({
              user_id: m.user_id,
              nickname: m.nickname,
              avatar_url: m.avatar_url,
              status: "active",
            }))
          : user
            ? [{ user_id: user.id, nickname: "나", avatar_url: null, status: "active" }]
            : [];

      const me = participants.find((p: any) => p.user_id === user?.id);
      const participantId = me?.user_id ?? participants?.[0]?.user_id ?? null;
      const base = goalId === "mock-goal-10" ? 4 : goalId === "mock-goal-20" ? 9 : 12;
      const counts: Record<string, number> = {};
      for (const p of participants) {
        counts[p.user_id] = p.user_id === user?.id ? base : Math.max(0, base - 2);
      }

      setGoalParticipants(participants);
      setSelectedParticipantId((prev) => prev ?? participantId);
      setGoalCountsByUser(counts);
      setGoalProgressCache((prev) => ({
        ...prev,
        [goalId]: { participants, countsByUser: counts, participantId },
      }));
      return;
    }

    const { data: participants, error: pErr } = await supabase.rpc("get_goal_participants", {
      _goal_id: goalId,
    });
    if (pErr) {
      console.error("get_goal_participants error:", pErr);
      if (team?.name === "Test" && isMissingBackendForGoals(pErr)) {
        setPracticeGoals((prev) => (prev.length ? prev : makeMockGoals(teamId ?? "")));
      }
      setGoalParticipants([]);
    } else {
      setGoalParticipants(participants ?? []);
      const me = participants?.find((p: any) => p.user_id === user?.id);
      setSelectedParticipantId((prev) => prev ?? me?.user_id ?? (participants?.[0]?.user_id ?? null));
    }

    const { data: logs, error: lErr } = await supabase
      .from("practice_goal_logs")
      .select("user_id")
      .eq("goal_id", goalId);

    if (lErr) {
      console.error("practice_goal_logs load error:", lErr);
      setGoalCountsByUser({});
      return;
    }

    const counts: Record<string, number> = {};
    for (const row of logs ?? []) {
      const uid = (row as any).user_id as string;
      counts[uid] = (counts[uid] ?? 0) + 1;
    }
    setGoalCountsByUser(counts);

    // fetch 완료 후 캐시 저장
    const resolvedParticipants = participants ?? [];
    const me = resolvedParticipants.find((p: any) => p.user_id === user?.id);
    const participantId = me?.user_id ?? resolvedParticipants[0]?.user_id ?? null;
    setGoalProgressCache((prev) => ({
      ...prev,
      [goalId]: { participants: resolvedParticipants, countsByUser: counts, participantId },
    }));
  };

  useEffect(() => {
    if (!user || !selectedGoal?.id) return;
    void loadGoalProgress(selectedGoal.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, selectedGoal?.id]);

  const openGoalPopup = async (g: any) => {
    setPopupGoal(g);
    setPopupParticipants([]);
    setPopupCountsByUser({});
    setPopupSelectedParticipantId(null);
    setPopupLoading(true);

    try {
      // Mock data 지원
      if ((useMockDataFlag || g.id?.startsWith("mock-goal-")) && team?.name === "Test") {
        const participants =
          teamMembers.length > 0
            ? teamMembers.map((m: any) => ({
                user_id: m.user_id,
                nickname: m.nickname,
                avatar_url: m.avatar_url,
                status: "active",
              }))
            : user
              ? [{ user_id: user.id, nickname: "나", avatar_url: null, status: "active" }]
              : [];
        setPopupParticipants(participants);
        const me = participants.find((p: any) => p.user_id === user?.id);
        setPopupSelectedParticipantId(me?.user_id ?? participants[0]?.user_id ?? null);
        const base = g.id === "mock-goal-10" ? 4 : g.id === "mock-goal-20" ? 9 : 12;
        const counts: Record<string, number> = {};
        for (const p of participants) counts[p.user_id] = p.user_id === user?.id ? base : Math.max(0, base - 2);
        setPopupCountsByUser(counts);
        setPopupLoading(false);
        return;
      }

      const { data: participants } = await supabase.rpc("get_goal_participants", { _goal_id: g.id });
      setPopupParticipants(participants ?? []);
      const me = (participants ?? []).find((p: any) => p.user_id === user?.id);
      setPopupSelectedParticipantId(me?.user_id ?? (participants ?? [])[0]?.user_id ?? null);

      const { data: logs } = await supabase
        .from("practice_goal_logs")
        .select("user_id")
        .eq("goal_id", g.id);
      const counts: Record<string, number> = {};
      for (const row of logs ?? []) {
        const uid = (row as any).user_id as string;
        counts[uid] = (counts[uid] ?? 0) + 1;
      }
      setPopupCountsByUser(counts);
    } finally {
      setPopupLoading(false);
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

    // 팀장은 탈퇴 불가 (팀 해체만 가능)
    if (isLeader) {
      toast.error("팀장은 탈퇴할 수 없습니다. 팀을 해체해 주세요.");
      setIsLeaveDialogOpen(false);
      return;
    }

    const { error } = await supabase.rpc("leave_team", { _team_id: teamId });

    if (error) {
      toast.error("팀 탈퇴에 실패했습니다");
      return;
    }

    toast.success("팀에서 탈퇴했습니다");
    navigate("/");
  };

  const handleDisbandTeam = async () => {
    if (!user || !teamId || !isLeader) return;

    const { error } = await supabase.from("teams").delete().eq("id", teamId);

    if (error) {
      console.error("Team disband error:", error);
      toast.error("팀 해체에 실패했습니다");
      return;
    }

    toast.success("팀을 해체했습니다");
    navigate("/");
  };

  const handleKickMember = async (targetUserId: string) => {
    if (!user || !teamId || !isLeader) return;
    if (targetUserId === user.id) return;

    const { error } = await supabase.rpc("kick_team_member", {
      _team_id: teamId,
      _user_id: targetUserId,
    } as any);

    if (error) {
      toast.error("강퇴에 실패했습니다.");
      return;
    }

    toast.success("멤버를 강퇴했습니다.");
    loadTeamData();
  };

  const handleDeleteGoal = async () => {
    if (!user || !teamId || !isLeader || !goalToDelete) return;

    const { error } = await supabase
      .from("practice_goals")
      .delete()
      .eq("id", goalToDelete.id)
      .eq("team_id", teamId);

    if (error) {
      console.error("Delete practice goal error:", error);
      toast.error("연습 목표 삭제에 실패했습니다.");
      return;
    }

    toast.success("연습 목표를 삭제했습니다.");
    setIsDeleteGoalDialogOpen(false);
    setGoalToDelete(null);
    loadTeamData();
  };

  const handleOpenTeamEdit = () => {
    setTeamEditName(team?.name ?? "");
    setTeamEditBio(team?.bio ?? "");
    setTeamEditAvatarUrl(team?.avatar_url ?? null);
    setTeamEditAvatarFile(null);
    setIsTeamEditOpen(true);
  };

  const handleTeamAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error("이미지는 2MB 이하만 업로드할 수 있어요.");
      return;
    }
    setTeamEditAvatarFile(file);
    setTeamEditAvatarUrl(URL.createObjectURL(file));
  };

  const handleSaveTeamProfile = async () => {
    if (!user || !teamId || !isLeader) return;
    const name = teamEditName.trim();
    if (!name) { toast.error("팀 이름을 입력해주세요."); return; }
    setTeamEditSaving(true);
    try {
      let avatarUrl = team?.avatar_url ?? null;

      if (teamEditAvatarFile) {
        const ext = teamEditAvatarFile.name.split(".").pop() ?? "png";
        // ⚠️ storage path에 ? 문자 불가 — 캐시 버스팅은 public URL에만 적용
        const storagePath = `teams/${teamId}/avatar.${ext}`;
        const { error: uploadErr } = await supabase.storage
          .from("profiles")
          .upload(storagePath, teamEditAvatarFile, { upsert: true });
        if (uploadErr) throw new Error(`이미지 업로드 실패: ${uploadErr.message}`);
        const { data: urlData } = supabase.storage.from("profiles").getPublicUrl(storagePath);
        avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;
      }

      const { error } = await supabase
        .from("teams")
        .update({ name, bio: teamEditBio.trim() || null, avatar_url: avatarUrl })
        .eq("id", teamId);
      if (error) throw new Error(`팀 정보 저장 실패: ${error.message}`);

      toast.success("팀 프로필이 저장됐어요.");
      setIsTeamEditOpen(false);
      loadTeamData();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "알 수 없는 오류";
      toast.error(msg);
      console.error("[TeamProfileSave]", err);
    } finally {
      setTeamEditSaving(false);
    }
  };

  const handleAddGoalLog = async () => {
    if (!user || !selectedGoal?.id) return;
    if (!selectedParticipantId || selectedParticipantId !== user.id) return;
    if (!isWithinGoalDate(selectedGoal)) return;

    const meStatus = goalParticipants.find((p) => p.user_id === user.id)?.status;
    if (meStatus && meStatus !== "active") return;

    if ((useMockDataFlag || selectedGoal.id?.startsWith("mock-goal-")) && team?.name === "Test") {
      setShareEmphasis(true);
      setTimeout(() => setShareEmphasis(false), 1200);
      setGoalCountsByUser((prev) => ({
        ...prev,
        [user.id]: (prev[user.id] ?? 0) + 1,
      }));
      return;
    }

    const { data: rpcResult, error } = await supabase.rpc("add_goal_log", { _goal_id: selectedGoal.id });
    if (error) {
      toast.error("포도알 색칠에 실패했습니다.");
      return;
    }

    setShareEmphasis(true);
    setTimeout(() => setShareEmphasis(false), 1200);
    await loadGoalProgress(selectedGoal.id);

    // 1등 완성자 판별 → 벌칙 부여 팝업
    const isFirst = !!(rpcResult && Array.isArray(rpcResult) && (rpcResult[0] as any)?.is_first_completer);
    if (isFirst) {
      const others = teamMembers.filter(
        (m) => m.user_id !== user.id && !(m.is_penalty && getPenaltyDaysLeft(m.penalty_expires_at) > 0)
      );
      if (others.length > 0) {
        setPenaltyGoalId(selectedGoal.id);
        setPenaltyConfirmOpen(true);
      } else {
        toast.success("🎉 보드 완성! 1등이에요!");
      }
    }
  };

  const handleTogglePenalty = async (member: any) => {
    if (!teamId || !isLeader) return;
    const isCurrentlyPenalty = member.is_penalty && getPenaltyDaysLeft(member.penalty_expires_at) > 0;
    const { error } = await supabase.rpc("set_member_penalty" as any, {
      _team_id: teamId,
      _user_id: member.user_id,
      _penalty: !isCurrentlyPenalty,
      _days: 7,
    });
    if (error) {
      toast.error("벌칙 변경에 실패했습니다.");
    } else {
      toast.success(isCurrentlyPenalty
        ? `${member.nickname}님 벌칙이 해제되었어요.`
        : `🍇 ${member.nickname}님께 밤티 포도 벌칙이 부여되었어요!`
      );
      await loadTeamData();
    }
  };

  const handleGrantPenalty = async () => {
    if (!penaltyGoalId || !penaltyTarget) return;
    setPenaltyGranting(true);
    const { error } = await supabase.rpc("grant_penalty_by_completer" as any, {
      _goal_id: penaltyGoalId,
      _target_user_id: penaltyTarget.user_id,
    });
    setPenaltyGranting(false);
    if (error) {
      toast.error("벌칙 부여에 실패했습니다: " + error.message);
    } else {
      toast.success(`🍇 ${penaltyTarget.nickname}님께 밤티 포도 벌칙이 부여되었어요!`);
      setPenaltyConfirmOpen(false);
      setPenaltyTarget(null);
      setPenaltyGoalId(null);
      // 멤버 목록 갱신
      await loadTeamData();
    }
  };

  const AVATAR_COLORS = ["#995CD6", "#E84A6F", "#E8913A", "#3A8FE8", "#4AB87E", "#F0B429", "#8B5CF6", "#EC4899"];
  const getAvatarColor = (userId: string, index: number) => AVATAR_COLORS[index % AVATAR_COLORS.length];

  const formatJoinDate = (dateStr: string | null) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}.${m}.${day}`;
  };

  const formatRelativeVisit = (dateStr: string | null): string => {
    if (!dateStr) return "-";
    const now = new Date();
    const d = new Date(dateStr);
    const diffMs = now.getTime() - d.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return "오늘";
    if (diffDays === 1) return "어제";
    if (diffDays < 7) return `${diffDays}일 전`;
    const diffWeeks = Math.floor(diffDays / 7);
    if (diffWeeks < 4) return `${diffWeeks}주 전`;
    const diffMonths = Math.floor(diffDays / 30);
    return `${diffMonths}달 전`;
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
  const chipAccentColors = ["#E8913A", "#3A8FE8", "#6DB356", "#E85FA4", "#F0B429"];

  // 로그인 필요
  if (!loading && !user) {
    navigate("/auth");
    return null;
  }

  // 팀이 없을 때: 새 팀 만들기 / 팀 참가 권장 화면
  if (showNoTeamView) {
    return (
      <div className="min-h-screen gradient-hero pb-8">
        <Header />
        <main className="container mx-auto px-4 py-8">
          <div className="max-w-xl mx-auto">
            <Card className="bg-card/50 border-dashed">
              <CardContent className="py-12 text-center space-y-4">
                <GrapeIcon size={52} />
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
          <GrapeIcon size={64} className="animate-bounce" />
          <p className="mt-4 text-muted-foreground">로딩 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen gradient-hero pb-8">
      <Header />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto space-y-8">
          {/* Team Header — Figma 40:3799 */}
          <div className="space-y-3">
            <div className="flex items-center" style={{ height: "64px" }}>
              {/* Icon: 64×64, gradient-grape circle or team avatar */}
              <div className="relative flex-shrink-0">
                <div className="w-[64px] h-[64px] rounded-full gradient-grape shadow-grape flex items-center justify-center overflow-hidden">
                  {team.avatar_url ? (
                    <img src={team.avatar_url} alt="팀 아바타" className="w-full h-full object-cover" />
                  ) : (
                    <span style={{ fontSize: "36px", lineHeight: "40px" }}>🎸</span>
                  )}
                </div>
                {isLeader && (
                  <button
                    type="button"
                    onClick={handleOpenTeamEdit}
                    className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-[#e6e0eb] shadow-sm flex items-center justify-center hover:bg-muted/50 transition-colors"
                    aria-label="팀 프로필 편집"
                  >
                    <Pencil className="w-3 h-3 text-[#6b7280]" />
                  </button>
                )}
              </div>

              {/* Team name */}
              <div className="flex-1 min-w-0 ml-[16px]">
                <h1
                  className="font-bold truncate"
                  style={{ fontSize: "24px", lineHeight: "32px", color: "#1a0d26" }}
                >
                  {team.name}
                </h1>
              </div>

              {/* Buttons */}
              <div className="flex items-center gap-[8px] ml-[16px] flex-shrink-0">
                <button
                  type="button"
                  className="inline-flex items-center gap-[8px] rounded-[14px] px-[12px] text-[14px] font-medium text-[#1a0d26] hover:bg-black/5 transition-colors"
                  style={{ height: "36px" }}
                  onClick={handleCopyLink}
                >
                  <Link2 className="w-4 h-4 flex-shrink-0" />
                  초대
                </button>
                {isLeader && (
                  <button
                    type="button"
                    className="inline-flex items-center gap-[8px] rounded-[14px] px-[13px] text-[14px] font-medium text-[#1a0d26] hover:bg-muted/30 transition-colors"
                    style={{
                      height: "40px",
                      backgroundColor: "#faf9fb",
                      border: "1px solid #e6e0eb",
                    }}
                    onClick={() => setIsPracticeModalOpen(true)}
                  >
                    <Plus className="w-4 h-4 flex-shrink-0" />
                    연습 추가
                  </button>
                )}
              </div>
            </div>

            {/* 말풍선: bio가 있을 때만 표시 */}
            {team.bio && (
              <div className="ml-[16px]">
                <div className="relative inline-block max-w-full">
                  {/* 말풍선 꼬리 (위쪽, 좌측 아바타 방향) */}
                  <div
                    className="absolute -top-[9px] left-5"
                    style={{
                      width: 0, height: 0,
                      borderLeft: "8px solid transparent",
                      borderRight: "8px solid transparent",
                      borderBottom: "9px solid #e6e0eb",
                    }}
                  />
                  <div
                    className="absolute -top-[7px] left-5"
                    style={{
                      width: 0, height: 0,
                      borderLeft: "8px solid transparent",
                      borderRight: "8px solid transparent",
                      borderBottom: "8px solid #faf9fb",
                    }}
                  />
                  <div
                    className="rounded-2xl px-4 py-2.5 text-sm text-[#1a0d26] shadow-sm"
                    style={{ backgroundColor: "#faf9fb", border: "1px solid #e6e0eb" }}
                  >
                    {team.bio}
                  </div>
                </div>
              </div>
            )}
          </div>

          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as any)}
            className="w-full"
          >
            <TabsList className="w-full justify-center bg-transparent p-0 border-b rounded-none h-auto">
              <TabsTrigger
                value="progress"
                className="rounded-none bg-transparent px-6 py-3 text-sm font-semibold data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                진행 중
              </TabsTrigger>
              <TabsTrigger
                value="goals"
                className="rounded-none bg-transparent px-6 py-3 text-sm font-semibold data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                전체 연습
              </TabsTrigger>
              <TabsTrigger
                value="members"
                className="rounded-none bg-transparent px-6 py-3 text-sm font-semibold data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:text-primary data-[state=active]:border-b-2 data-[state=active]:border-primary"
              >
                멤버
              </TabsTrigger>
            </TabsList>

            {/* 진행 중 */}
            <TabsContent value="progress" className="mt-6">
              {practiceGoals.length === 0 ? (
                <Card className="p-8 text-center">
                  <p className="text-sm text-muted-foreground">아직 등록된 연습 목표가 없습니다.</p>
                  {isLeader && (
                    <div className="mt-4">
                      <Button className="gradient-grape" onClick={() => setIsPracticeModalOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        연습 추가
                      </Button>
                    </div>
                  )}
                </Card>
              ) : (
                <div className="space-y-4">
                  {/* swipe carousel */}
                  <div className="overflow-hidden" ref={emblaRef}>
                    <div className="flex">
                      {practiceGoals.map((g) => {
                        const count = goalCountsByUser[selectedParticipantId ?? ""] ?? 0;
                        const start = g.start_date.replaceAll("-", ".");
                        const end = g.end_date.replaceAll("-", ".");
                        const goalStatus = getGoalStatus(g);
                        const statusLabel = goalStatus === "active" ? "진행중" : goalStatus === "upcoming" ? "예정" : "종료";
                        const statusStyle =
                          goalStatus === "active"   ? { backgroundColor: "rgba(128,51,204,0.1)", color: "#8033cc" } :
                          goalStatus === "upcoming" ? { backgroundColor: "rgba(232,145,58,0.1)",  color: "#e8913a" } :
                                                      { backgroundColor: "#f2eef6",               color: "#9b8aaf" };
                        return (
                          <div key={g.id} className="flex-[0_0_100%] px-1">
                            <Card className="p-6 rounded-3xl shadow-card">
                              <div className="text-center">
                                <div className="flex items-center justify-center gap-2">
                                  <h3 className="font-semibold">{g.name}</h3>
                                  <span
                                    className="text-xs px-2 py-0.5 rounded-full"
                                    style={statusStyle}
                                  >
                                    {statusLabel}
                                  </span>
                                </div>
                                <div className="mt-2 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                                  <CalendarIcon className="w-4 h-4" />
                                  <span>{start} ~ {end}</span>
                                  <span>•</span>
                                  <span className="inline-flex items-center gap-1">
                                    <span className="w-2 h-2 rounded-full bg-primary" />
                                    {g.grape_count}
                                  </span>
                                </div>
                              </div>

                              {/* member chips */}
                              {(() => {
                                const MAX_VISIBLE = 6;
                                const visibleParticipants = chipsExpanded
                                  ? goalParticipants
                                  : goalParticipants.slice(0, MAX_VISIBLE);
                                const hiddenCount = goalParticipants.length - MAX_VISIBLE;

                                return (
                                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2 max-w-[608px] mx-auto">
                                    {visibleParticipants.map((p) => {
                                      const pCount = goalCountsByUser[p.user_id] ?? 0;
                                      const selected = p.user_id === selectedParticipantId;
                                      const left = p.status !== "active";
                                      // teamMembers에서 벌칙 + 아바타 타입 병합
                                      const tm = teamMembers.find((m) => m.user_id === p.user_id);
                                      const isPenalty = !!(tm?.is_penalty && getPenaltyDaysLeft(tm?.penalty_expires_at) > 0);

                                      return (
                                        <button
                                          key={p.user_id}
                                          type="button"
                                          onClick={() => setSelectedParticipantId(p.user_id)}
                                          className={[
                                            "inline-flex h-[38px] items-center gap-1.5 rounded-full border px-[7px] pr-3 py-2 transition-colors",
                                            selected
                                              ? "border-primary bg-[#F2EEF6]"
                                              : "border-[#EDE6F5] bg-white hover:bg-muted/50",
                                          ].join(" ")}
                                        >
                                          {/* 아바타 (ME 도트 오버레이 포함) */}
                                          <div className="relative shrink-0">
                                            <UserAvatar
                                              userId={p.user_id}
                                              nickname={p.nickname ?? "?"}
                                              avatarUrl={p.avatar_url ?? tm?.avatar_url}
                                              avatarType={tm?.avatar_type ?? "initial"}
                                              isPenalty={isPenalty}
                                              penaltyExpiresAt={tm?.penalty_expires_at}
                                              showPenaltyBadge={false}
                                              size="xs"
                                            />
                                          </div>

                                          {/* 닉네임 */}
                                          <span
                                            className={selected ? "text-[13px] font-bold leading-[15.6px] text-[#5B2D8E]" : "text-[13px] font-medium leading-[15.6px] text-[#6B5A80]"}
                                            style={{ maxWidth: "80px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                                          >
                                            {p.nickname ?? "사용자"}
                                          </span>

                                          {/* 진행 수 / 탈퇴 */}
                                          <span
                                            className={
                                              selected
                                                ? "text-[9.8px] font-bold leading-[11.76px] text-[#995CD6] shrink-0"
                                                : "text-[9.8px] font-bold leading-[11.76px] text-[#B09CC4] shrink-0"
                                            }
                                          >
                                            {left ? "탈퇴" : `${pCount}/${g.grape_count}`}
                                          </span>
                                        </button>
                                      );
                                    })}

                                    {/* +N 더보기 칩 */}
                                    {!chipsExpanded && hiddenCount > 0 && (
                                      <button
                                        type="button"
                                        onClick={() => setChipsExpanded(true)}
                                        className="inline-flex h-[38px] items-center justify-center rounded-full border border-[#EDE6F5] bg-[#F5F0FC] px-3 transition-colors hover:bg-[#EDE6F5]"
                                      >
                                        <span className="text-[13px] font-medium text-[#6B5A80]">
                                          +{hiddenCount}
                                        </span>
                                      </button>
                                    )}
                                  </div>
                                );
                              })()}

                              {/* grape area */}
                              <div className="mt-6 flex items-center justify-center" style={{ minHeight: "330px" }}>
                                <GrapeBoard
                                  variant="plain"
                                  showProgressText={false}
                                  showInstruction={false}
                                  stickerSizePx={getGrapeStickerSize(g.grape_count).stickerSizePx}
                                  gapPx={getGrapeStickerSize(g.grape_count).gapPx}
                                  totalSlots={g.grape_count}
                                  filledCount={goalCountsByUser[selectedParticipantId ?? ""] ?? 0}
                                  canClick={
                                    !!user &&
                                    selectedParticipantId === user.id &&
                                    isWithinGoalDate(g) &&
                                    (goalParticipants.find((p) => p.user_id === user.id)?.status ?? "active") === "active"
                                  }
                                  onGrapeClick={() => void handleAddGoalLog()}
                                />
                              </div>

                              <div className="mt-4 text-center">
                                <div className="text-[16px] font-bold text-primary">
                                  {goalCountsByUser[selectedParticipantId ?? ""] ?? 0} /{g.grape_count}
                                </div>
                                <div className="mt-2 h-[3px] w-[120px] mx-auto rounded-full bg-[#EDE6F5] overflow-hidden">
                                  <div
                                    className="h-full bg-primary rounded-full"
                                    style={{
                                      width: `${Math.min(
                                        100,
                                        ((goalCountsByUser[selectedParticipantId ?? ""] ?? 0) / g.grape_count) * 100,
                                      )}%`,
                                    }}
                                  />
                                </div>
                                <Button
                                  variant="ghost"
                                  className={shareEmphasis ? "mt-3 h-9 rounded-xl text-foreground ring-2 ring-primary/40" : "mt-3 h-9 text-foreground"}
                                  onClick={handleCopyShareImage}
                                >
                                  <Copy className="w-4 h-4 mr-2" />
                                  포도 자랑하기
                                </Button>
                              </div>
                            </Card>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* pagination — labeled tabs */}
                  {practiceGoals.length > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-2">
                      <button
                        type="button"
                        className="shrink-0 h-7 w-7 rounded-full border border-[#EDE6F5] bg-white text-muted-foreground flex items-center justify-center"
                        onClick={() => emblaApi?.scrollPrev()}
                        aria-label="prev goal"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      <div
                        className="flex items-center gap-1.5 overflow-x-auto"
                        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
                      >
                        {practiceGoals.map((g, idx) => {
                          const isActive = idx === goalIndex;
                          const MAX_LABEL_LEN = 10;
                          const titleLabel = g.name.length > MAX_LABEL_LEN
                            ? g.name.slice(0, MAX_LABEL_LEN) + "…"
                            : g.name;
                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => emblaApi?.scrollTo(idx)}
                              aria-label={g.name}
                              className="shrink-0 flex items-center justify-center rounded-[20px] transition-colors"
                              style={{
                                maxWidth: "120px",
                                height: "36px",
                                padding: "0 14px",
                                background: isActive ? "#8033CC" : "#FFFFFF",
                                border: `1px solid ${isActive ? "#8033CC" : "#EDE6F5"}`,
                              }}
                            >
                              <span
                                style={{
                                  fontSize: "13px",
                                  fontWeight: isActive ? 700 : 500,
                                  lineHeight: "1",
                                  color: isActive ? "#FFFFFF" : "#9B8AAF",
                                  overflow: "hidden",
                                  textOverflow: "ellipsis",
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {titleLabel}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                      <button
                        type="button"
                        className="shrink-0 h-7 w-7 rounded-full border border-[#EDE6F5] bg-white text-muted-foreground flex items-center justify-center"
                        onClick={() => emblaApi?.scrollNext()}
                        aria-label="next goal"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            {/* 전체 연습 */}
            <TabsContent value="goals" className="mt-[24px]">
              {/* 정렬 필터 (우측 정렬) */}
              <div className="flex justify-end mb-[16px]">
                <div className="relative">
                  <select
                    value={goalsSortOrder}
                    onChange={(e) => {
                      setGoalsSortOrder(e.target.value as "newest" | "oldest");
                      setGoalsPage(1);
                    }}
                    className="appearance-none pr-[36px] pl-[13px] font-light text-[#1a0d26] outline-none cursor-pointer"
                    style={{
                      width: "140px",
                      height: "40px",
                      backgroundColor: "#faf9fb",
                      border: "1px solid #e6e0eb",
                      borderRadius: "14px",
                      fontSize: "14px",
                      lineHeight: "20px",
                    }}
                  >
                    <option value="newest">최근순</option>
                    <option value="oldest">오래된순</option>
                  </select>
                  <ChevronRight
                    className="pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2 rotate-90"
                    style={{ width: "16px", height: "16px", color: "#736284" }}
                  />
                </div>
              </div>

              {practiceGoals.length === 0 ? (
                <div
                  className="flex items-center justify-center rounded-[16px]"
                  style={{ height: "80px", backgroundColor: "#ffffff" }}
                >
                  <p style={{ fontSize: "14px", color: "#9b8aaf" }}>아직 등록된 연습 목표가 없습니다.</p>
                </div>
              ) : (
                (() => {
                  const sorted = [...practiceGoals].sort((a, b) => {
                    const da = new Date(a.created_at).getTime();
                    const db = new Date(b.created_at).getTime();
                    return goalsSortOrder === "newest" ? db - da : da - db;
                  });
                  const totalPages = Math.ceil(sorted.length / GOALS_PER_PAGE);
                  const paginated = sorted.slice(
                    (goalsPage - 1) * GOALS_PER_PAGE,
                    goalsPage * GOALS_PER_PAGE
                  );

                  return (
                    <>
                      <div className="space-y-[8px]">
                        {paginated.map((g) => {
                          const gStatus = getGoalStatus(g);
                          const gLabel =
                            gStatus === "active"   ? "진행중" :
                            gStatus === "upcoming" ? "예정"   : "종료";
                          const gBadgeStyle =
                            gStatus === "active"   ? { backgroundColor: "rgba(128,51,204,0.1)", color: "#8033cc" } :
                            gStatus === "upcoming" ? { backgroundColor: "rgba(232,145,58,0.1)",  color: "#e8913a" } :
                                                     { backgroundColor: "#faf9fb",               color: "#736284" };
                          const startStr = g.start_date.replaceAll("-", ".");
                          const endStr = g.end_date.replaceAll("-", ".");

                          return (
                            <div
                              key={g.id}
                              className="flex items-center cursor-pointer hover:bg-[#faf9fb] transition-colors"
                              style={{
                                height: "80px",
                                backgroundColor: "#ffffff",
                                borderRadius: "16px",
                                boxShadow: "0 1px 4px rgba(0,0,0,0.06)",
                                padding: "0 16px",
                              }}
                              onClick={() => void openGoalPopup(g)}
                            >
                              {/* 콘텐츠 (좌측) */}
                              <div className="flex-1 min-w-0">
                                {/* 이름 + 상태 뱃지 */}
                                <div className="flex items-center gap-[8px]">
                                  <span
                                    className="font-bold truncate"
                                    style={{
                                      fontSize: "16px",
                                      lineHeight: "24px",
                                      color: gStatus === "active" ? "#1a0d26" : "#736284",
                                    }}
                                  >
                                    {g.name}
                                  </span>
                                  <span
                                    className="flex-shrink-0 flex items-center justify-center rounded-full"
                                    style={{
                                      height: "20px",
                                      padding: "0 8px",
                                      fontSize: "12px",
                                      fontWeight: 350,
                                      lineHeight: "16px",
                                      ...gBadgeStyle,
                                    }}
                                  >
                                    {gLabel}
                                  </span>
                                </div>

                                {/* 날짜 + 포도알 수 */}
                                <div className="flex items-center gap-[8px] mt-[4px]">
                                  <div className="flex items-center gap-[4px]">
                                    <CalendarDays
                                      style={{ width: "16px", height: "16px", color: "#736284", flexShrink: 0 }}
                                    />
                                    <span
                                      style={{ fontSize: "14px", fontWeight: 350, lineHeight: "20px", color: "#736284" }}
                                    >
                                      {startStr} ~ {endStr}
                                    </span>
                                  </div>
                                  <span style={{ fontSize: "14px", fontWeight: 350, color: "#736284" }}>•</span>
                                  <div className="flex items-center gap-[4px]">
                                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" style={{ flexShrink: 0 }}>
                                      <circle cx="8" cy="8" r="6.667" fill="#966fc5" />
                                      <circle cx="8.8" cy="7.6" r="2.536" fill="#a77dda" />
                                    </svg>
                                    <span
                                      style={{ fontSize: "14px", fontWeight: 350, lineHeight: "20px", color: "#736284" }}
                                    >
                                      {g.grape_count}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              {/* 우측: 팀장 삭제 버튼 또는 Chevron */}
                              {isLeader ? (
                                <button
                                  type="button"
                                  className="flex-shrink-0 flex items-center justify-center rounded-[8px] ml-[8px] hover:bg-red-50 transition-colors"
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    color: "#ef4343",
                                  }}
                                  onClick={() => {
                                    setGoalToDelete(g);
                                    setIsDeleteGoalDialogOpen(true);
                                  }}
                                >
                                  <Trash2 style={{ width: "16px", height: "16px" }} />
                                </button>
                              ) : (
                                <ChevronRight
                                  className="flex-shrink-0 ml-[8px]"
                                  style={{ width: "16px", height: "16px", color: "#1a0d26" }}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* 페이지네이션 */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-[4px] mt-[16px]">
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{ width: "36px", height: "36px", backgroundColor: "#ffffff", border: "1px solid #ede6f5" }}
                            onClick={() => setGoalsPage(1)}
                            disabled={goalsPage === 1}
                          >
                            <ChevronLeft style={{ width: "14px", height: "14px", color: goalsPage === 1 ? "#ccc" : "#6b5a80" }} />
                          </button>
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{ width: "36px", height: "36px", backgroundColor: "#ffffff", border: "1px solid #ede6f5" }}
                            onClick={() => setGoalsPage((p) => Math.max(1, p - 1))}
                            disabled={goalsPage === 1}
                          >
                            <ChevronLeft style={{ width: "14px", height: "14px", color: goalsPage === 1 ? "#ccc" : "#6b5a80" }} />
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                              key={p}
                              type="button"
                              className="flex items-center justify-center rounded-[18px] font-bold"
                              style={{
                                width: "36px",
                                height: "36px",
                                backgroundColor: p === goalsPage ? "#995cd6" : "#ffffff",
                                border: `1px solid ${p === goalsPage ? "#995cd6" : "#ede6f5"}`,
                                color: p === goalsPage ? "#ffffff" : "#6b5a80",
                                fontSize: "13px",
                              }}
                              onClick={() => setGoalsPage(p)}
                            >
                              {p}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{ width: "36px", height: "36px", backgroundColor: "#ffffff", border: "1px solid #ede6f5" }}
                            onClick={() => setGoalsPage((p) => Math.min(totalPages, p + 1))}
                            disabled={goalsPage === totalPages}
                          >
                            <ChevronRight style={{ width: "14px", height: "14px", color: goalsPage === totalPages ? "#ccc" : "#6b5a80" }} />
                          </button>
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{ width: "36px", height: "36px", backgroundColor: "#ffffff", border: "1px solid #ede6f5" }}
                            onClick={() => setGoalsPage(totalPages)}
                            disabled={goalsPage === totalPages}
                          >
                            <ChevronRight style={{ width: "14px", height: "14px", color: goalsPage === totalPages ? "#ccc" : "#6b5a80" }} />
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()
              )}
            </TabsContent>

            {/* 멤버 */}
            <TabsContent value="members" className="mt-[24px]">
              {/* 멤버 수 */}
              <p
                className="mb-[8px]"
                style={{ fontSize: "12px", fontWeight: 900, color: "#995cd6", lineHeight: "14.4px" }}
              >
                {totalMembers} 멤버
              </p>

              {/* 멤버 리스트 섹션 */}
              <div className="rounded-[8px]" style={{ backgroundColor: "#faf9fb" }}>
                {(() => {
                  const sorted = getSortedMembers();
                  const selfFirst = [
                    ...sorted.filter((m) => m.isCurrentUser),
                    ...sorted.filter((m) => !m.isCurrentUser),
                  ];
                  const totalPages = Math.ceil(selfFirst.length / MEMBERS_PER_PAGE);
                  const paginated = selfFirst.slice(
                    (memberPage - 1) * MEMBERS_PER_PAGE,
                    memberPage * MEMBERS_PER_PAGE
                  );

                  return (
                    <>
                      {paginated.map((member, idx) => {
                        const globalIdx = selfFirst.indexOf(member);
                        const avatarColor = member.isCurrentUser ? "#995CD6" : getAvatarColor(member.user_id, globalIdx);
                        const memberIsLeader = team?.leader_id === member.user_id;
                        const joinDateStr = formatJoinDate(member.joined_at);
                        const visitStr = formatRelativeVisit(member.last_visited_at);
                        const grapeCount = member.current_grape_count ?? 0;
                        const firstChar = (member.nickname ?? "?").charAt(0);

                        return (
                          <div
                            key={member.user_id ?? idx}
                            className="flex items-center px-[20px]"
                            style={{
                              height: "66px",
                              borderBottom: idx < paginated.length - 1 ? "1px solid #f2eef6" : "none",
                            }}
                          >
                            {/* Avatar */}
                            <div className="relative flex-shrink-0">
                              <UserAvatar
                                userId={member.user_id}
                                nickname={member.nickname ?? "?"}
                                avatarUrl={member.avatar_url}
                                avatarType={member.avatar_type ?? "initial"}
                                isPenalty={member.is_penalty ?? false}
                                penaltyExpiresAt={member.penalty_expires_at ?? null}
                                size="md"
                              />
                              {/* 팀장 별 배지 */}
                              {memberIsLeader && (
                                <div
                                  className="absolute -bottom-1 -right-1 flex items-center justify-center rounded-[8px]"
                                  style={{
                                    width: "16px",
                                    height: "16px",
                                    backgroundColor: "#f5a623",
                                    border: "2px solid #ffffff",
                                  }}
                                >
                                  <span style={{ fontSize: "8px", lineHeight: 1 }}>⭐</span>
                                </div>
                              )}
                            </div>

                            {/* Info */}
                            <div className="flex-1 min-w-0 ml-[12px]">
                              {/* 이름 행 */}
                              <div className="flex items-center gap-[6px] flex-wrap">
                                <span
                                  className="font-bold"
                                  style={{ fontSize: "14px", lineHeight: "16.8px", color: "#3d2060" }}
                                >
                                  {member.nickname}
                                </span>
                                {member.isCurrentUser && (
                                  <span
                                    className="inline-flex items-center justify-center rounded-[4px] font-bold"
                                    style={{
                                      width: "24px",
                                      height: "13px",
                                      backgroundColor: "#e8ddf5",
                                      fontSize: "9px",
                                      lineHeight: "10.8px",
                                      color: "#995cd6",
                                    }}
                                  >
                                    ME
                                  </span>
                                )}
                                {memberIsLeader && (
                                  <span
                                    className="inline-flex items-center justify-center rounded-[10px] font-bold"
                                    style={{
                                      height: "15px",
                                      padding: "0 6px",
                                      backgroundColor: "#fff8ec",
                                      border: "1px solid #f5d89a",
                                      fontSize: "9px",
                                      lineHeight: "10.8px",
                                      color: "#f5a623",
                                      letterSpacing: "0.3px",
                                    }}
                                  >
                                    팀장
                                  </span>
                                )}
                              </div>
                              {/* 날짜 / 최근방문 행 */}
                              <div className="flex items-center gap-[8px] mt-[4px]">
                                {joinDateStr && (
                                  <>
                                    <div className="flex items-center gap-[4px]">
                                      <CalendarDays
                                        style={{ width: "12px", height: "12px", color: "#9b8aaf", flexShrink: 0 }}
                                      />
                                      <span
                                        style={{ fontSize: "11px", fontWeight: 350, color: "#9b8aaf", lineHeight: "13.2px" }}
                                      >
                                        {joinDateStr}
                                      </span>
                                    </div>
                                    <div style={{ width: "1px", height: "10px", backgroundColor: "#ede6f5", flexShrink: 0 }} />
                                  </>
                                )}
                                <div className="flex items-center gap-[4px]">
                                  <Clock
                                    style={{ width: "12px", height: "12px", color: "#9b8aaf", flexShrink: 0 }}
                                  />
                                  <span
                                    style={{ fontSize: "11px", fontWeight: 350, color: "#9b8aaf", lineHeight: "13.2px" }}
                                  >
                                    최근 방문 : {visitStr}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* 포도알 수 */}
                            <div className="flex items-center gap-[4px] flex-shrink-0 ml-[8px]">
                              <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                                <circle cx="8" cy="8" r="6.667" fill="#966fc5" />
                                <circle cx="8.8" cy="7.6" r="2.536" fill="#a77dda" />
                              </svg>
                              <span
                                className="font-bold"
                                style={{ fontSize: "13px", lineHeight: "15.6px", color: "#995cd6" }}
                              >
                                {grapeCount}
                              </span>
                            </div>

                            {/* 팀장 액션 버튼 */}
                            {isLeader && !member.isCurrentUser && (
                              <div className="flex items-center gap-1 flex-shrink-0 ml-[8px]">
                                {/* 밤티 포도 벌칙 토글 */}
                                {(() => {
                                  const hasPenalty = member.is_penalty && getPenaltyDaysLeft(member.penalty_expires_at) > 0;
                                  return (
                                    <button
                                      type="button"
                                      className="flex-shrink-0 flex items-center justify-center rounded-[8px] hover:bg-amber-50 transition-colors"
                                      style={{
                                        width: "32px",
                                        height: "32px",
                                        backgroundColor: hasPenalty ? "#fff8ec" : "#ffffff",
                                        border: `1px solid ${hasPenalty ? "#f5d89a" : "#ede6f5"}`,
                                      }}
                                      onClick={() => handleTogglePenalty(member)}
                                      title={hasPenalty ? "벌칙 해제" : "밤티 포도 벌칙 부여"}
                                    >
                                      <GrapeIcon size={14} />
                                    </button>
                                  );
                                })()}
                                {/* 강퇴 */}
                                <button
                                  type="button"
                                  className="flex-shrink-0 flex items-center justify-center rounded-[8px] hover:bg-red-50 transition-colors"
                                  style={{
                                    width: "32px",
                                    height: "32px",
                                    backgroundColor: "#ffffff",
                                    border: "1px solid #f0e0e0",
                                  }}
                                  onClick={() => handleKickMember(member.user_id)}
                                  title="강퇴"
                                >
                                  <UserX style={{ width: "16px", height: "16px", color: "#ef4343" }} />
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}

                      {/* 페이지네이션 */}
                      {totalPages > 1 && (
                        <div className="flex items-center justify-center gap-[4px] py-[16px]">
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{
                              width: "36px",
                              height: "36px",
                              backgroundColor: "#ffffff",
                              border: "1px solid #ede6f5",
                            }}
                            onClick={() => setMemberPage(1)}
                            disabled={memberPage === 1}
                          >
                            <ChevronLeft style={{ width: "14px", height: "14px", color: memberPage === 1 ? "#ccc" : "#6b5a80" }} />
                          </button>
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{
                              width: "36px",
                              height: "36px",
                              backgroundColor: "#ffffff",
                              border: "1px solid #ede6f5",
                            }}
                            onClick={() => setMemberPage((p) => Math.max(1, p - 1))}
                            disabled={memberPage === 1}
                          >
                            <ChevronLeft style={{ width: "14px", height: "14px", color: memberPage === 1 ? "#ccc" : "#6b5a80" }} />
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                              key={p}
                              type="button"
                              className="flex items-center justify-center rounded-[18px] font-bold"
                              style={{
                                width: "36px",
                                height: "36px",
                                backgroundColor: p === memberPage ? "#995cd6" : "#ffffff",
                                border: `1px solid ${p === memberPage ? "#995cd6" : "#ede6f5"}`,
                                color: p === memberPage ? "#ffffff" : "#6b5a80",
                                fontSize: "13px",
                                lineHeight: "15.6px",
                              }}
                              onClick={() => setMemberPage(p)}
                            >
                              {p}
                            </button>
                          ))}
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{
                              width: "36px",
                              height: "36px",
                              backgroundColor: "#ffffff",
                              border: "1px solid #ede6f5",
                            }}
                            onClick={() => setMemberPage((p) => Math.min(totalPages, p + 1))}
                            disabled={memberPage === totalPages}
                          >
                            <ChevronRight style={{ width: "14px", height: "14px", color: memberPage === totalPages ? "#ccc" : "#6b5a80" }} />
                          </button>
                          <button
                            type="button"
                            className="flex items-center justify-center rounded-[18px]"
                            style={{
                              width: "36px",
                              height: "36px",
                              backgroundColor: "#ffffff",
                              border: "1px solid #ede6f5",
                            }}
                            onClick={() => setMemberPage(totalPages)}
                            disabled={memberPage === totalPages}
                          >
                            <ChevronRight style={{ width: "14px", height: "14px", color: memberPage === totalPages ? "#ccc" : "#6b5a80" }} />
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* 팀 해체 / 탈퇴 버튼 */}
              <button
                type="button"
                className="mt-[16px] w-full flex items-center justify-center gap-[8px] rounded-[14px] font-medium"
                style={{
                  height: "40px",
                  backgroundColor: "#faf9fb",
                  border: "1px solid #e6e0eb",
                  fontSize: "14px",
                  lineHeight: "20px",
                  color: "#ef4343",
                }}
                onClick={() => isLeader ? setIsDisbandDialogOpen(true) : setIsLeaveDialogOpen(true)}
              >
                <LogOut className="w-4 h-4" />
                {isLeader ? "팀 해체하기" : "팀 탈퇴하기"}
              </button>
            </TabsContent>
          </Tabs>
        </div>
      </main>

      {/* 연습 현황 팝업 */}
      <Dialog open={!!popupGoal} onOpenChange={(open) => { if (!open) setPopupGoal(null); }}>
        <DialogContent className="max-w-[480px] p-0 overflow-hidden rounded-[20px]">
          {popupGoal && (() => {
            const popupStatus = getGoalStatus(popupGoal);
            const popupLabel =
              popupStatus === "active"   ? "진행중" :
              popupStatus === "upcoming" ? "예정"   : "종료";
            const popupBadgeStyle =
              popupStatus === "active"   ? { backgroundColor: "rgba(128,51,204,0.1)", color: "#8033cc" } :
              popupStatus === "upcoming" ? { backgroundColor: "rgba(232,145,58,0.1)",  color: "#e8913a" } :
                                           { backgroundColor: "#f2eef6",               color: "#9b8aaf" };
            const startStr = popupGoal.start_date.replaceAll("-", ".");
            const endStr = popupGoal.end_date.replaceAll("-", ".");
            const selectedP = popupParticipants.find((p) => p.user_id === popupSelectedParticipantId);
            const filledCount = popupCountsByUser[popupSelectedParticipantId ?? ""] ?? 0;
            const totalSlots = popupGoal.grape_count ?? 30;

            return (
              <div>
                {/* 헤더 */}
                <div className="px-[24px] pt-[24px] pb-[16px]" style={{ borderBottom: "1px solid #f2eef6" }}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-[8px] flex-wrap">
                        <h2
                          className="font-bold truncate"
                          style={{ fontSize: "18px", lineHeight: "26px", color: "#1a0d26" }}
                        >
                          {popupGoal.name}
                        </h2>
                        <span
                          className="flex-shrink-0 flex items-center justify-center rounded-full"
                          style={{
                            height: "20px",
                            padding: "0 8px",
                            ...popupBadgeStyle,
                            fontSize: "12px",
                            fontWeight: 350,
                          }}
                        >
                          {popupLabel}
                        </span>
                      </div>
                      <div className="flex items-center gap-[6px] mt-[4px]">
                        <CalendarDays style={{ width: "14px", height: "14px", color: "#9b8aaf" }} />
                        <span style={{ fontSize: "13px", fontWeight: 350, color: "#9b8aaf" }}>
                          {startStr} ~ {endStr}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* 참여자 칩 */}
                {popupLoading ? (
                  <div className="flex items-center justify-center py-[32px]">
                    <span style={{ fontSize: "14px", color: "#9b8aaf" }}>불러오는 중...</span>
                  </div>
                ) : (
                  <div className="px-[24px] pt-[16px] pb-[24px]">
                    {/* 참여자 선택 */}
                    {popupParticipants.length > 0 && (
                      <div className="flex items-center gap-[6px] flex-wrap mb-[16px]">
                        {popupParticipants.map((p) => {
                          const isSelected = p.user_id === popupSelectedParticipantId;
                          const isMe = p.user_id === user?.id;
                          const count = popupCountsByUser[p.user_id] ?? 0;
                          return (
                            <button
                              key={p.user_id}
                              type="button"
                              onClick={() => setPopupSelectedParticipantId(p.user_id)}
                              className="flex items-center gap-[5px] rounded-full transition-colors"
                              style={{
                                height: "28px",
                                padding: "0 10px",
                                backgroundColor: isSelected ? "#995cd6" : "#f2eef6",
                                border: isSelected ? "1px solid #995cd6" : "1px solid #e8ddf5",
                              }}
                            >
                              <span
                                className="font-medium"
                                style={{
                                  fontSize: "13px",
                                  lineHeight: 1,
                                  color: isSelected ? "#ffffff" : "#3d2060",
                                }}
                              >
                                {p.nickname}
                              </span>
                              {isMe && (
                                <span
                                  className="inline-flex items-center justify-center rounded-[4px] font-bold"
                                  style={{
                                    width: "22px",
                                    height: "12px",
                                    backgroundColor: isSelected ? "rgba(255,255,255,0.25)" : "#e8ddf5",
                                    fontSize: "8px",
                                    color: isSelected ? "#ffffff" : "#995cd6",
                                  }}
                                >
                                  ME
                                </span>
                              )}
                              <span
                                style={{
                                  fontSize: "10px",
                                  lineHeight: 1,
                                  color: isSelected ? "rgba(255,255,255,0.8)" : "#9b8aaf",
                                }}
                              >
                                {count}/{totalSlots}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* 포도 보드 */}
                    <div className="flex justify-center">
                      <GrapeBoard
                        variant="plain"
                        showProgressText={false}
                        showInstruction={false}
                        stickerSizePx={32}
                        gapPx={6}
                        totalSlots={totalSlots}
                        filledCount={filledCount}
                        canClick={false}
                      />
                    </div>

                    {/* 진행 수치 */}
                    <div className="mt-[16px] text-center">
                      <p
                        className="font-bold"
                        style={{ fontSize: "16px", color: "#995cd6" }}
                      >
                        {filledCount} / {totalSlots}
                      </p>
                      <div
                        className="mt-[8px] mx-auto rounded-full overflow-hidden"
                        style={{ height: "4px", width: "120px", backgroundColor: "#ede6f5" }}
                      >
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.min(100, (filledCount / totalSlots) * 100)}%`,
                            backgroundColor: "#995cd6",
                          }}
                        />
                      </div>
                      {selectedP && (
                        <p style={{ fontSize: "12px", color: "#9b8aaf", marginTop: "6px" }}>
                          {selectedP.nickname}님의 진행 현황
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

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
        teamId={teamId}
        isLeader={isLeader}
        onUpdate={loadTeamData}
      />

      {/* Leave Team Confirmation Dialog */}
      <AlertDialog open={isLeaveDialogOpen} onOpenChange={setIsLeaveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>팀을 탈퇴하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              팀에서 탈퇴하면 해당 팀의 활동 기록은 유지되지만, 더 이상 팀 정보를 볼 수 없습니다.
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

      {/* Disband Team Confirmation Dialog */}
      <AlertDialog open={isDisbandDialogOpen} onOpenChange={setIsDisbandDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>팀을 해체하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              팀을 해체하면 모든 팀원이 더 이상 팀 정보를 볼 수 없습니다. 이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDisbandTeam}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              해체하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Practice Goal Modal */}
      {teamId && (
        <CreatePracticeGoalModal
          open={isPracticeModalOpen}
          onOpenChange={setIsPracticeModalOpen}
          teamId={teamId}
          onCreated={loadTeamData}
        />
      )}

      {/* Delete Practice Goal Confirmation Dialog */}
      <AlertDialog open={isDeleteGoalDialogOpen} onOpenChange={setIsDeleteGoalDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>연습 목표를 삭제하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              이 작업은 되돌릴 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteGoal}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              삭제하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ── 밤티 포도 벌칙 알림 (본인에게 표시) ── */}
      <Dialog open={myPenaltyNoticeOpen} onOpenChange={setMyPenaltyNoticeOpen}>
        <DialogContent className="max-w-xs text-center">
          <DialogHeader>
            <DialogTitle className="sr-only">밤티 포도 벌칙 알림</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col items-center gap-4 pt-2 pb-2">
            <img
              src={(() => {
                // 동적 import 대신 인라인 require 방식으로 처리
                return new URL("../assets/grape/grape-bamti.png", import.meta.url).href;
              })()}
              alt="밤티 포도"
              className="w-24 h-24 rounded-full object-cover ring-4 ring-[#7B3F00]"
            />
            <div className="space-y-1">
              <p className="text-lg font-bold text-[#7B3F00] flex items-center gap-1.5">밤티 포도 벌칙 <GrapeIcon size={18} /></p>
              <p className="text-sm text-muted-foreground">
                이 팀에서 밤티 포도 벌칙을 받았어요.
              </p>
              <p className="text-sm font-semibold text-[#995CD6]">
                D-{myPenaltyDaysLeft}일 남았어요
              </p>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              벌칙 기간 동안 팀원들에게<br />
              밤티 포도 프로필로 보여요.
            </p>
            <Button
              className="w-full bg-[#7B3F00] hover:bg-[#5c2f00] text-white"
              onClick={() => setMyPenaltyNoticeOpen(false)}
            >
              확인했어요
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── 밤티 포도 벌칙 부여 팝업 ── */}
      <Dialog open={penaltyConfirmOpen} onOpenChange={(o) => {
        if (!o) { setPenaltyTarget(null); setPenaltyGoalId(null); }
        setPenaltyConfirmOpen(o);
      }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-center text-lg">🎉 보드 완성! 1등이에요!</DialogTitle>
            <DialogDescription className="text-center">
              밤티 포도 벌칙을 줄 팀원을 선택하세요.<br />
              <span className="text-xs text-muted-foreground">선택 후 7일간 밤티 포도가 표시돼요.</span>
            </DialogDescription>
          </DialogHeader>

          {penaltyTarget ? (
            /* 대상 선택 후 최종 확인 */
            <div className="space-y-4">
              <div className="flex items-center gap-3 p-3 rounded-xl bg-[#F9F5FF] border border-[#EDE6F5]">
                <UserAvatar
                  userId={penaltyTarget.user_id}
                  nickname={penaltyTarget.nickname}
                  avatarUrl={penaltyTarget.avatar_url}
                  avatarType={penaltyTarget.avatar_type ?? "initial"}
                  size="md"
                />
                <span className="font-semibold">{penaltyTarget.nickname}</span>
              </div>
              <p className="text-sm text-center text-muted-foreground">
                이 멤버에게 밤티 포도 벌칙을 부여할까요?
              </p>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setPenaltyTarget(null)}>
                  다시 선택
                </Button>
                <Button
                  className="flex-1 bg-[#7B3F00] hover:bg-[#5c2f00] text-white"
                  onClick={handleGrantPenalty}
                  disabled={penaltyGranting}
                >
                  {penaltyGranting ? "부여 중..." : <span className="flex items-center gap-1.5"><GrapeIcon size={15} />벌칙 부여</span>}
                </Button>
              </div>
            </div>
          ) : (
            /* 대상 선택 리스트 */
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {teamMembers
                .filter((m) => m.user_id !== user?.id)
                .map((m) => {
                  const alreadyPenalty = m.is_penalty && getPenaltyDaysLeft(m.penalty_expires_at) > 0;
                  return (
                    <button
                      key={m.user_id}
                      type="button"
                      disabled={alreadyPenalty}
                      onClick={() => setPenaltyTarget(m)}
                      className="w-full flex items-center gap-3 p-3 rounded-xl border transition-colors disabled:opacity-40 disabled:cursor-not-allowed hover:bg-[#F9F5FF] hover:border-primary"
                      style={{ borderColor: "#EDE6F5" }}
                    >
                      <UserAvatar
                        userId={m.user_id}
                        nickname={m.nickname}
                        avatarUrl={m.avatar_url}
                        avatarType={m.avatar_type ?? "initial"}
                        isPenalty={m.is_penalty}
                        penaltyExpiresAt={m.penalty_expires_at}
                        showPenaltyBadge={false}
                        size="sm"
                      />
                      <span className="font-medium text-sm flex-1 text-left">{m.nickname}</span>
                      {alreadyPenalty
                        ? <span className="text-xs text-muted-foreground">벌칙 중</span>
                        : <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      }
                    </button>
                  );
                })}
            </div>
          )}

          {!penaltyTarget && (
            <Button variant="ghost" className="w-full text-muted-foreground" onClick={() => {
              setPenaltyConfirmOpen(false);
              setPenaltyGoalId(null);
            }}>
              건너뛰기
            </Button>
          )}
        </DialogContent>
      </Dialog>

      {/* 팀 프로필 편집 팝업 */}
      <Dialog open={isTeamEditOpen} onOpenChange={setIsTeamEditOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>팀 프로필 편집</DialogTitle>
            <DialogDescription>팀 이미지, 이름, 한 줄 소개를 수정할 수 있어요.</DialogDescription>
          </DialogHeader>

          <div className="space-y-5 py-2">
            {/* 팀 아바타 */}
            <div className="flex flex-col items-center gap-3">
              <label htmlFor="team-avatar-input" className="cursor-pointer group relative">
                <div className="w-20 h-20 rounded-full gradient-grape shadow-grape flex items-center justify-center overflow-hidden ring-2 ring-offset-2 ring-transparent group-hover:ring-primary/40 transition-all">
                  {teamEditAvatarUrl ? (
                    <img src={teamEditAvatarUrl} alt="팀 아바타" className="w-full h-full object-cover" />
                  ) : (
                    <span style={{ fontSize: "40px", lineHeight: 1 }}>🎸</span>
                  )}
                </div>
                <div className="absolute bottom-0 right-0 w-6 h-6 rounded-full bg-white border border-[#e6e0eb] shadow flex items-center justify-center">
                  <Pencil className="w-3 h-3 text-[#6b7280]" />
                </div>
              </label>
              <input
                id="team-avatar-input"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleTeamAvatarChange}
              />
              <p className="text-xs text-muted-foreground">이미지를 눌러 변경 (최대 2MB)</p>
            </div>

            {/* 팀 이름 */}
            <div className="space-y-1.5">
              <Label htmlFor="team-edit-name">팀 이름</Label>
              <Input
                id="team-edit-name"
                value={teamEditName}
                onChange={(e) => setTeamEditName(e.target.value)}
                maxLength={30}
                placeholder="팀 이름을 입력하세요"
              />
            </div>

            {/* 한 줄 소개 */}
            <div className="space-y-1.5">
              <Label htmlFor="team-edit-bio">한 줄 소개</Label>
              <Textarea
                id="team-edit-bio"
                value={teamEditBio}
                onChange={(e) => setTeamEditBio(e.target.value)}
                maxLength={60}
                rows={2}
                placeholder="팀을 한 줄로 소개해보세요"
                className="resize-none"
              />
              <p className="text-xs text-muted-foreground text-right">{teamEditBio.length}/60</p>
            </div>

            {/* 저장 버튼 */}
            <Button
              className="w-full gradient-grape"
              onClick={handleSaveTeamProfile}
              disabled={teamEditSaving}
            >
              {teamEditSaving ? "저장 중..." : "저장하기"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Team;