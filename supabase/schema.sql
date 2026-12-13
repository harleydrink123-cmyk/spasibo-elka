-- ============================================================
-- «Ёлка тёплых слов»
-- Схема Supabase: таблицы, RLS, RPC-функции, Storage.
--
-- Как применять:
-- 1. Создайте бесплатный проект на supabase.com.
-- 2. Откройте SQL Editor и выполните этот файл целиком.
-- 3. Создайте администратора:
--    Authentication -> Users -> Add user (email + пароль).
--    Затем выполните:
--    insert into public.admins (email)
--    values ('ваш-email@example.com')
--    on conflict (email) do nothing;
-- 4. Настройте даты и лимиты в админке после первого входа.
-- ============================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------
-- Администраторы
-- ------------------------------------------------------------

create table if not exists public.admins (
  email text primary key,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.admins a
    where lower(a.email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

-- ------------------------------------------------------------
-- Настройки события
-- ------------------------------------------------------------

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  event_title text not null default 'Ёлка тёплых слов',
  event_tagline text not null default 'Скажи спасибо — зажги огонёк',
  event_start timestamptz not null default (now() - interval '1 day'),
  event_end timestamptz not null default (now() + interval '14 days'),
  finale_at timestamptz not null default (now() + interval '10 days'),
  goal int not null default 100 check (goal > 0),
  max_thanks_per_user int not null default 10 check (max_thanks_per_user > 0),
  max_thanks_per_recipient int not null default 2 check (max_thanks_per_recipient > 0),
  allow_anonymous boolean not null default true,
  finale_mode boolean not null default false,
  reveal_anonymous boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

insert into public.settings (id)
values (1)
on conflict (id) do nothing;

alter table public.settings enable row level security;

-- ------------------------------------------------------------
-- Сотрудники
-- ------------------------------------------------------------

create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (char_length(trim(full_name)) between 2 and 120),
  position text not null default '',
  about text not null default '',
  photo_url text,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create unique index if not exists employees_full_name_lower_idx
  on public.employees (lower(trim(full_name)));

create index if not exists employees_sort_idx
  on public.employees (sort_order, full_name);

alter table public.employees enable row level security;

-- ------------------------------------------------------------
-- Благодарности
-- ------------------------------------------------------------

create table if not exists public.thanks (
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.employees (id) on delete cascade,
  to_id uuid not null references public.employees (id) on delete cascade,
  message text not null check (char_length(trim(message)) between 3 and 1000),
  category text not null default 'help'
    check (category in ('help', 'support', 'idea', 'mentorship', 'mood', 'other')),
  is_anonymous boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now(),
  constraint thanks_no_self check (from_id <> to_id)
);

create index if not exists thanks_to_idx
  on public.thanks (to_id, created_at desc);

create index if not exists thanks_from_idx
  on public.thanks (from_id);

create index if not exists thanks_created_idx
  on public.thanks (created_at desc);

alter table public.thanks enable row level security;

-- ------------------------------------------------------------
-- RLS для администратора
-- ------------------------------------------------------------

drop policy if exists "Admins manage employees" on public.employees;
create policy "Admins manage employees"
  on public.employees
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage thanks" on public.thanks;
create policy "Admins manage thanks"
  on public.thanks
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins manage settings" on public.settings;
create policy "Admins manage settings"
  on public.settings
  for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- Прямой доступ к таблицам — только у администратора.
-- Публичные RPC работают через security definer и не требуют прав на таблицы.
grant usage on schema public to anon, authenticated;
revoke all on public.admins from anon, authenticated;
revoke all on public.employees, public.thanks, public.settings from anon;
grant select, insert, update, delete
  on public.employees, public.thanks, public.settings
  to authenticated;

-- ------------------------------------------------------------
-- Представления для публичных RPC
-- ------------------------------------------------------------

create or replace view public.employee_ratings as
select
  e.id,
  e.full_name,
  e.position,
  e.photo_url,
  e.about,
  e.sort_order,
  count(t.id) filter (where not t.is_hidden)::int as received_count,
  count(distinct t.from_id) filter (where not t.is_hidden)::int as unique_senders,
  (
    rank() over (
      order by count(t.id) filter (where not t.is_hidden) desc
    )
  )::int as rating_rank
from public.employees e
left join public.thanks t on t.to_id = e.id
where e.is_active
group by
  e.id,
  e.full_name,
  e.position,
  e.photo_url,
  e.about,
  e.sort_order;

create or replace view public.thanks_feed as
select
  t.id,
  t.from_id,
  f.full_name as from_name,
  t.to_id,
  r.full_name as to_name,
  t.message,
  t.category,
  t.is_anonymous,
  t.is_hidden,
  t.created_at
from public.thanks t
join public.employees f on f.id = t.from_id
join public.employees r on r.id = t.to_id;

revoke all on public.employee_ratings from anon, authenticated;
revoke all on public.thanks_feed from anon, authenticated;

-- ------------------------------------------------------------
-- Публичный bootstrap для экрана входа
-- ------------------------------------------------------------

create or replace function public.get_public_bootstrap()
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_phase text;
  v_employees jsonb;
  v_total int;
begin
  select * into v_settings from public.settings where id = 1;
  if not found then
    raise exception 'Настройки не найдены. Выполните schema.sql.';
  end if;

  v_phase := case
    when v_settings.finale_mode then 'finale'
    when now() < v_settings.event_start then 'upcoming'
    when now() > v_settings.event_end then 'finished'
    else 'active'
  end;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'fullName', e.full_name,
        'position', e.position,
        'photoUrl', e.photo_url,
        'about', e.about
      )
      order by e.sort_order, e.full_name
    ),
    '[]'::jsonb
  )
  into v_employees
  from public.employees e
  where e.is_active;

  select count(*)::int into v_total
  from public.thanks
  where not is_hidden;

  return jsonb_build_object(
    'settings', jsonb_build_object(
      'eventTitle', v_settings.event_title,
      'eventTagline', v_settings.event_tagline,
      'eventStart', v_settings.event_start,
      'eventEnd', v_settings.event_end,
      'finaleAt', v_settings.finale_at,
      'goal', v_settings.goal,
      'maxThanksPerUser', v_settings.max_thanks_per_user,
      'maxThanksPerRecipient', v_settings.max_thanks_per_recipient,
      'allowAnonymous', v_settings.allow_anonymous,
      'finaleMode', v_settings.finale_mode,
      'revealAnonymous', v_settings.reveal_anonymous
    ),
    'employees', v_employees,
    'totalThanks', v_total,
    'totalEmployees', jsonb_array_length(v_employees),
    'phase', v_phase,
    'serverNow', now()
  );
