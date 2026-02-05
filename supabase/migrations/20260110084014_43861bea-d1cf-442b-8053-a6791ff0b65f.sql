-- Add database constraint for max_grapes validation
ALTER TABLE public.teams 
ADD CONSTRAINT max_grapes_range 
CHECK (max_grapes >= 10 AND max_grapes <= 100);