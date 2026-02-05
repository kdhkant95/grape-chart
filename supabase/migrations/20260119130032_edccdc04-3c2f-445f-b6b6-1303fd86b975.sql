-- Allow anonymous users to read practice logs for share page
CREATE POLICY "Anyone can view practice logs for share page" 
ON public.practice_logs 
FOR SELECT 
TO anon
USING (true);