end;
$$;

-- ------------------------------------------------------------
-- Основное состояние игры
-- ------------------------------------------------------------

create or replace function public.get_app_state(p_employee_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_me public.employees;
  v_settings public.settings;
  v_phase text;
  v_reveal boolean;
  v_total int;
  v_total_employees int;
  v_active_employees int;
  v_employees jsonb;
  v_recent jsonb;
  v_tree jsonb;
  v_my_stats jsonb;
  v_top jsonb;
  v_rating jsonb;
  v_categories jsonb;
begin
  select * into v_me
  from public.employees
  where id = p_employee_id and is_active;

  if not found then
    raise exception 'Сотрудник не найден. Выберите себя заново.';
  end if;

  select * into v_settings from public.settings where id = 1;
  if not found then
    raise exception 'Настройки не найдены. Выполните schema.sql.';
  end if;

  v_phase := case
    when v_settings.finale_mode then 'finale'
    when now() < v_settings.event_start then 'upcoming'
    when now() > v_settings.event_end then 'finished'
    else 'active'
  end;

  v_reveal := v_settings.finale_mode and v_settings.reveal_anonymous;

  select count(*)::int into v_total
  from public.thanks
  where not is_hidden;

  select count(*)::int into v_total_employees
  from public.employees
  where is_active;

  select count(distinct from_id)::int into v_active_employees
  from public.thanks
  where not is_hidden;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', r.id,
        'fullName', r.full_name,
        'position', r.position,
        'photoUrl', r.photo_url,
        'about', r.about,
        'isActive', true,
        'sortOrder', r.sort_order,
        'receivedCount', case when v_settings.finale_mode then r.received_count else null end
      )
      order by r.sort_order, r.full_name
    ),
    '[]'::jsonb
  )
  into v_employees
  from public.employee_ratings r;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'fromId', case when s.is_anonymous and not v_reveal then null else s.from_id end,
        'fromName', case when s.is_anonymous and not v_reveal then null else s.from_name end,
        'toId', s.to_id,
        'toName', s.to_name,
        'message', s.message,
        'category', s.category,
        'isAnonymous', s.is_anonymous,
        'isRevealed', s.is_anonymous and v_reveal,
        'isHidden', false,
        'createdAt', s.created_at
      )
      order by s.created_at desc
    ),
    '[]'::jsonb
  )
  into v_recent
  from (
    select *
    from public.thanks_feed
    where not is_hidden
    order by created_at desc
    limit 12
  ) s;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'fromId', case when s.is_anonymous and not v_reveal then null else s.from_id end,
        'fromName', case when s.is_anonymous and not v_reveal then null else s.from_name end,
        'toId', s.to_id,
        'toName', s.to_name,
        'message', s.message,
        'category', s.category,
        'isAnonymous', s.is_anonymous,
        'isRevealed', s.is_anonymous and v_reveal,
        'isHidden', false,
        'createdAt', s.created_at
      )
      order by s.created_at desc
    ),
    '[]'::jsonb
  )
  into v_tree
  from (
    select *
    from public.thanks_feed
    where not is_hidden
    order by created_at desc
    limit 60
  ) s;

  select jsonb_build_object(
    'receivedCount', (
      select count(*)::int
      from public.thanks
      where to_id = p_employee_id and not is_hidden
    ),
    'givenCount', (
      select count(*)::int
      from public.thanks
      where from_id = p_employee_id
    ),
    'remaining', greatest(
      v_settings.max_thanks_per_user - (
        select count(*)::int
        from public.thanks
        where from_id = p_employee_id
      ),
      0
    ),
    'rank', case
      when v_settings.finale_mode then (
        select r.rating_rank
        from public.employee_ratings r
        where r.id = p_employee_id
      )
      else null
    end,
    'uniqueSenders', (
      select count(distinct from_id)::int
      from public.thanks
      where to_id = p_employee_id and not is_hidden
    ),
    'givenTo', coalesce(
      (
        select jsonb_object_agg(x.to_id, x.cnt)
        from (
          select to_id, count(*)::int as cnt
          from public.thanks
          where from_id = p_employee_id
          group by to_id
        ) x
      ),
      '{}'::jsonb
    )
  )
  into v_my_stats;

  if v_settings.finale_mode then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'fullName', r.full_name,
          'position', r.position,
          'photoUrl', r.photo_url,
          'receivedCount', r.received_count,
          'rank', r.rating_rank
        )
        order by r.rating_rank, r.received_count desc, r.full_name
      ),
      '[]'::jsonb
    )
    into v_top
    from public.employee_ratings r
    where r.rating_rank <= 3 and r.received_count > 0;

    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', r.id,
          'fullName', r.full_name,
          'position', r.position,
          'photoUrl', r.photo_url,
          'receivedCount', r.received_count,
          'uniqueSenders', r.unique_senders,
          'rank', r.rating_rank
        )
        order by r.rating_rank, r.received_count desc, r.full_name
      ),
      '[]'::jsonb
    )
    into v_rating
    from public.employee_ratings r;
  else
    v_top := null;
    v_rating := null;
  end if;

  select coalesce(
    jsonb_object_agg(category, cnt),
    '{}'::jsonb
  )
  into v_categories
  from (
    select category, count(*)::int as cnt
    from public.thanks
    where not is_hidden
    group by category
  ) s;

  return jsonb_build_object(
    'me', jsonb_build_object(
      'id', v_me.id,
      'fullName', v_me.full_name,
      'position', v_me.position,
      'photoUrl', v_me.photo_url,
      'about', v_me.about
    ),
    'employees', v_employees,
    'recentThanks', v_recent,
    'treeThanks', v_tree,
    'totalThanks', v_total,
    'totalEmployees', v_total_employees,
    'activeEmployees', v_active_employees,
    'goal', v_settings.goal,
    'settings', jsonb_build_object(
      'eventTitle', v_settings.event_title,
      'eventTagline', v_settings.event_tagline,
      'eventStart', v_settings.event_start,
      'eventEnd', v_settings.event_end,
      'finaleAt', v_settings.finale_at,
      'goal', v_settings.goal,
      'maxThanksPerUser', v_settings.max_thanks_per_user,
      'maxThanksPerRecipient', v_settings.max_thanks_per_recipient,
      'allowAnonymous', v_settings.allow_anonymous,
      'finaleMode', v_settings.finale_mode,
      'revealAnonymous', v_settings.reveal_anonymous
    ),
    'myStats', v_my_stats,
    'top', v_top,
    'rating', v_rating,
    'categories', v_categories,
    'phase', v_phase,
    'serverNow', now()
  );
