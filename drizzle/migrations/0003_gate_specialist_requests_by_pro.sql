CREATE OR REPLACE FUNCTION public.has_active_pro_subscription()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT auth.uid() IS NOT NULL AND EXISTS (
    SELECT 1
    FROM public.subscriptions
    WHERE user_id = auth.uid()
      AND plan = 'pro'
      AND status IN ('active', 'trialing')
  )
$$;

REVOKE ALL ON FUNCTION public.has_active_pro_subscription() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.has_active_pro_subscription() FROM anon;
GRANT EXECUTE ON FUNCTION public.has_active_pro_subscription() TO authenticated;

CREATE OR REPLACE FUNCTION public.set_conversation_mode(_conversation_id uuid, _mode text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  conversation_owner uuid;
  assigned_agent uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
  END IF;

  IF _mode IS NULL OR _mode NOT IN ('ai', 'agent') THEN
    RAISE EXCEPTION 'Invalid conversation mode' USING ERRCODE = '22023';
  END IF;

  SELECT user_id, agent_id
    INTO conversation_owner, assigned_agent
    FROM public.conversations
    WHERE id = _conversation_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conversation not found' USING ERRCODE = 'P0002';
  END IF;

  IF auth.uid() = conversation_owner THEN
    IF _mode = 'agent' AND NOT public.has_active_pro_subscription() THEN
      RAISE EXCEPTION 'Live Rep support requires an active Pro subscription' USING ERRCODE = '42501';
    END IF;
  ELSIF public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    NULL;
  ELSIF public.has_role(auth.uid(), 'agent'::public.app_role)
        AND assigned_agent = auth.uid() THEN
    NULL;
  ELSE
    RAISE EXCEPTION 'Not authorized to change this conversation' USING ERRCODE = '42501';
  END IF;

  UPDATE public.conversations
    SET mode = _mode,
        agent_id = CASE WHEN _mode = 'ai' THEN NULL ELSE agent_id END
    WHERE id = _conversation_id;
END;
$$;

DROP POLICY IF EXISTS "agent_requests_own" ON public.agent_requests;

CREATE POLICY "owners read own agent requests"
  ON public.agent_requests
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "pro owners create agent requests"
  ON public.agent_requests
  FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid() AND public.has_active_pro_subscription());

CREATE POLICY "owners update own agent requests"
  ON public.agent_requests
  FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "owners delete own agent requests"
  ON public.agent_requests
  FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());