-- penalty_expires_at 컬럼이 없으면 추가 (이전 migration 부분 실패 보완)
ALTER TABLE public.team_members
  ADD COLUMN IF NOT EXISTS penalty_expires_at TIMESTAMPTZ;

-- set_member_penalty RPC (이전 migration 부분 실패 보완)
CREATE OR REPLACE FUNCTION public.set_member_penalty(
  _team_id uuid,
  _user_id uuid,
  _penalty boolean,
  _days integer DEFAULT 7
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.teams WHERE id = _team_id AND leader_id = auth.uid()
  ) THEN
    RAISE EXCEPTION 'not_leader';
  END IF;

  UPDATE public.team_members
  SET
    is_penalty = _penalty,
    penalty_expires_at = CASE
      WHEN _penalty THEN now() + (_days || ' days')::interval
      ELSE NULL
    END
  WHERE team_id = _team_id AND user_id = _user_id;
END;
$$;

-- add_goal_log: 반환 타입 변경 (void → TABLE)
DROP FUNCTION IF EXISTS public.add_goal_log(uuid);
CREATE FUNCTION public.add_goal_log(_goal_id uuid)
RETURNS TABLE(is_first_completer boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _team_id uuid;
  _start date;
  _end date;
  _grape_count integer;
  _is_member boolean;
  _my_count integer;
  _others_done integer;
BEGIN
  SELECT team_id, start_date, end_date, grape_count
  INTO _team_id, _start, _end, _grape_count
  FROM public.practice_goals
  WHERE id = _goal_id;

  IF _team_id IS NULL THEN RAISE EXCEPTION 'goal_not_found'; END IF;
  IF now()::date < _start OR now()::date > _end THEN RAISE EXCEPTION 'out_of_range'; END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.team_members tm
    WHERE tm.team_id = _team_id AND tm.user_id = auth.uid()
  ) INTO _is_member;

  IF NOT _is_member THEN RAISE EXCEPTION 'not_a_member'; END IF;

  INSERT INTO public.practice_goal_logs(goal_id, team_id, user_id)
  VALUES (_goal_id, _team_id, auth.uid());

  SELECT COUNT(*) INTO _my_count
  FROM public.practice_goal_logs
  WHERE goal_id = _goal_id AND user_id = auth.uid();

  SELECT COUNT(DISTINCT user_id) INTO _others_done
  FROM (
    SELECT user_id, COUNT(*) AS cnt
    FROM public.practice_goal_logs
    WHERE goal_id = _goal_id AND user_id <> auth.uid()
    GROUP BY user_id
    HAVING COUNT(*) >= _grape_count
  ) sub;

  RETURN QUERY SELECT (_my_count >= _grape_count AND _others_done = 0);
END;
$$;

-- grant_penalty_by_completer: 1등 완성자가 벌칙 부여
CREATE OR REPLACE FUNCTION public.grant_penalty_by_completer(
  _goal_id uuid,
  _target_user_id uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _team_id uuid;
  _grape_count integer;
  _my_count integer;
  _others_done integer;
BEGIN
  SELECT team_id, grape_count INTO _team_id, _grape_count
  FROM public.practice_goals WHERE id = _goal_id;

  IF _team_id IS NULL THEN RAISE EXCEPTION 'goal_not_found'; END IF;

  SELECT COUNT(*) INTO _my_count
  FROM public.practice_goal_logs
  WHERE goal_id = _goal_id AND user_id = auth.uid();

  IF _my_count < _grape_count THEN RAISE EXCEPTION 'not_completed'; END IF;

  SELECT COUNT(DISTINCT user_id) INTO _others_done
  FROM (
    SELECT user_id, COUNT(*) AS cnt
    FROM public.practice_goal_logs
    WHERE goal_id = _goal_id AND user_id <> auth.uid()
    GROUP BY user_id
    HAVING COUNT(*) >= _grape_count
  ) sub;

  IF _others_done > 0 THEN RAISE EXCEPTION 'not_first_completer'; END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.team_members
    WHERE team_id = _team_id AND user_id = _target_user_id
  ) THEN
    RAISE EXCEPTION 'target_not_member';
  END IF;

  UPDATE public.team_members
  SET is_penalty = true,
      penalty_expires_at = now() + interval '7 days'
  WHERE team_id = _team_id AND user_id = _target_user_id;
END;
$$;