end;
$$;

-- ------------------------------------------------------------
-- Стена благодарностей
-- ------------------------------------------------------------

create or replace function public.get_wall(
  p_employee_id uuid,
  p_limit int default 20,
  p_offset int default 0,
  p_category text default null,
  p_search text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_settings public.settings;
  v_reveal boolean;
  v_limit int;
  v_offset int;
  v_search text;
  v_total int;
  v_items jsonb;
  v_has_more boolean;
begin
  perform 1
  from public.employees
  where id = p_employee_id and is_active;

  if not found then
    raise exception 'Сотрудник не найден. Выберите себя заново.';
  end if;

  if p_category is not null
     and p_category not in ('help', 'support', 'idea', 'mentorship', 'mood', 'other') then
    raise exception 'Неизвестная категория.';
  end if;

  select * into v_settings from public.settings where id = 1;
  v_reveal := v_settings.finale_mode and v_settings.reveal_anonymous;
  v_limit := least(greatest(coalesce(p_limit, 20), 1), 50);
  v_offset := greatest(coalesce(p_offset, 0), 0);
  v_search := nullif(trim(coalesce(p_search, '')), '');

  select count(*)::int
  into v_total
  from public.thanks_feed s
  where not s.is_hidden
    and (p_category is null or s.category = p_category)
    and (
      v_search is null
      or s.message ilike '%' || v_search || '%'
      or s.to_name ilike '%' || v_search || '%'
      or (not s.is_anonymous and s.from_name ilike '%' || v_search || '%')
    );

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'fromId', case when s.is_anonymous and not v_reveal then null else s.from_id end,
        'fromName', case when s.is_anonymous and not v_reveal then null else s.from_name end,
        'toId', s.to_id,
        'toName', s.to_name,
        'message', s.message,
        'category', s.category,
        'isAnonymous', s.is_anonymous,
        'isRevealed', s.is_anonymous and v_reveal,
        'isHidden', false,
        'createdAt', s.created_at
      )
      order by s.created_at desc
    ),
    '[]'::jsonb
  )
  into v_items
  from (
    select *
    from public.thanks_feed s
    where not s.is_hidden
      and (p_category is null or s.category = p_category)
      and (
        v_search is null
        or s.message ilike '%' || v_search || '%'
        or s.to_name ilike '%' || v_search || '%'
        or (not s.is_anonymous and s.from_name ilike '%' || v_search || '%')
      )
    order by s.created_at desc
    limit v_limit
    offset v_offset
  ) s;

  v_has_more := (v_offset + jsonb_array_length(v_items)) < v_total;

  return jsonb_build_object(
    'items', v_items,
    'total', v_total,
    'hasMore', v_has_more
  );
