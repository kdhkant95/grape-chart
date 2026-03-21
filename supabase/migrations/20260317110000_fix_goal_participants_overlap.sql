-- Fix goal participants to respect "joined during goal period" for current members.
-- Previously, all current members were included regardless of joined_at.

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
    WHERE tm.joined_at::date <= g.end_date
  ),
  period_members AS (
    SELECT DISTINCT p.user_id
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

