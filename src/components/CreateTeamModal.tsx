import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users } from "lucide-react";

interface CreateTeamModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreateTeam: (name: string) => void;
}

const CreateTeamModal = ({ open, onOpenChange, onCreateTeam }: CreateTeamModalProps) => {
  const [teamName, setTeamName] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!teamName.trim()) {
      setError("팀 이름을 입력해주세요");
      return;
    }
    
    if (teamName.length > 20) {
      setError("팀 이름은 20자 이하로 입력해주세요");
      return;
    }

    onCreateTeam(teamName.trim());
    setTeamName("");
    setError("");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mx-auto w-16 h-16 rounded-full gradient-grape flex items-center justify-center mb-4">
            <Users className="w-8 h-8 text-primary-foreground" />
          </div>
          <DialogTitle className="text-center text-xl">새 팀 만들기</DialogTitle>
          <DialogDescription className="text-center">
            팀을 만들고 멤버들과 함께 연습 기록을 공유하세요
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
          <div className="space-y-2">
            <Label htmlFor="teamName">팀 이름</Label>
            <Input
              id="teamName"
              placeholder="예: 록밴드 연습팀"
              value={teamName}
              onChange={(e) => {
                setTeamName(e.target.value);
                setError("");
              }}
              className="h-12 text-lg"
              maxLength={20}
            />
            {error && (
              <p className="text-sm text-destructive">{error}</p>
            )}
            <p className="text-xs text-muted-foreground text-right">
              {teamName.length}/20
            </p>
          </div>

          <div className="flex gap-3">
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-12"
              onClick={() => onOpenChange(false)}
            >
              취소
            </Button>
            <Button
              type="submit"
              className="flex-1 h-12 gradient-grape hover:opacity-90"
            >
              팀 만들기
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateTeamModal;
