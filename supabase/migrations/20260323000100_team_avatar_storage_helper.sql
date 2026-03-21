-- 팀 아바타 Storage RLS: 서브쿼리/경로 파싱 이슈를 피하기 위해 SECURITY DEFINER 헬퍼 사용
-- (storage.objects INSERT 시 public.teams 조회가 RLS/컨텍스트에서 실패하는 경우 대비)

CREATE OR REPLACE FUNCTION public.team_avatar_upload_allowed(_object_name text, _user_id uuid)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p text;
  seg1 text;
  seg2 text;
  seg3 text;
BEGIN
  IF _object_name IS NULL OR _user_id IS NULL THEN
    RETURN false;
  END IF;

  p := trim(both '/' from _object_name);
  seg1 := split_part(p, '/', 1);
  seg2 := split_part(p, '/', 2);
  seg3 := split_part(p, '/', 3);

  IF seg1 <> 'teams' OR seg2 = '' OR seg3 = '' THEN
    RETURN false;
  END IF;

  IF seg2 !~ '^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$' THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1
    FROM public.teams t
    WHERE t.id = seg2::uuid
      AND t.leader_id = _user_id
  );
EXCEPTION
  WHEN invalid_text_representation THEN
    RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.team_avatar_upload_allowed(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.team_avatar_upload_allowed(text, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.team_avatar_upload_allowed(text, uuid) TO service_role;

DROP POLICY IF EXISTS "Team leaders can upload team avatar" ON storage.objects;
CREATE POLICY "Team leaders can upload team avatar"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'profiles'
  AND public.team_avatar_upload_allowed(name, auth.uid())
);

DROP POLICY IF EXISTS "Team leaders can update team avatar" ON storage.objects;
CREATE POLICY "Team leaders can update team avatar"
ON storage.objects FOR UPDATE TO authenticated
USING (
  bucket_id = 'profiles'
  AND public.team_avatar_upload_allowed(name, auth.uid())
)
WITH CHECK (
  bucket_id = 'profiles'
  AND public.team_avatar_upload_allowed(name, auth.uid())
);

DROP POLICY IF EXISTS "Team leaders can delete team avatar" ON storage.objects;
CREATE POLICY "Team leaders can delete team avatar"
ON storage.objects FOR DELETE TO authenticated
USING (
  bucket_id = 'profiles'
  AND public.team_avatar_upload_allowed(name, auth.uid())
);