end;
$$;

-- ------------------------------------------------------------
-- Профиль
-- ------------------------------------------------------------

create or replace function public.get_profile(
  p_employee_id uuid,
  p_viewer_id uuid
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
declare
  v_viewer public.employees;
  v_employee public.employees;
  v_settings public.settings;
  v_phase text;
  v_reveal boolean;
  v_is_self boolean;
  v_show_counts boolean;
  v_rank int;
  v_received_count int;
  v_unique_senders int;
  v_received jsonb;
  v_given jsonb;
  v_remaining int;
  v_categories jsonb;
begin
  select * into v_viewer
  from public.employees
  where id = p_viewer_id and is_active;

  if not found then
    raise exception 'Сотрудник не найден. Выберите себя заново.';
  end if;

  select * into v_employee
  from public.employees
  where id = p_employee_id;

  if not found then
    raise exception 'Профиль не найден.';
  end if;

  select * into v_settings from public.settings where id = 1;
  v_phase := case
    when v_settings.finale_mode then 'finale'
    when now() < v_settings.event_start then 'upcoming'
    when now() > v_settings.event_end then 'finished'
    else 'active'
  end;
  v_reveal := v_settings.finale_mode and v_settings.reveal_anonymous;
  v_is_self := p_employee_id = p_viewer_id;
  v_show_counts := v_is_self or v_settings.finale_mode;

  select count(*)::int
  into v_received_count
  from public.thanks
  where to_id = p_employee_id and not is_hidden;

  select count(distinct from_id)::int
  into v_unique_senders
  from public.thanks
  where to_id = p_employee_id and not is_hidden;

  select r.rating_rank
  into v_rank
  from public.employee_ratings r
  where r.id = p_employee_id;

  if not v_settings.finale_mode then
    v_rank := null;
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', s.id,
        'fromId', case when s.is_anonymous and not v_reveal then null else s.from_id end,
        'fromName', case when s.is_anonymous and not v_reveal then null else s.from_name end,
        'toId', s.to_id,
        'toName', s.to_name,
        'message', s.message,
        'category', s.category,
        'isAnonymous', s.is_anonymous,
        'isRevealed', s.is_anonymous and v_reveal,
        'isHidden', false,
        'createdAt', s.created_at
      )
      order by s.created_at desc
    ),
    '[]'::jsonb
  )
  into v_received
  from (
    select *
    from public.thanks_feed
    where to_id = p_employee_id and not is_hidden
    order by created_at desc
    limit 100
  ) s;

  if v_is_self then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', s.id,
          'fromId', s.from_id,
          'fromName', s.from_name,
          'toId', s.to_id,
          'toName', s.to_name,
          'message', s.message,
          'category', s.category,
          'isAnonymous', s.is_anonymous,
          'isRevealed', false,
          'isHidden', s.is_hidden,
          'createdAt', s.created_at
        )
        order by s.created_at desc
      ),
      '[]'::jsonb
    )
    into v_given
    from public.thanks_feed s
    where s.from_id = p_employee_id;

    select greatest(
      v_settings.max_thanks_per_user - count(*)::int,
      0
    )
    into v_remaining
    from public.thanks
    where from_id = p_employee_id;
  else
    v_given := '[]'::jsonb;
    v_remaining := null;
  end if;

  select coalesce(
    jsonb_object_agg(category, cnt),
    '{}'::jsonb
  )
  into v_categories
  from (
    select category, count(*)::int as cnt
    from public.thanks
    where to_id = p_employee_id and not is_hidden
    group by category
  ) s;

  return jsonb_build_object(
    'employee', jsonb_build_object(
      'id', v_employee.id,
      'fullName', v_employee.full_name,
      'position', v_employee.position,
      'photoUrl', v_employee.photo_url,
      'about', v_employee.about,
      'isActive', v_employee.is_active
    ),
    'receivedThanks', v_received,
    'givenThanks', v_given,
    'receivedCount', case when v_show_counts then v_received_count else null end,
    'uniqueSenders', case when v_show_counts then v_unique_senders else null end,
    'rank', v_rank,
    'categoryCounts', v_categories,
    'remaining', v_remaining,
    'isSelf', v_is_self
  );
