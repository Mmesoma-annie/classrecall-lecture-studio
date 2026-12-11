CREATE OR REPLACE FUNCTION public.user_group_ids()
RETURNS SETOF uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT group_id FROM public.group_members WHERE user_id = auth.uid()
$$;
REVOKE EXECUTE ON FUNCTION public.user_group_ids() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.user_group_ids() TO authenticated, service_role;

DROP POLICY IF EXISTS "Signed-in users can view profiles" ON public.profiles;
CREATE POLICY "Users see own, groupmates and admins see all" ON public.profiles
FOR SELECT TO authenticated USING (
  id = (select auth.uid())
  OR (select public.has_role((select auth.uid()), 'admin'::app_role))
  OR id IN (SELECT gm.user_id FROM public.group_members gm WHERE gm.group_id IN (SELECT public.user_group_ids()))
);