-- ============================================================
-- 계정 탈퇴 시 개인정보 완전 파기를 위한 FK CASCADE 추가
-- practice_logs, practice_goal_logs, team_member_periods의
-- user_id에 profiles(user_id) ON DELETE CASCADE 연결
-- ============================================================

-- 1) 고아 레코드 정리 (FK 추가 전에 profiles가 없는 레코드 삭제)
DELETE FROM public.practice_logs
WHERE user_id NOT IN (SELECT user_id FROM public.profiles);

DELETE FROM public.practice_goal_logs
WHERE user_id NOT IN (SELECT user_id FROM public.profiles);

DELETE FROM public.team_member_periods
WHERE user_id NOT IN (SELECT user_id FROM public.profiles);

-- 2) practice_logs: user_id → profiles(user_id) ON DELETE CASCADE
ALTER TABLE public.practice_logs
  DROP CONSTRAINT IF EXISTS practice_logs_user_fkey;

ALTER TABLE public.practice_logs
  ADD CONSTRAINT practice_logs_user_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(user_id)
  ON DELETE CASCADE;

-- 3) practice_goal_logs: user_id → profiles(user_id) ON DELETE CASCADE
ALTER TABLE public.practice_goal_logs
  DROP CONSTRAINT IF EXISTS practice_goal_logs_user_fkey;

ALTER TABLE public.practice_goal_logs
  ADD CONSTRAINT practice_goal_logs_user_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(user_id)
  ON DELETE CASCADE;

-- 4) team_member_periods: user_id → profiles(user_id) ON DELETE CASCADE
ALTER TABLE public.team_member_periods
  DROP CONSTRAINT IF EXISTS team_member_periods_user_fkey;

ALTER TABLE public.team_member_periods
  ADD CONSTRAINT team_member_periods_user_fkey
  FOREIGN KEY (user_id)
  REFERENCES public.profiles(user_id)
  ON DELETE CASCADE;

-- 5) delete_account RPC
-- Edge Function에서 호출; SECURITY DEFINER로 profiles 삭제를 수행
-- (직접 호출해도 안전하도록 auth.uid() 검증 포함)
CREATE OR REPLACE FUNCTION public.delete_own_account()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _user_id uuid := auth.uid();
  _led_team RECORD;
  _member_row RECORD;
  _other_member_count integer;
BEGIN
  IF _user_id IS NULL THEN
    RAISE EXCEPTION 'not_authenticated';
  END IF;

  -- 팀원이 남아있는 팀의 팀장 여부 확인
  FOR _led_team IN
    SELECT id, name FROM public.teams WHERE leader_id = _user_id
  LOOP
    SELECT COUNT(*) INTO _other_member_count
    FROM public.team_members
    WHERE team_id = _led_team.id AND user_id <> _user_id;

    IF _other_member_count > 0 THEN
      RAISE EXCEPTION 'leader_with_members:%', _led_team.name;
    END IF;
  END LOOP;

  -- 팀원으로 속한 팀에서 탈퇴 기록 남기기
  FOR _member_row IN
    SELECT tm.team_id, tm.joined_at
    FROM public.team_members tm
    LEFT JOIN public.teams t ON t.id = tm.team_id
    WHERE tm.user_id = _user_id
      AND (t.leader_id IS NULL OR t.leader_id <> _user_id)
  LOOP
    INSERT INTO public.team_member_periods(
      team_id, user_id, joined_at, left_at, left_reason, left_by
    ) VALUES (
      _member_row.team_id, _user_id, _member_row.joined_at,
      now(), 'account_deleted', _user_id
    );
  END LOOP;

  -- profiles 삭제 → CASCADE로 아래 항목 자동 삭제:
  --   team_members (user_id)
  --   teams (leader_id) → 단, 위에서 팀원 없는 경우만 통과됨
  --   practice_logs (user_id)
  --   practice_goal_logs (user_id)
  --   team_member_periods (user_id)
  DELETE FROM public.profiles WHERE user_id = _user_id;
END;
$$;

-- RPC 직접 호출은 인증된 유저만 가능
REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated;
