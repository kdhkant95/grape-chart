-- 팀 아바타 Storage RLS: storage.foldername()이 환경에 따라 RLS에서 실패할 수 있음
-- → split_part(name, '/', n)으로 teams/{team_id}/filename 경로 검증

DROP POLICY IF EXISTS "Team leaders can upload team avatar" ON storage.objects;
CREATE POLICY "Team leaders can upload team avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'profiles'
  AND split_part(name, '/', 1) = 'teams'
  AND split_part(name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND split_part(name, '/', 3) <> ''
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = split_part(name, '/', 2)
      AND t.leader_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team leaders can update team avatar" ON storage.objects;
CREATE POLICY "Team leaders can update team avatar"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'profiles'
  AND split_part(name, '/', 1) = 'teams'
  AND split_part(name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = split_part(name, '/', 2)
      AND t.leader_id = auth.uid()
  )
)
WITH CHECK (
  bucket_id = 'profiles'
  AND split_part(name, '/', 1) = 'teams'
  AND split_part(name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = split_part(name, '/', 2)
      AND t.leader_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team leaders can delete team avatar" ON storage.objects;
CREATE POLICY "Team leaders can delete team avatar"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'profiles'
  AND split_part(name, '/', 1) = 'teams'
  AND split_part(name, '/', 2) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id::text = split_part(name, '/', 2)
      AND t.leader_id = auth.uid()
  )
);
