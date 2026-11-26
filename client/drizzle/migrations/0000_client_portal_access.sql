CREATE OR REPLACE FUNCTION public.link_client_portal(_client_id uuid, _email text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE _uid uuid;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Only Tekrem staff can grant portal access'; END IF;
  SELECT id INTO _uid FROM auth.users WHERE lower(email) = lower(trim(_email)) LIMIT 1;
  IF _uid IS NULL THEN
    UPDATE public.clients SET email = COALESCE(email, trim(_email)) WHERE id = _client_id;
    RAISE EXCEPTION 'No account uses % yet. Ask the client to sign up with that email — they will be linked automatically.', _email;
  END IF;
  IF public.is_staff(_uid) THEN RAISE EXCEPTION 'That email belongs to a staff account'; END IF;
  UPDATE public.clients SET portal_user_id = _uid WHERE id = _client_id;
  INSERT INTO public.user_roles (user_id, role) SELECT _uid, 'customer'
    WHERE NOT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _uid AND role = 'customer');
END; $$;

CREATE OR REPLACE FUNCTION public.unlink_client_portal(_client_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Only Tekrem staff can remove portal access'; END IF;
  UPDATE public.clients SET portal_user_id = NULL WHERE id = _client_id;
END; $$;

REVOKE EXECUTE ON FUNCTION public.link_client_portal(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.unlink_client_portal(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.link_client_portal(uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unlink_client_portal(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE user_count INT; linked INT;
BEGIN
  INSERT INTO public.profiles (id, full_name, avatar_url)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email,'@',1)),
          NEW.raw_user_meta_data->>'avatar_url');
  SELECT count(*) INTO user_count FROM auth.users;
  IF user_count = 1 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin');
  ELSIF NEW.email IS NOT NULL THEN
    UPDATE public.clients SET portal_user_id = NEW.id
      WHERE portal_user_id IS NULL AND lower(email) = lower(NEW.email);
    GET DIAGNOSTICS linked = ROW_COUNT;
    IF linked > 0 THEN
      INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'customer');
    END IF;
  END IF;
  RETURN NEW;
END; $$;
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;