-- Goal-based progress + membership history (for "연습 목표 단위 포도알")
-- Keeps existing team_members behavior (join = insert, leave/kick = delete) but records history via RPC.

-- 1) Membership history (periods)
CREATE TABLE IF NOT EXISTS public.team_member_periods (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  joined_at timestamp with time zone NOT NULL,
  left_at timestamp with time zone,
  left_reason text,
  left_by uuid,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.team_member_periods ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can view membership periods" ON public.team_member_periods;
CREATE POLICY "Team members can view membership periods"
ON public.team_member_periods
FOR SELECT
USING (
  auth.role() = 'authenticated'::text
  AND team_id IN (SELECT tm.team_id FROM public.team_members tm WHERE tm.user_id = auth.uid())
);

-- 2) Goal-based practice logs (separate from existing practice_logs)
CREATE TABLE IF NOT EXISTS public.practice_goal_logs (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id uuid NOT NULL REFERENCES public.practice_goals(id) ON DELETE CASCADE,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  checked_at timestamp with time zone NOT NULL DEFAULT now(),
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT practice_goal_logs_goal_team_match CHECK (team_id IS NOT NULL)
);

ALTER TABLE public.practice_goal_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can view goal logs" ON public.practice_goal_logs;
CREATE POLICY "Team members can view goal logs"
ON public.practice_goal_logs
FOR SELECT
USING (
  auth.role() = 'authenticated'::text
  AND team_id IN (SELECT tm.team_id FROM public.team_members tm WHERE tm.user_id = auth.uid())
);

-- direct insert is not allowed; use RPC to enforce time window + self-only
DROP POLICY IF EXISTS "Users can insert own goal logs" ON public.practice_goal_logs;

-- 3) RPC: leave team (records period + deletes membership)
CREATE OR REPLACE FUNCTION public.leave_team(_team_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _joined_at timestamptz;
BEGIN
  SELECT joined_at INTO _joined_at
  FROM public.team_members
  WHERE team_id = _team_id AND user_id = auth.uid();

  IF _joined_at IS NULL THEN
    RAISE EXCEPTION 'not_a_member';
  END IF;

  INSERT INTO public.team_member_periods(team_id, user_id, joined_at, left_at, left_reason, left_by)
  VALUES (_team_id, auth.uid(), _joined_at, now(), 'left', auth.uid());

  DELETE FROM public.team_members
  WHERE team_id = _team_id AND user_id = auth.uid();
END;
$$;

-- 4) RPC: kick member (leader-only)
CREATE OR REPLACE FUNCTION public.kick_team_member(_team_id uuid, _user_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _leader uuid;
  _joined_at timestamptz;
BEGIN
  SELECT leader_id INTO _leader FROM public.teams WHERE id = _team_id;
  IF _leader IS NULL OR _leader <> auth.uid() THEN
    RAISE EXCEPTION 'not_leader';
  END IF;

  SELECT joined_at INTO _joined_at
  FROM public.team_members
  WHERE team_id = _team_id AND user_id = _user_id;

  IF _joined_at IS NULL THEN
    RAISE EXCEPTION 'target_not_a_member';
  END IF;

  INSERT INTO public.team_member_periods(team_id, user_id, joined_at, left_at, left_reason, left_by)
  VALUES (_team_id, _user_id, _joined_at, now(), 'kicked', auth.uid());

  DELETE FROM public.team_members
  WHERE team_id = _team_id AND user_id = _user_id;
END;
$$;

-- 5) RPC: get participants for a goal (includes ex-members as "탈퇴")
CREATE OR REPLACE FUNCTION public.get_goal_participants(_goal_id uuid)
RETURNS TABLE(
  user_id uuid,
  nickname text,
  avatar_url text,
  status text
)
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  WITH g AS (
    SELECT id, team_id, start_date, end_date
    FROM public.practice_goals
    WHERE id = _goal_id
  ),
  current_members AS (
    SELECT tm.user_id
    FROM public.team_members tm
    JOIN g ON g.team_id = tm.team_id
  ),
  period_members AS (
    SELECT DISTINCT p.user_id,
      CASE
        WHEN p.left_at IS NULL THEN 'active'
        ELSE 'left'
      END AS status
    FROM public.team_member_periods p
    JOIN g ON g.team_id = p.team_id
    WHERE p.joined_at::date <= g.end_date
      AND (p.left_at IS NULL OR p.left_at::date >= g.start_date)
  ),
  all_users AS (
    SELECT user_id, 'active'::text AS status FROM current_members
    UNION
    SELECT user_id, 'left'::text AS status FROM period_members
  ),
  dedup AS (
    SELECT user_id,
           CASE WHEN bool_or(status = 'active') THEN 'active' ELSE 'left' END AS status
    FROM all_users
    GROUP BY user_id
  )
  SELECT d.user_id,
         pr.nickname,
         pr.avatar_url,
         d.status
  FROM dedup d
  LEFT JOIN public.profiles pr ON pr.user_id = d.user_id
  WHERE EXISTS (
    SELECT 1 FROM g
    WHERE g.team_id IN (SELECT tm.team_id FROM public.team_members tm WHERE tm.user_id = auth.uid())
  );
$$;

-- 6) RPC: add one goal log (self-only + within goal dates + must be current member)
CREATE OR REPLACE FUNCTION public.add_goal_log(_goal_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _team_id uuid;
  _start date;
  _end date;
  _is_member boolean;
BEGIN
  SELECT team_id, start_date, end_date INTO _team_id, _start, _end
  FROM public.practice_goals
  WHERE id = _goal_id;

  IF _team_id IS NULL THEN
    RAISE EXCEPTION 'goal_not_found';
  END IF;

  IF now()::date < _start OR now()::date > _end THEN
    RAISE EXCEPTION 'out_of_range';
  END IF;

  SELECT EXISTS(
    SELECT 1 FROM public.team_members tm WHERE tm.team_id = _team_id AND tm.user_id = auth.uid()
  ) INTO _is_member;

  IF NOT _is_member THEN
    RAISE EXCEPTION 'not_a_member';
  END IF;

  INSERT INTO public.practice_goal_logs(goal_id, team_id, user_id)
  VALUES (_goal_id, _team_id, auth.uid());
END;
$$;

