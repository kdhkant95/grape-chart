-- Allow public (anonymous) access to profiles for share page
CREATE POLICY "Anyone can view profiles for share page" 
ON public.profiles 
FOR SELECT 
TO anon
USING (true);