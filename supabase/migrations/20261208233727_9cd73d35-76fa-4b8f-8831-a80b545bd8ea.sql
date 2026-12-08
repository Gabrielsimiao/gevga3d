-- Run through the Supabase migration tool. The inner exception rolls back all test fixtures.
DO $$
DECLARE
  owner_a uuid := gen_random_uuid(); owner_b uuid := gen_random_uuid();
  session_a uuid := gen_random_uuid(); product_a uuid := gen_random_uuid();
  hidden_a uuid := gen_random_uuid(); inactive_a uuid := gen_random_uuid();
  product_b uuid := gen_random_uuid(); n integer;
BEGIN
  BEGIN
    INSERT INTO public.panel_sessions(session_id,user_id,expires_at) VALUES(session_a,owner_a,now()+interval '1 hour');
    INSERT INTO public.business_settings(user_id) VALUES(owner_a);
    INSERT INTO public.products(id,user_id,name,production_cost,sale_price,status,visible_in_storefront) VALUES
      (product_a,owner_a,'Visible test product',42,95,'Ativo',true),
      (hidden_a,owner_a,'Hidden test product',42,95,'Ativo',false),
      (inactive_a,owner_a,'Inactive test product',42,95,'Inativo',true),
      (product_b,owner_b,'Other owner product',42,95,'Ativo',true);
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'role','authenticated','session_id',gen_random_uuid())::text,true);
    PERFORM set_config('role','authenticated',true);
    SELECT count(*) INTO n FROM public.products WHERE user_id=owner_a;
    IF n<>0 THEN RAISE EXCEPTION 'First password alone exposed private products'; END IF;
    PERFORM set_config('request.jwt.claims',jsonb_build_object('sub',owner_a,'role','authenticated','session_id',session_a)::text,true);
    SELECT count(*) INTO n FROM public.products WHERE user_id=owner_a;
    IF n<>3 THEN RAISE EXCEPTION 'Verified owner cannot see all three own products'; END IF;
    SELECT count(*) INTO n FROM public.products WHERE user_id=owner_b;
    IF n<>0 THEN RAISE EXCEPTION 'Owner can read another owner products'; END IF;
    BEGIN
      INSERT INTO public.incomes(user_id,description,amount) VALUES(owner_b,'Forbidden',1);
      RAISE EXCEPTION 'Cross-owner insertion succeeded';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    PERFORM set_config('role','anon',true);
    BEGIN
      PERFORM production_cost FROM public.products LIMIT 1;
      RAISE EXCEPTION 'Anon can read production cost';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
    SELECT count(*) INTO n FROM public.storefront_products WHERE id IN (hidden_a,inactive_a);
    IF n<>0 THEN RAISE EXCEPTION 'Hidden or inactive product published'; END IF;
    PERFORM set_config('role','none',true);
    RAISE EXCEPTION USING ERRCODE='Z0001',MESSAGE='rollback successful test fixtures';
  EXCEPTION WHEN SQLSTATE 'Z0001' THEN
    RAISE NOTICE 'PASS: first stage denied, owner isolation, public filtering, production-cost denial';
  END;
END $$;
