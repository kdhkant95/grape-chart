import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Link2 } from "lucide-react";
import { toast } from "sonner";
import GrapeIcon from "@/components/GrapeIcon";

interface GoldenGrapeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  goldenGrapeCount: number;
  onConfirm: () => void;
  userId?: string;
}

const GoldenGrapeModal = ({
  open,
  onOpenChange,
  goldenGrapeCount,
  onConfirm,
  userId,
}: GoldenGrapeModalProps) => {
  const handleShare = () => {
    if (userId) {
      const shareUrl = `${window.location.origin}/share/${userId}`;
      navigator.clipboard.writeText(shareUrl);
      toast.success("✅ 링크가 복사되었어요!", {
        description: "친구들에게 자랑해보세요",
      });
    }
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md text-center">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold text-center">
            🏆 황금 포도 획득!
          </DialogTitle>
          <DialogDescription className="text-center text-lg pt-4">
            축하합니다! 모든 포도알을 채워 황금 포도를 획득했습니다!
          </DialogDescription>
        </DialogHeader>

        <div className="py-8 flex flex-col items-center gap-4">
          {/* Golden grapes animation */}
          <div className="relative">
            <div className={cn("animate-golden-shimmer")}>
              <GrapeIcon size={96} />
            </div>
            <div className="absolute -top-2 -right-2 w-8 h-8 rounded-full gradient-golden flex items-center justify-center text-golden-dark font-bold text-sm animate-pulse">
              ✦
            </div>
          </div>

          <div className="flex items-center gap-2 px-6 py-3 rounded-full bg-golden/20 border-2 border-golden">
            <span className="text-2xl font-bold text-golden-dark">
              총 {goldenGrapeCount}개
            </span>
          </div>

          <p className="text-muted-foreground">
            새로운 포도알 보드가 시작됩니다!
          </p>
        </div>

        {/* Action Buttons Row */}
        <div className="flex gap-2 w-full">
          {/* Share Button */}
          <Button
            type="button"
            variant="outline"
            className="flex-1 h-11 font-semibold"
            onClick={handleShare}
          >
            <Link2 className="w-4 h-4 mr-2" />
            자랑하기
          </Button>

          {/* Donation Button */}
          <a
            href="https://www.buymeacoffee.com/kdhkant95"
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button
              type="button"
              className="w-full h-11 font-semibold text-white hover:brightness-110 transition-all"
              style={{ backgroundColor: '#FFB84D' }}
            >
              ☕ 커피 선물하기
            </Button>
          </a>
        </div>

        <Button
          onClick={onConfirm}
          className="w-full h-12 gradient-golden text-golden-dark font-bold text-lg"
        >
          확인
        </Button>
      </DialogContent>
    </Dialog>
  );
};

export default GoldenGrapeModal;
