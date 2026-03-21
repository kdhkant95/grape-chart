import { useState, useEffect } from "react";
import GrapeBoard from "./GrapeBoard";
import GoldenGrapeModal from "./GoldenGrapeModal";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Music, ExternalLink, Edit2, Trophy, UserX } from "lucide-react";
import {
  Dialog,
  DialogContent,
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
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

interface MemberDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  member: {
    user_id: string;
    nickname: string;
    avatar_url?: string;
    current_grape_count: number;
    golden_grapes: number;
    practice_song_name?: string;
    practice_song_url?: string;
    isCurrentUser?: boolean;
  } | null;
  maxGrapes: number;
  teamId?: string | null;
  isLeader?: boolean;
  onUpdate?: () => void;
}

const MemberDetailModal = ({
  open,
  onOpenChange,
  member,
  maxGrapes,
  teamId,
  isLeader = false,
  onUpdate,
}: MemberDetailModalProps) => {
  const [grapeCount, setGrapeCount] = useState(0);
  const [goldenGrapes, setGoldenGrapes] = useState(0);
  const [showGoldenModal, setShowGoldenModal] = useState(false);
  const [showGoldenAnimation, setShowGoldenAnimation] = useState(false);
  const [isKickDialogOpen, setIsKickDialogOpen] = useState(false);
  
  // Song editing state
  const [isEditingSong, setIsEditingSong] = useState(false);
  const [songName, setSongName] = useState("");
  const [songUrl, setSongUrl] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (open && member) {
      setGrapeCount(member.current_grape_count || 0);
      setGoldenGrapes(member.golden_grapes || 0);
      setSongName(member.practice_song_name || "");
      setSongUrl(member.practice_song_url || "");
      setIsEditingSong(false);
      setIsKickDialogOpen(false);
    }
  }, [open, member]);

  const handleKickMember = async () => {
    if (!teamId || !member || member.isCurrentUser || !isLeader) return;

    const { error } = await supabase.rpc("kick_team_member", {
      _team_id: teamId,
      _user_id: member.user_id,
    });

    if (error) {
      console.error("Kick member error:", error);
      toast.error("멤버 강퇴에 실패했습니다.");
      return;
    }

    toast.success("멤버를 강퇴했습니다.");
    setIsKickDialogOpen(false);
    onOpenChange(false);
    onUpdate?.();
  };

  const handleGrapeClick = async () => {
    if (!member?.isCurrentUser) return;

    // Add practice log
    const { error: logError } = await supabase.from("practice_logs").insert({
      user_id: member.user_id,
    });

    if (logError) {
      toast.error("연습 기록에 실패했습니다");
      return;
    }

    const newCount = grapeCount + 1;

    // Check if completing the board
    if (newCount >= maxGrapes) {
      // Golden grape earned!
      const newGoldenCount = goldenGrapes + 1;
      
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          current_grape_count: 0,
          golden_grapes: newGoldenCount,
        })
        .eq("user_id", member.user_id);

      if (updateError) {
        toast.error("업데이트에 실패했습니다");
        return;
      }

      setShowGoldenAnimation(true);
      setTimeout(() => {
        setShowGoldenAnimation(false);
        setShowGoldenModal(true);
        setGrapeCount(0);
        setGoldenGrapes(newGoldenCount);
      }, 1500);
    } else {
      // Regular grape added
      const { error: updateError } = await supabase
        .from("profiles")
        .update({ current_grape_count: newCount })
        .eq("user_id", member.user_id);

      if (updateError) {
        toast.error("업데이트에 실패했습니다");
        return;
      }

      setGrapeCount(newCount);
      toast.success("포도 스티커 획득! 🍇", {
        description: `${newCount}/${maxGrapes} 완료`,
      });
    }

    onUpdate?.();
  };

  const handleSaveSong = async () => {
    if (!member?.isCurrentUser) return;
    
    setIsSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({
        practice_song_name: songName.trim() || null,
        practice_song_url: songUrl.trim() || null,
      })
      .eq("user_id", member.user_id);

    setIsSaving(false);

    if (error) {
      toast.error("저장에 실패했습니다");
      return;
    }

    toast.success("연습곡 정보가 저장되었습니다! 🎵");
    setIsEditingSong(false);
    onUpdate?.();
  };

  const isValidUrl = (url: string) => {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  };

  if (!member) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-lg max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              <div
                className={cn(
                  "w-12 h-12 rounded-full flex items-center justify-center text-xl",
                  "bg-gradient-to-br from-grape-light to-grape-medium"
                )}
              >
                {member.avatar_url || member.nickname.charAt(0)}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  {member.nickname}
                  {member.isCurrentUser && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-normal">
                      나
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-sm font-normal text-muted-foreground">
                  <Trophy className="w-4 h-4 text-golden" />
                  황금포도 {goldenGrapes}개
                </div>
              </div>
              {isLeader && !member.isCurrentUser && (
                <Button
                  type="button"
                  variant="outline"
                  className="ml-auto text-destructive hover:text-destructive hover:bg-destructive/10"
                  onClick={() => setIsKickDialogOpen(true)}
                >
                  <UserX className="w-4 h-4 mr-2" />
                  강퇴
                </Button>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-hidden flex flex-col gap-6 py-4">
            {/* Grape Board */}
            <div className="flex justify-center">
              <GrapeBoard
                totalSlots={maxGrapes}
                filledCount={grapeCount}
                goldenGrapes={goldenGrapes}
                onGrapeClick={member.isCurrentUser ? handleGrapeClick : undefined}
                canClick={member.isCurrentUser}
                showGoldenAnimation={showGoldenAnimation}
              />
            </div>

            {/* Practice Song Section */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Music className="w-4 h-4 text-muted-foreground" />
                  <h3 className="font-semibold">연습 중인 곡</h3>
                </div>
                {member.isCurrentUser && !isEditingSong && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setIsEditingSong(true)}
                  >
                    <Edit2 className="w-4 h-4 mr-1" />
                    수정
                  </Button>
                )}
              </div>

              {member.isCurrentUser && isEditingSong ? (
                <div className="space-y-3">
                  <Input
                    placeholder="곡 제목을 입력하세요"
                    value={songName}
                    onChange={(e) => setSongName(e.target.value)}
                  />
                  <Input
                    placeholder="유튜브 링크 (선택사항)"
                    value={songUrl}
                    onChange={(e) => setSongUrl(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => {
                        setSongName(member.practice_song_name || "");
                        setSongUrl(member.practice_song_url || "");
                        setIsEditingSong(false);
                      }}
                    >
                      취소
                    </Button>
                    <Button 
                      size="sm"
                      onClick={handleSaveSong}
                      disabled={isSaving}
                      className="gradient-grape"
                    >
                      {isSaving ? "저장 중..." : "저장"}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-muted/50">
                  {songName ? (
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{songName}</span>
                      {songUrl && isValidUrl(songUrl) && (
                        <a
                          href={songUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-sm text-primary hover:underline"
                        >
                          <ExternalLink className="w-4 h-4" />
                          링크
                        </a>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">
                      {member.isCurrentUser 
                        ? "연습 중인 곡을 등록해보세요!" 
                        : "등록된 연습곡이 없습니다"}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="pt-4 border-t">
            <Button
              variant="outline"
              className="w-full"
              onClick={() => onOpenChange(false)}
            >
              닫기
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={isKickDialogOpen} onOpenChange={setIsKickDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>멤버를 강퇴하시겠습니까?</AlertDialogTitle>
            <AlertDialogDescription>
              강퇴하면 해당 멤버는 더 이상 팀 정보를 볼 수 없습니다.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>취소</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleKickMember}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              강퇴하기
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <GoldenGrapeModal
        open={showGoldenModal}
        onOpenChange={setShowGoldenModal}
        goldenGrapeCount={goldenGrapes}
        onConfirm={() => setShowGoldenModal(false)}
        userId={member.user_id}
      />
    </>
  );
};

export default MemberDetailModal;