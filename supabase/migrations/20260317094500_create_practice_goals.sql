-- Practice goals (연습 목표/연습 계획)
-- Leader can create/delete; members can read.

CREATE TABLE IF NOT EXISTS public.practice_goals (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  team_id uuid NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  name text NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  grape_count integer NOT NULL,
  description text,
  created_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT practice_goals_grape_count_check CHECK (grape_count IN (10, 20, 30)),
  CONSTRAINT practice_goals_date_range_check CHECK (end_date >= start_date)
);

ALTER TABLE public.practice_goals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Team members can view practice goals" ON public.practice_goals;
CREATE POLICY "Team members can view practice goals"
ON public.practice_goals
FOR SELECT
USING (
  auth.role() = 'authenticated'::text
  AND team_id IN (
    SELECT tm.team_id FROM public.team_members tm WHERE tm.user_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team leaders can create practice goals" ON public.practice_goals;
CREATE POLICY "Team leaders can create practice goals"
ON public.practice_goals
FOR INSERT
WITH CHECK (
  auth.uid() = created_by
  AND EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id = practice_goals.team_id
      AND t.leader_id = auth.uid()
  )
);

DROP POLICY IF EXISTS "Team leaders can delete practice goals" ON public.practice_goals;
CREATE POLICY "Team leaders can delete practice goals"
ON public.practice_goals
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.teams t
    WHERE t.id = practice_goals.team_id
      AND t.leader_id = auth.uid()
  )
);

