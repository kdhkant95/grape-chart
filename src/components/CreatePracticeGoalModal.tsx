import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { CalendarIcon, Target } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";

type GrapeEnum = 10 | 20 | 30;

const NAME_MAX = 20;
const DESC_MAX = 100;

type SupabaseLikeError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

interface CreatePracticeGoalModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  teamId: string;
  onCreated?: () => void;
}

export default function CreatePracticeGoalModal({
  open,
  onOpenChange,
  teamId,
  onCreated,
}: CreatePracticeGoalModalProps) {
  const { user } = useAuth();
  const [name, setName] = useState("");
  const [startDate, setStartDate] = useState<Date | undefined>(undefined);
  const [endDate, setEndDate] = useState<Date | undefined>(undefined);
  const [grapeCount, setGrapeCount] = useState<GrapeEnum | undefined>(20);
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setName("");
    setStartDate(undefined);
    setEndDate(undefined);
    setGrapeCount(20);
    setDescription("");
    setIsSubmitting(false);
  }, [open]);

  const nameError = useMemo(() => {
    const trimmed = name.trim();
    if (!trimmed) return "연습계획명을 입력해주세요";
    if (trimmed.length > NAME_MAX) return `연습계획명은 ${NAME_MAX}자 이하여야 합니다`;
    return "";
  }, [name]);

  const descError = useMemo(() => {
    if (description.length > DESC_MAX) return `설명은 ${DESC_MAX}자 이하여야 합니다`;
    return "";
  }, [description]);

  const dateError = useMemo(() => {
    if (!startDate || !endDate) return "연습 기간을 선택해주세요";
    if (endDate < startDate) return "종료일은 시작일 이후여야 합니다";
    return "";
  }, [startDate, endDate]);

  const canSubmit = useMemo(() => {
    return (
      !!user &&
      !isSubmitting &&
      !nameError &&
      !descError &&
      !dateError &&
      !!grapeCount
    );
  }, [user, isSubmitting, nameError, descError, dateError, grapeCount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !canSubmit || !startDate || !endDate || !grapeCount) return;

    setIsSubmitting(true);
    const { error } = await supabase.from("practice_goals").insert({
      team_id: teamId,
      name: name.trim(),
      start_date: format(startDate, "yyyy-MM-dd"),
      end_date: format(endDate, "yyyy-MM-dd"),
      grape_count: grapeCount,
      description: description.trim() ? description.trim() : null,
      created_by: user.id,
    });

    setIsSubmitting(false);

    if (error) {
      const err = error as unknown as SupabaseLikeError;
      console.error("Create practice goal error:", err);

      // Most common local causes:
      // - migration not applied (relation does not exist)
      // - RLS blocks insert (permission denied / violates row level security)
      const msg = err.message ?? "";
      const code = err.code ?? "";
      const isMissingTable =
        code === "42P01" ||
        /relation .*practice_goals.* does not exist/i.test(msg) ||
        /Could not find the table/i.test(msg);
      const isRls =
        /row-level security/i.test(msg) ||
        /permission denied/i.test(msg) ||
        code === "42501";

      const description = isMissingTable
        ? "Supabase에 practice_goals 테이블(migration)이 아직 적용되지 않았을 수 있습니다."
        : isRls
          ? "권한(RLS) 때문에 저장이 막혔을 수 있습니다. 팀장 계정/정책 적용 여부를 확인해주세요."
          : msg
            ? msg
            : undefined;

      toast.error("연습 목표 추가에 실패했습니다.", { description });
      return;
    }

    toast.success("연습 목표가 추가되었습니다!");
    onOpenChange(false);
    onCreated?.();
  };

  const formatDisplayDate = (d?: Date) => (d ? format(d, "yyyy/MM/dd") : "");

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-3xl shadow-grape">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Target className="w-5 h-5 text-primary" />
              연습 추가
            </DialogTitle>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-2">
          <div className="space-y-2">
            <Label htmlFor="goalName">
              연습계획 명 <span className="text-destructive">*</span>
            </Label>
            <Input
              id="goalName"
              placeholder="예) 밴드 곡 연습"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={NAME_MAX}
              className={cn("h-11", nameError && "border-destructive")}
            />
            <div className="flex items-center justify-between text-xs">
              <p className="text-destructive">{nameError}</p>
              <p className="text-muted-foreground">{name.length}/{NAME_MAX}</p>
            </div>
          </div>

          <div className="space-y-2">
            <Label>
              연습 기간 <span className="text-destructive">*</span>
            </Label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-11 justify-start font-normal",
                      !startDate && "text-muted-foreground",
                      dateError && "border-destructive",
                    )}
                  >
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    {startDate ? formatDisplayDate(startDate) : "시작일 선택"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={startDate}
                    onSelect={(d) => setStartDate(d ?? undefined)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>

              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    className={cn(
                      "h-11 justify-start font-normal",
                      !endDate && "text-muted-foreground",
                      dateError && "border-destructive",
                    )}
                  >
                    <CalendarIcon className="w-4 h-4 mr-2" />
                    {endDate ? formatDisplayDate(endDate) : "종료일 선택"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={endDate}
                    onSelect={(d) => setEndDate(d ?? undefined)}
                    initialFocus
                  />
                </PopoverContent>
              </Popover>
            </div>

            {dateError && <p className="text-xs text-destructive">{dateError}</p>}
          </div>

          <div className="space-y-2">
            <Label>
              포도알 수 <span className="text-destructive">*</span>
            </Label>
            <Select
              value={String(grapeCount ?? "")}
              onValueChange={(v) => setGrapeCount(Number(v) as GrapeEnum)}
            >
              <SelectTrigger className="h-11">
                <SelectValue placeholder="포도알 수 선택" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10알</SelectItem>
                <SelectItem value="20">20알</SelectItem>
                <SelectItem value="30">30알</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="goalDesc">설명 (선택)</Label>
            <Textarea
              id="goalDesc"
              placeholder="어떤 것을 연습할지 간단히 적어보세요"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={DESC_MAX}
              className={cn("min-h-[100px]", descError && "border-destructive")}
            />
            <div className="flex items-center justify-between text-xs">
              <p className="text-destructive">{descError}</p>
              <p className="text-muted-foreground">{description.length}/{DESC_MAX}</p>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-12"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              취소
            </Button>
            <Button
              type="submit"
              className="flex-1 h-12 gradient-grape hover:opacity-90"
              disabled={!canSubmit}
            >
              {isSubmitting ? "처리 중..." : "연습 만들기"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

