ALTER TABLE public.incomes ADD COLUMN customer_id uuid, ADD COLUMN customer_name text;
CREATE UNIQUE INDEX customers_owner_id_unique ON public.customers(user_id,id);
ALTER TABLE public.incomes ADD CONSTRAINT incomes_customer_owner_fk FOREIGN KEY (user_id,customer_id) REFERENCES public.customers(user_id,id);
CREATE INDEX incomes_customer_id_idx ON public.incomes(customer_id);
CREATE INDEX incomes_owner_customer_idx ON public.incomes(user_id,customer_id);