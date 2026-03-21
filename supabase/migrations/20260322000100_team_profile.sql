-- 팀 프로필: 한 줄 소개(bio) + 아바타 이미지(avatar_url) 추가
ALTER TABLE public.teams
  ADD COLUMN IF NOT EXISTS bio TEXT,
  ADD COLUMN IF NOT EXISTS avatar_url TEXT;

-- Storage: profiles 버킷의 teams/{team_id}/ 경로 사용
-- 팀장만 팀 아바타 업로드/삭제 허용
DROP POLICY IF EXISTS "Team leaders can upload team avatar" ON storage.objects;
CREATE POLICY "Team leaders can upload team avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'profiles'
  AND (storage.foldername(name))[1] = 'teams'
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = (storage.foldername(name))[2]
      AND t.leader_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team leaders can update team avatar" ON storage.objects;
CREATE POLICY "Team leaders can update team avatar"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'profiles'
  AND (storage.foldername(name))[1] = 'teams'
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = (storage.foldername(name))[2]
      AND t.leader_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team leaders can delete team avatar" ON storage.objects;
CREATE POLICY "Team leaders can delete team avatar"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'profiles'
  AND (storage.foldername(name))[1] = 'teams'
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = (storage.foldername(name))[2]
      AND t.leader_id = auth.uid()
  )
);
