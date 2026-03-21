import { useState, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Camera, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Drawer,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerFooter,
  DrawerClose,
} from "@/components/ui/drawer";
import UserAvatar from "@/components/UserAvatar";

interface ProfileEditSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  currentNickname: string;
  currentAvatarUrl?: string | null;
  currentAvatarType?: "image" | "initial";
  onSaved: (updated: { nickname: string; avatarUrl: string | null; avatarType: "image" | "initial" }) => void;
}

const ProfileEditSheet = ({
  open,
  onOpenChange,
  userId,
  currentNickname,
  currentAvatarUrl,
  currentAvatarType = "initial",
  onSaved,
}: ProfileEditSheetProps) => {
  const [nickname, setNickname] = useState(currentNickname);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(currentAvatarUrl ?? null);
  const [avatarType, setAvatarType] = useState<"image" | "initial">(currentAvatarType);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      toast.error("이미지 파일은 2MB 이하만 가능해요.");
      return;
    }

    setUploading(true);
    try {
      const ext = file.name.split(".").pop();
      const path = `avatars/${userId}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from("profiles")
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from("profiles").getPublicUrl(path);
      // 캐시 버스팅
      const url = `${data.publicUrl}?t=${Date.now()}`;
      setAvatarUrl(url);
      setAvatarType("image");
    } catch (err: any) {
      toast.error("이미지 업로드에 실패했어요: " + (err?.message ?? "알 수 없는 오류"));
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveAvatar = () => {
    setAvatarUrl(null);
    setAvatarType("initial");
  };

  const handleSave = async () => {
    const trimmed = nickname.trim();
    if (!trimmed) {
      toast.error("닉네임을 입력해주세요.");
      return;
    }
    if (trimmed.length > 20) {
      toast.error("닉네임은 20자 이하로 입력해주세요.");
      return;
    }

    setSaving(true);
    const { error } = await supabase
      .from("profiles")
      .update({ nickname: trimmed, avatar_url: avatarUrl, avatar_type: avatarType })
      .eq("user_id", userId);
    setSaving(false);

    if (error) {
      toast.error("저장에 실패했어요: " + error.message);
      return;
    }

    toast.success("프로필이 저장되었어요!");
    onSaved({ nickname: trimmed, avatarUrl, avatarType });
    onOpenChange(false);
  };

  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="pb-safe">
        <DrawerHeader>
          <DrawerTitle>프로필 수정</DrawerTitle>
        </DrawerHeader>

        <div className="px-4 space-y-6">
          {/* 아바타 미리보기 + 변경 버튼 */}
          <div className="flex flex-col items-center gap-3">
            <div className="relative">
              <UserAvatar
                userId={userId}
                nickname={nickname || "?"}
                avatarUrl={avatarUrl}
                avatarType={avatarType}
                size="xl"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-primary text-white flex items-center justify-center shadow-md"
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Camera className="w-4 h-4" />
                )}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </div>

            {avatarType === "image" && avatarUrl && (
              <button
                type="button"
                onClick={handleRemoveAvatar}
                className="text-xs text-muted-foreground underline"
              >
                기본 아바타로 변경
              </button>
            )}
          </div>

          {/* 닉네임 */}
          <div className="space-y-2">
            <Label htmlFor="nickname">닉네임</Label>
            <Input
              id="nickname"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder="닉네임 입력 (최대 20자)"
              maxLength={20}
            />
            <p className="text-xs text-muted-foreground text-right">{nickname.length} / 20</p>
          </div>
        </div>

        <DrawerFooter>
          <Button onClick={handleSave} disabled={saving || uploading} className="w-full">
            {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : null}
            저장하기
          </Button>
          <DrawerClose asChild>
            <Button variant="outline" className="w-full">취소</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};

export default ProfileEditSheet;
