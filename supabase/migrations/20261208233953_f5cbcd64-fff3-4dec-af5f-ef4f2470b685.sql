-- Run through the Supabase migration tool. The inner exception rolls back all test fixtures.
DO $$
DECLARE
  owner_a uuid := gen_random_uuid(); owner_b uuid := gen_random_uuid();
  session_a uuid := gen_random_uuid(); product_a uuid := gen_random_uuid();
  hidden_a uuid := gen_random_uuid(); inactive_a uuid := gen_random_uuid();
  product_b uuid := gen_random_uuid(); n integer;
  customer_a uuid := gen_random_uuid(); order_a uuid := gen_random_uuid(); item_a uuid := gen_random_uuid(); income_a uuid := gen_random_uuid();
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
    n := public.apply_workspace_changes(jsonb_build_object(
      'customers',jsonb_build_object('upsert',jsonb_build_array(jsonb_build_object('id',customer_a,'name','Test customer','phone',''))),
      'orders',jsonb_build_object('upsert',jsonb_build_array(jsonb_build_object('id',order_a,'order_number','#TEST','customer_id',customer_a,'customer_name','Test customer','total_value',190,'date','2026-12-08','delivery_date','2026-12-10','status','Pendente'))),
      'order_items',jsonb_build_object('upsert',jsonb_build_array(jsonb_build_object('id',item_a,'order_id',order_a,'product_id',product_a,'product_name','Visible test product','origin','catalog','quantity',2))),
      'incomes',jsonb_build_object('upsert',jsonb_build_array(jsonb_build_object('id',income_a,'description','Test payment','amount',190,'date','2026-12-08','is_paid',true,'paid_date','2026-12-08')))
    ),0);
    IF n<>1 THEN RAISE EXCEPTION 'Save did not advance revision'; END IF;
    SELECT count(*) INTO n FROM public.order_items WHERE order_id=order_a AND quantity=2;
    IF n<>1 THEN RAISE EXCEPTION 'Order item did not persist'; END IF;
    n := public.apply_workspace_changes(jsonb_build_object('incomes',jsonb_build_object('upsert',jsonb_build_array(jsonb_build_object('id',income_a,'description','Test payment','amount',190,'date','2026-12-08','is_paid',false,'paid_date',NULL)))),1);
    SELECT count(*) INTO n FROM public.incomes WHERE id=income_a AND NOT is_paid AND paid_date IS NULL;
    IF n<>1 THEN RAISE EXCEPTION 'Payment undo did not clear paid date'; END IF;
    BEGIN
      PERFORM public.apply_workspace_changes('{}',0);
      RAISE EXCEPTION 'Stale revision was accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM NOT LIKE 'CONFLICT:%' THEN RAISE; END IF;
    END;
    n := public.apply_workspace_changes(jsonb_build_object('orders',jsonb_build_object('delete',jsonb_build_array(order_a))),2);
    SELECT count(*) INTO n FROM public.order_items WHERE order_id=order_a;
    IF n<>0 THEN RAISE EXCEPTION 'Deleted order left child items'; END IF;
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
    RAISE NOTICE 'PASS: first stage denied, owner isolation, public filtering, production-cost denial, transactional persistence, payment undo, concurrency and cascade';
  END;
END $$;
