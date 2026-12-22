CREATE POLICY "owners update own conversations"
  ON public.conversations
  FOR UPDATE
  TO authenticated
  USING (user_id = (select auth.uid()))
  WITH CHECK (
    user_id = (select auth.uid())
    AND (
      mode <> 'agent'
      OR (select public.has_active_pro_subscription())
    )
  );