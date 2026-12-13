-- ============================================================
-- «Ёлка тёплых слов»: самостоятельная регистрация сотрудников
--
-- Выполните этот файл один раз в SQL Editor уже существующего проекта.
-- Для нового проекта эта функция уже входит в schema.sql.
-- ============================================================

create or replace function public.register_employee(
  p_full_name text,
  p_position text,
  p_about text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_name text;
  v_employee public.employees;
begin
  select * into v_settings from public.settings where id = 1;
  if not found then
    raise exception 'Настройки не найдены. Выполните schema.sql.';
  end if;

  if v_settings.finale_mode then
    raise exception 'Игра завершена: новые профили больше не создаются.';
  end if;
  if now() > v_settings.event_end then
    raise exception 'Приём новых участников завершён.';
  end if;

  v_name := trim(coalesce(p_full_name, ''));
  if char_length(v_name) < 2 then
    raise exception 'Укажите имя и фамилию.';
  end if;
  if char_length(v_name) > 120 then
    raise exception 'Слишком длинное имя (максимум 120 символов).';
  end if;

  if exists (
    select 1
    from public.employees
    where lower(trim(full_name)) = lower(v_name)
  ) then
    raise exception 'Сотрудник с таким именем уже есть. Добавьте отчество или обратитесь к администратору.';
  end if;

  insert into public.employees (full_name, position, about, is_active, sort_order)
  values (
    v_name,
    left(trim(coalesce(p_position, '')), 120),
    left(trim(coalesce(p_about, '')), 300),
    true,
    coalesce((select max(sort_order) from public.employees), 0) + 1
  )
  returning * into v_employee;

  return jsonb_build_object(
    'id', v_employee.id,
    'fullName', v_employee.full_name,
    'position', v_employee.position,
    'photoUrl', v_employee.photo_url,
    'about', v_employee.about
  );
end;
$$;

revoke all on function public.register_employee(text, text, text) from public;
grant execute on function public.register_employee(text, text, text) to anon, authenticated;

notify pgrst, 'reload schema';
