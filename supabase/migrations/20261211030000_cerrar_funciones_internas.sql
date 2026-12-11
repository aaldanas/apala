-- Cierra funciones internas que la API dejaba llamar por /rest/v1/rpc
-- (avisos del asesor de seguridad de Supabase).

-- log_activity es la función de un trigger. Postgres no comprueba EXECUTE
-- cuando se dispara el trigger, así que nadie necesita poder llamarla.
revoke execute on function public.log_activity() from public, anon, authenticated;

-- is_member solo la usan las políticas de RLS, que son todas "to authenticated".
-- Sin sesión no hace falta.
revoke execute on function public.is_member() from public, anon;
grant execute on function public.is_member() to authenticated;

-- rls_auto_enable la crea Supabase al activar el RLS automático, así que no está
-- en estas migraciones. Es un event trigger y tampoco necesita EXECUTE.
do $$
begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
  end if;
end;
$$;