end;
$$;

-- ------------------------------------------------------------
-- Отправить спасибо
-- ------------------------------------------------------------

create or replace function public.give_thanks(
  p_employee_id uuid,
  p_to_id uuid,
  p_message text,
  p_category text,
  p_is_anonymous boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_from public.employees;
  v_to public.employees;
  v_settings public.settings;
  v_given int;
  v_pair int;
  v_total int;
  v_id uuid;
  v_message text;
begin
  select * into v_from
  from public.employees
  where id = p_employee_id and is_active;

  if not found then
    raise exception 'Сотрудник не найден. Выберите себя заново.';
  end if;

  select * into v_to
  from public.employees
  where id = p_to_id and is_active;

  if not found then
    raise exception 'Коллега не найден.';
  end if;

  if p_employee_id = p_to_id then
    raise exception 'Себя благодарить нельзя 🙂';
  end if;

  select * into v_settings from public.settings where id = 1;

  if v_settings.finale_mode then
    raise exception 'Игра завершена: ёлка уже зажжена!';
  end if;
  if now() < v_settings.event_start then
    raise exception 'Игра ещё не началась.';
  end if;
  if now() > v_settings.event_end then
    raise exception 'Приём спасибо уже завершён.';
  end if;

  v_message := trim(coalesce(p_message, ''));
  if char_length(v_message) < 3 then
    raise exception 'Напишите, за что вы благодарите.';
  end if;
  if char_length(v_message) > 1000 then
    raise exception 'Текст слишком длинный (максимум 1000 символов).';
  end if;
  if p_category is null
     or p_category not in ('help', 'support', 'idea', 'mentorship', 'mood', 'other') then
    raise exception 'Неизвестная категория.';
  end if;
  if coalesce(p_is_anonymous, false) and not v_settings.allow_anonymous then
    raise exception 'Анонимные спасибо сейчас отключены.';
  end if;

  perform pg_advisory_xact_lock(
    hashtext('thanks'),
    hashtext(p_employee_id::text)
  );

  select count(*)::int into v_given
  from public.thanks
  where from_id = p_employee_id;

  if v_given >= v_settings.max_thanks_per_user then
    raise exception 'У вас закончились снежинки. В следующий раз!';
  end if;

  select count(*)::int into v_pair
  from public.thanks
  where from_id = p_employee_id and to_id = p_to_id;

  if v_pair >= v_settings.max_thanks_per_recipient then
    raise exception 'Этому коллеге вы уже сказали максимум спасибо (%).', 
      v_settings.max_thanks_per_recipient;
  end if;

  insert into public.thanks (from_id, to_id, message, category, is_anonymous)
  values (
    p_employee_id,
    p_to_id,
    v_message,
    p_category,
    coalesce(p_is_anonymous, false)
  )
  returning id into v_id;

  select count(*)::int into v_total
  from public.thanks
  where not is_hidden;

  return jsonb_build_object(
    'thanksId', v_id,
    'remaining', greatest(v_settings.max_thanks_per_user - v_given - 1, 0),
    'totalThanks', v_total,
    'recipientId', v_to.id,
    'recipientName', v_to.full_name
  );
end;
$$;

-- ------------------------------------------------------------
-- Редактирование своего профиля
-- ------------------------------------------------------------

create or replace function public.update_my_profile(
  p_employee_id uuid,
  p_position text,
  p_about text
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_employee public.employees;
begin
  select * into v_employee
  from public.employees
  where id = p_employee_id and is_active;

  if not found then
    raise exception 'Сотрудник не найден. Выберите себя заново.';
  end if;

  update public.employees
  set
    position = left(trim(coalesce(p_position, '')), 120),
    about = left(trim(coalesce(p_about, '')), 300)
  where id = p_employee_id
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

-- ------------------------------------------------------------
-- Самостоятельная регистрация сотрудника
-- ------------------------------------------------------------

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

-- ------------------------------------------------------------
-- Права на публичные RPC
-- ------------------------------------------------------------

revoke all on function public.get_public_bootstrap() from public;
revoke all on function public.get_app_state(uuid) from public;
revoke all on function public.get_wall(uuid, int, int, text, text) from public;
revoke all on function public.get_profile(uuid, uuid) from public;
revoke all on function public.give_thanks(uuid, uuid, text, text, boolean) from public;
revoke all on function public.update_my_profile(uuid, text, text) from public;
revoke all on function public.register_employee(text, text, text) from public;

grant execute on function public.get_public_bootstrap() to anon, authenticated;
grant execute on function public.get_app_state(uuid) to anon, authenticated;
grant execute on function public.get_wall(uuid, int, int, text, text) to anon, authenticated;
grant execute on function public.get_profile(uuid, uuid) to anon, authenticated;
grant execute on function public.give_thanks(uuid, uuid, text, text, boolean) to anon, authenticated;
grant execute on function public.update_my_profile(uuid, text, text) to anon, authenticated;
grant execute on function public.register_employee(text, text, text) to anon, authenticated;

-- ------------------------------------------------------------
-- Storage: фото сотрудников
-- ------------------------------------------------------------

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read avatars" on storage.objects;
create policy "Public read avatars"
  on storage.objects
  for select
  using (bucket_id = 'avatars');

drop policy if exists "Admins upload avatars" on storage.objects;
create policy "Admins upload avatars"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'avatars' and public.is_admin());

drop policy if exists "Admins update avatars" on storage.objects;
create policy "Admins update avatars"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'avatars' and public.is_admin())
  with check (bucket_id = 'avatars' and public.is_admin());

drop policy if exists "Admins delete avatars" on storage.objects;
create policy "Admins delete avatars"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'avatars' and public.is_admin());

-- Обновить кэш схемы PostgREST
notify pgrst, 'reload schema';
