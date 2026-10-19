CREATE POLICY "admins read conversations" ON public.conversations FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update conversations" ON public.conversations FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins read messages" ON public.chat_messages FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins write staff messages" ON public.chat_messages FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin') AND sender_id = auth.uid() AND sender IN ('agent', 'system'));
CREATE OR REPLACE FUNCTION public.admin_overview() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
 RETURN jsonb_build_object(
 'accounts', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'name', p.full_name, 'email', p.email, 'isAgent', EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='agent'), 'isAdmin', EXISTS(SELECT 1 FROM public.user_roles r WHERE r.user_id=p.id AND r.role='admin')) ORDER BY p.created_at), '[]'::jsonb) FROM public.profiles p),
 'conversations', (SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY c.last_message_at DESC), '[]'::jsonb) FROM public.conversations c),
 'requests', (SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC), '[]'::jsonb) FROM public.agent_requests a),
 'metrics', jsonb_build_object('businesses', (SELECT count(*) FROM public.businesses), 'audits', (SELECT count(*) FROM public.audits), 'averageAuditScore', (SELECT coalesce(round(avg(score),1),0) FROM public.audits), 'posts', (SELECT count(*) FROM public.posts), 'reach', (SELECT coalesce(sum(reach),0) FROM public.posts), 'engagementRate', (SELECT CASE WHEN coalesce(sum(reach),0)=0 THEN 0 ELSE round(100.0*sum(likes+comments+shares)/sum(reach),2) END FROM public.posts), 'contentItems', (SELECT count(*) FROM public.content_items), 'campaigns', (SELECT count(*) FROM public.ad_campaigns)));
END $$;
REVOKE ALL ON FUNCTION public.admin_overview() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_overview() TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_set_specialist(target_user uuid, enabled boolean) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.profiles WHERE id=target_user) THEN RAISE EXCEPTION 'Account not found'; END IF;
 IF public.has_role(target_user, 'admin') AND NOT enabled THEN RAISE EXCEPTION 'Administrator specialist access cannot be removed here'; END IF;
 IF enabled THEN
 INSERT INTO public.user_roles(user_id,role) VALUES(target_user,'agent') ON CONFLICT DO NOTHING;
 ELSE
 DELETE FROM public.user_roles WHERE user_id=target_user AND role='agent';
 UPDATE public.conversations SET agent_id=NULL WHERE agent_id=target_user;
 END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_set_specialist(uuid,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_specialist(uuid,boolean) TO authenticated;
CREATE OR REPLACE FUNCTION public.admin_assign_chat(chat_id uuid, specialist_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
 IF NOT public.has_role(auth.uid(), 'admin') THEN RAISE EXCEPTION 'Administrator access required'; END IF;
 IF specialist_id IS NOT NULL AND NOT public.has_role(specialist_id, 'agent') AND NOT public.has_role(specialist_id, 'admin') THEN RAISE EXCEPTION 'Choose an active specialist'; END IF;
 UPDATE public.conversations SET agent_id=specialist_id WHERE id=chat_id;
 IF NOT FOUND THEN RAISE EXCEPTION 'Chat not found'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.admin_assign_chat(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_assign_chat(uuid,uuid) TO authenticated;