import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const Invite = () => {
  const { code } = useParams<{ code: string }>();
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const joinTeam = async (inviteCode: string) => {
    if (!user || isJoining) return;
    
    setIsJoining(true);
    setError(null);

    try {
      // Find team by invite code
      const { data: team, error: teamError } = await supabase
        .from("teams")
        .select("id, name")
        .eq("invite_code", inviteCode)
        .single();

      if (teamError || !team) {
        setError("유효하지 않은 초대 코드입니다.");
        return;
      }

      // Check if user is already a member of this team
      const { data: existingMembership } = await supabase
        .from("team_members")
        .select("id")
        .eq("user_id", user.id)
        .eq("team_id", team.id)
        .single();

      if (existingMembership) {
        toast.info("이미 해당 팀의 멤버입니다.");
        navigate(`/team?id=${team.id}`);
        return;
      }

      // Join the team
      const { error: joinError } = await supabase
        .from("team_members")
        .insert({
          user_id: user.id,
          team_id: team.id,
        });

      if (joinError) {
        setError("팀 가입 중 오류가 발생했습니다.");
        return;
      }

      toast.success(`${team.name} 팀에 가입되었습니다!`);
      navigate(`/team?id=${team.id}`);
    } catch (err) {
      setError("팀 가입 중 오류가 발생했습니다.");
    } finally {
      setIsJoining(false);
    }
  };

  useEffect(() => {
    if (loading) return;

    if (!user) {
      // Redirect to auth with return path
      navigate(`/auth?redirect=/invite/${code}`);
      return;
    }

    if (code) {
      joinTeam(code);
    }
  }, [user, loading, code]);

  if (loading || isJoining) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">
            {loading ? "로딩 중..." : "팀 가입 처리 중..."}
          </p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center max-w-md p-6">
          <div className="text-destructive text-6xl mb-4">⚠️</div>
          <h1 className="text-xl font-semibold mb-2">팀 가입 실패</h1>
          <p className="text-muted-foreground mb-4">{error}</p>
          <button
            onClick={() => navigate("/")}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
          >
            홈으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
        <p className="text-muted-foreground">초대 링크 처리 중...</p>
      </div>
    </div>
  );
};

export default Invite;