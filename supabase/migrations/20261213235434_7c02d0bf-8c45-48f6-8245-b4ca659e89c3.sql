ALTER TABLE public.materials ADD COLUMN consumption_history jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE OR REPLACE FUNCTION public.validate_material_consumption() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE entry jsonb;
BEGIN
IF NEW.available_stock_grams < 0 THEN RAISE EXCEPTION 'Estoque não pode ser negativo'; END IF;
IF jsonb_typeof(NEW.consumption_history) <> 'array' THEN RAISE EXCEPTION 'Histórico de consumo inválido'; END IF;
FOR entry IN SELECT value FROM jsonb_array_elements(NEW.consumption_history) LOOP
IF jsonb_typeof(entry) IS DISTINCT FROM 'object' OR jsonb_typeof(entry->'grams') IS DISTINCT FROM 'number' OR (entry->>'grams')::numeric <= 0 OR coalesce(entry->>'id','') = '' OR coalesce(entry->>'date','') = '' OR jsonb_typeof(entry->'reason') IS DISTINCT FROM 'string' THEN RAISE EXCEPTION 'Débito de material inválido'; END IF;
END LOOP;
RETURN NEW;
END $$;
CREATE TRIGGER validate_material_consumption BEFORE INSERT OR UPDATE ON public.materials FOR EACH ROW EXECUTE FUNCTION public.validate_material_consumption();