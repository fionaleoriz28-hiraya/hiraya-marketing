DROP POLICY IF EXISTS "admins update conversations" ON public.conversations;
DROP POLICY IF EXISTS "agents update conversations" ON public.conversations;
DROP POLICY IF EXISTS "owners update own conversations" ON public.conversations;

CREATE POLICY "authorized conversation updates"
  ON public.conversations
  FOR UPDATE
  TO authenticated
  USING (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (
      (select public.has_role((select auth.uid()), 'agent'::public.app_role))
      AND (agent_id IS NULL OR agent_id = (select auth.uid()))
    )
    OR user_id = (select auth.uid())
  )
  WITH CHECK (
    (select public.has_role((select auth.uid()), 'admin'::public.app_role))
    OR (
      (select public.has_role((select auth.uid()), 'agent'::public.app_role))
      AND (agent_id IS NULL OR agent_id = (select auth.uid()))
    )
    OR (
      user_id = (select auth.uid())
      AND (
        mode <> 'agent'
        OR (select public.has_active_pro_subscription())
      )
    )
  );