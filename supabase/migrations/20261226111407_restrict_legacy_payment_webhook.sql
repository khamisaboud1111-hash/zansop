-- Retire the publicly callable legacy payment confirmation path.
-- The hosted-payment workflow and legacy recovery operations must be service-only.
revoke execute on function public.process_payment_webhook(text,text,text,text,integer,text,jsonb) from public, anon, authenticated;
grant execute on function public.process_payment_webhook(text,text,text,text,integer,text,jsonb) to service_role;
notify pgrst, 'reload schema';
