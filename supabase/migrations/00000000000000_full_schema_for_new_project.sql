-- ============================================================
-- 포도알 (grape-track-studio) 전체 스키마
-- 새 Supabase 프로젝트에서 SQL Editor로 한 번에 실행하세요.
-- ============================================================

-- 1. 테이블 생성 (teams 먼저, leader_id FK는 나중에 추가)
CREATE TABLE IF NOT EXISTS public.teams (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  max_grapes INTEGER NOT NULL DEFAULT 30,
  invite_code TEXT NOT NULL UNIQUE DEFAULT substring(gen_random_uuid()::text, 1, 8),
  leader_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  nickname TEXT NOT NULL,
  avatar_url TEXT,
  team_id UUID REFERENCES public.teams(id) ON DELETE SET NULL,
  golden_grapes INTEGER NOT NULL DEFAULT 0,
  current_grape_count INTEGER NOT NULL DEFAULT 0,
  practice_song_name TEXT,
  practice_song_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.practice_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  checked_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- leader_id FK (profiles 생성 후에만 추가 가능)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'teams_leader_id_fkey' AND conrelid = 'public.teams'::regclass
  ) THEN
    ALTER TABLE public.teams
      ADD CONSTRAINT teams_leader_id_fkey
      FOREIGN KEY (leader_id) REFERENCES public.profiles(user_id) ON DELETE CASCADE;
  END IF;
END $$;

-- max_grapes 제약
ALTER TABLE public.teams
  DROP CONSTRAINT IF EXISTS max_grapes_range;
ALTER TABLE public.teams
  ADD CONSTRAINT max_grapes_range
  CHECK (max_grapes >= 10 AND max_grapes <= 100);

-- 2. team_members (다대다)
CREATE TABLE IF NOT EXISTS public.team_members (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.profiles(user_id) ON DELETE CASCADE,
  team_id UUID NOT NULL REFERENCES public.teams(id) ON DELETE CASCADE,
  joined_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, team_id)
);

-- 3. 함수
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE OR REPLACE FUNCTION public.get_user_team_ids(_user_id uuid)
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT team_id FROM public.team_members WHERE user_id = _user_id;
$$;

CREATE OR REPLACE FUNCTION public.is_team_member(_user_id uuid, _team_id uuid)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.team_members
    WHERE user_id = _user_id AND team_id = _team_id
  );
$$;

-- 4. 트리거
DROP TRIGGER IF EXISTS update_teams_updated_at ON public.teams;
CREATE TRIGGER update_teams_updated_at
  BEFORE UPDATE ON public.teams
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 5. RLS 활성화
ALTER TABLE public.teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.practice_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- 6. 정책 (기존 정책 제거 후 생성)
-- profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own and team profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view team member profiles" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can view profiles for share page" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can view team member profiles" ON public.profiles FOR SELECT USING (
  user_id IN (
    SELECT tm.user_id FROM public.team_members tm
    WHERE tm.team_id IN (SELECT public.get_user_team_ids(auth.uid()))
  )
);
CREATE POLICY "Anyone can view profiles for share page" ON public.profiles FOR SELECT TO anon USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);

-- teams
DROP POLICY IF EXISTS "Anyone can view teams" ON public.teams;
DROP POLICY IF EXISTS "Authenticated users can view teams" ON public.teams;

CREATE POLICY "Authenticated users can view teams" ON public.teams FOR SELECT USING (auth.role() = 'authenticated'::text);
CREATE POLICY "Team leaders can update their teams" ON public.teams FOR UPDATE USING (auth.uid() = leader_id);
CREATE POLICY "Authenticated users can create teams" ON public.teams FOR INSERT WITH CHECK (auth.uid() = leader_id);

-- practice_logs
DROP POLICY IF EXISTS "Users can view team practice logs" ON public.practice_logs;
DROP POLICY IF EXISTS "Anyone can view practice logs for share page" ON public.practice_logs;

CREATE POLICY "Users can view team practice logs" ON public.practice_logs FOR SELECT USING (
  auth.uid() = user_id
  OR EXISTS (
    SELECT 1 FROM public.team_members tm1
    JOIN public.team_members tm2 ON tm1.team_id = tm2.team_id AND tm2.user_id = practice_logs.user_id
    WHERE tm1.user_id = auth.uid()
  )
);
CREATE POLICY "Anyone can view practice logs for share page" ON public.practice_logs FOR SELECT TO anon USING (true);
CREATE POLICY "Users can insert own practice logs" ON public.practice_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- team_members
DROP POLICY IF EXISTS "Users can view team members of their teams" ON public.team_members;
DROP POLICY IF EXISTS "Users can view own team memberships" ON public.team_members;
DROP POLICY IF EXISTS "Users can view other members of their teams" ON public.team_members;

CREATE POLICY "Users can view own team memberships" ON public.team_members FOR SELECT USING (user_id = auth.uid());
CREATE POLICY "Users can view other members of their teams" ON public.team_members FOR SELECT USING (
  team_id IN (SELECT public.get_user_team_ids(auth.uid()))
);
CREATE POLICY "Users can join teams" ON public.team_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can leave teams" ON public.team_members FOR DELETE USING (auth.uid() = user_id);
