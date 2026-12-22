DROP POLICY IF EXISTS "owners read own conversations" ON public.conversations;
CREATE POLICY "owners read own conversations"
  ON public.conversations
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners create own conversations" ON public.conversations;
CREATE POLICY "owners create own conversations"
  ON public.conversations
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners delete own conversations" ON public.conversations;
CREATE POLICY "owners delete own conversations"
  ON public.conversations
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners read own agent requests" ON public.agent_requests;
CREATE POLICY "owners read own agent requests"
  ON public.agent_requests
  FOR SELECT
  TO authenticated
  USING (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "pro owners create agent requests" ON public.agent_requests;
CREATE POLICY "pro owners create agent requests"
  ON public.agent_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = (select auth.uid())
    AND (select public.has_active_pro_subscription())
  );

DROP POLICY IF EXISTS "owners update own agent requests" ON public.agent_requests;
CREATE POLICY "owners update own agent requests"
  ON public.agent_requests
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (user_id = (select auth.uid()));

DROP POLICY IF EXISTS "owners delete own agent requests" ON public.agent_requests;
CREATE POLICY "owners delete own agent requests"
  ON public.agent_requests
  FOR DELETE
  TO authenticated
  USING (user_id = (select auth.uid()));