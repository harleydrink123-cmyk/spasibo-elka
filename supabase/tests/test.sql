\set ON_ERROR_STOP on

create or replace function public.test_assert(condition boolean, message text)
returns void
language plpgsql
as $$
begin
  if condition is not true then
    raise exception 'FAIL: %', message;
  end if;
end;
$$;

-- ------------------------------------------------------------
-- Тестовые данные
-- ------------------------------------------------------------

insert into public.employees (id, full_name, position, about, sort_order) values
  ('00000000-0000-0000-0000-000000000001', 'Анна Морозова', 'HR-директор', '', 0),
  ('00000000-0000-0000-0000-000000000002', 'Дмитрий Соколов', 'Ведущий разработчик', '', 1),
  ('00000000-0000-0000-0000-000000000003', 'Марина Лебедева', 'Продуктовый дизайнер', '', 2),
  ('00000000-0000-0000-0000-000000000004', 'Илья Волков', 'Аккаунт-менеджер', '', 3);

insert into public.thanks
  (from_id, to_id, message, category, is_anonymous, is_hidden, created_at)
values
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Спасибо за помощь с отчётом', 'help', false, false, now() - interval '6 days'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Спасибо за поддержку', 'support', false, false, now() - interval '5 days'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Спасибо за идею', 'idea', false, false, now() - interval '4 days'),
  ('00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001', 'Тайное спасибо за настроение', 'mood', true, false, now() - interval '3 days'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000002', 'Спасибо за код', 'help', false, false, now() - interval '2 days'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000002', 'Спасибо за наставничество', 'mentorship', false, false, now() - interval '2 days'),
  ('00000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000003', 'Спасибо за дизайн', 'idea', false, false, now() - interval '1 day'),
  ('00000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000004', 'Спасибо за клиента', 'other', false, false, now() - interval '1 day'),
  ('00000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Скрытое спасибо', 'other', false, true, now() - interval '1 day');

-- ------------------------------------------------------------
-- Bootstrap и состояние
-- ------------------------------------------------------------

\echo 'Проверяем bootstrap и состояние'

select public.test_assert(
  (public.get_public_bootstrap() -> 'totalThanks')::int = 8,
  'bootstrap totalThanks = 8'
);
select public.test_assert(
  (public.get_public_bootstrap() -> 'totalEmployees')::int = 4,
  'bootstrap totalEmployees = 4'
);
select public.test_assert(
  public.get_public_bootstrap() ->> 'phase' = 'active',
  'bootstrap phase active'
);
select public.test_assert(
  (public.get_public_bootstrap() -> 'settings' ->> 'finaleMode')::boolean = false,
  'finale mode false'
);

select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') ->> 'me' is not null,
  'app state me exists'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'totalThanks')::int = 8,
  'app state totalThanks = 8'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'totalEmployees')::int = 4,
  'app state totalEmployees = 4'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'activeEmployees')::int = 4,
  'app state activeEmployees = 4'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' ->> 'receivedCount')::int = 4,
  'anna received = 4'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' ->> 'givenCount')::int = 2,
  'anna given = 2'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' ->> 'remaining')::int = 8,
  'anna remaining = 8'
);
select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'top' = 'null'::jsonb,
  'top is hidden before finale'
);
select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'rating' = 'null'::jsonb,
  'rating is hidden before finale'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' -> 'givenTo' ->> '00000000-0000-0000-0000-000000000002')::int = 1,
  'givenTo dmitry = 1'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' -> 'givenTo' ->> '00000000-0000-0000-0000-000000000003')::int = 1,
  'givenTo marina = 1'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'categories' ->> 'help')::int = 2,
  'categories help = 2'
);

-- ------------------------------------------------------------
-- Стена
-- ------------------------------------------------------------

\echo 'Проверяем стену'

select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001') -> 'total')::int = 8,
  'wall total = 8'
);
select public.test_assert(
  jsonb_array_length(public.get_wall('00000000-0000-0000-0000-000000000001') -> 'items') = 8,
  'wall items = 8'
);
select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001', 20, 0, 'support', null) -> 'total')::int = 1,
  'wall support = 1'
);
select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001', 20, 0, 'help', null) -> 'total')::int = 2,
  'wall help = 2'
);
select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001', 3, 0, null, null) -> 'total')::int = 8,
  'wall pagination total = 8'
);
select public.test_assert(
  jsonb_array_length(public.get_wall('00000000-0000-0000-0000-000000000001', 3, 0, null, null) -> 'items') = 3,
  'wall pagination first page = 3'
);
select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001', 3, 6, null, null) -> 'hasMore')::boolean = false,
  'wall last page hasMore = false'
);
select public.test_assert(
  exists (
    select 1
    from jsonb_array_elements(public.get_wall('00000000-0000-0000-0000-000000000001') -> 'items') e
    where (e ->> 'isAnonymous')::boolean
      and e -> 'fromId' = 'null'::jsonb
      and e -> 'fromName' = 'null'::jsonb
  ),
  'anonymous sender is hidden'
);
select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001', 20, 0, null, 'поддержку') -> 'total')::int = 1,
  'wall search = 1'
);

-- ------------------------------------------------------------
-- Профили
-- ------------------------------------------------------------

\echo 'Проверяем профили'

select public.test_assert(
  (public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001'
  ) -> 'receivedCount')::int = 4,
  'self profile received = 4'
);
select public.test_assert(
  (public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001'
  ) -> 'uniqueSenders')::int = 3,
  'self profile unique = 3'
);
select public.test_assert(
  (public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001'
  ) -> 'remaining')::int = 8,
  'self profile remaining = 8'
);
select public.test_assert(
  jsonb_array_length(public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001'
  ) -> 'givenThanks') = 2,
  'self profile given = 2'
);
select public.test_assert(
  public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002'
  ) -> 'receivedCount' = 'null'::jsonb,
  'other profile hides count before finale'
);
select public.test_assert(
  (public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002'
  ) -> 'isSelf')::boolean = false,
  'other profile isSelf = false'
);

-- ------------------------------------------------------------
-- Отправка спасибо
-- ------------------------------------------------------------

\echo 'Проверяем отправку спасибо'

select public.test_assert(
  (public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000004',
    'Спасибо за помощь в новом проекте',
    'help',
    false
  ) -> 'remaining')::int = 7,
  'give thanks remaining = 7'
);
select public.test_assert(
  (public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000004',
    'И ещё раз спасибо',
    'other',
    false
  ) -> 'remaining')::int = 6,
  'second give to same person remaining = 6'
);

do $$
begin
  perform public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000004',
    'Третье спасибо',
    'other',
    false
  );
  raise exception 'FAIL: pair limit did not fire';
exception when others then
  if sqlerrm not like '%максимум спасибо%' then
    raise;
  end if;
end;
$$;

do $$
begin
  perform public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000001',
    'Себе',
    'help',
    false
  );
  raise exception 'FAIL: self thanks did not fire';
exception when others then
  if sqlerrm not like '%Себя%' then
    raise;
  end if;
end;
$$;

update public.settings set allow_anonymous = false;

do $$
begin
  perform public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000003',
    'Тайное спасибо',
    'support',
    true
  );
  raise exception 'FAIL: anonymous disabled did not fire';
exception when others then
  if sqlerrm not like '%Анонимные%' then
    raise;
  end if;
end;
$$;

update public.settings set allow_anonymous = true;

update public.settings set max_thanks_per_user = 5;

select public.test_assert(
  (public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000003',
    'Последняя снежинка',
    'support',
    false
  ) -> 'remaining')::int = 0,
  'fifth thanks remaining = 0'
);

do $$
begin
  perform public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    'Ещё спасибо',
    'help',
    false
  );
  raise exception 'FAIL: total limit did not fire';
exception when others then
  if sqlerrm not like '%закончились снежинки%' then
    raise;
  end if;
end;
$$;

update public.settings set max_thanks_per_user = 10;
update public.settings set event_end = now() - interval '1 hour';

do $$
begin
  perform public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    'После окончания',
    'help',
    false
  );
  raise exception 'FAIL: event end did not fire';
exception when others then
  if sqlerrm not like '%Приём спасибо уже завершён%' then
    raise;
  end if;
end;
$$;

update public.settings set event_end = now() + interval '10 days';

-- ------------------------------------------------------------
-- Финал
-- ------------------------------------------------------------

\echo 'Проверяем финальный режим'

update public.settings
set finale_mode = true, reveal_anonymous = true;

select public.test_assert(
  public.get_public_bootstrap() ->> 'phase' = 'finale',
  'phase = finale'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'myStats' ->> 'rank')::int = 1,
  'anna rank = 1'
);
select public.test_assert(
  jsonb_array_length(public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'top') = 4,
  'top includes tie at 3rd place (4 people)'
);
select public.test_assert(
  jsonb_array_length(public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'rating') = 4,
  'rating has all 4 employees'
);
select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'rating' -> 0 ->> 'fullName' = 'Анна Морозова',
  'rating first is Anna'
);
select public.test_assert(
  (public.get_app_state('00000000-0000-0000-0000-000000000001') -> 'employees' -> 0 ->> 'receivedCount')::int = 4,
  'employees receivedCount visible at finale'
);
select public.test_assert(
  (public.get_profile(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002'
  ) -> 'receivedCount')::int = 4,
  'other profile shows count at finale'
);
select public.test_assert(
  exists (
    select 1
    from jsonb_array_elements(public.get_profile(
      '00000000-0000-0000-0000-000000000001',
      '00000000-0000-0000-0000-000000000002'
    ) -> 'receivedThanks') e
    where (e ->> 'isAnonymous')::boolean
      and (e ->> 'isRevealed')::boolean
      and e ->> 'fromName' = 'Илья Волков'
  ),
  'anonymous sender revealed at finale'
);
select public.test_assert(
  exists (
    select 1
    from jsonb_array_elements(public.get_wall('00000000-0000-0000-0000-000000000001') -> 'items') e
    where (e ->> 'isAnonymous')::boolean
      and (e ->> 'isRevealed')::boolean
      and e ->> 'fromName' = 'Илья Волков'
  ),
  'anonymous sender revealed on wall'
);

do $$
begin
  perform public.give_thanks(
    '00000000-0000-0000-0000-000000000001',
    '00000000-0000-0000-0000-000000000002',
    'После финала',
    'help',
    false
  );
  raise exception 'FAIL: finale mode did not stop giving';
exception when others then
  if sqlerrm not like '%Игра завершена%' then
    raise;
  end if;
end;
$$;

-- ------------------------------------------------------------
-- Редактирование профиля
-- ------------------------------------------------------------

\echo 'Проверяем редактирование профиля'

select public.test_assert(
  (public.update_my_profile(
    '00000000-0000-0000-0000-000000000001',
    'HR-директор',
    'Люблю людей и тёплые слова'
  ) ->> 'position') = 'HR-директор',
  'update profile position'
);

-- ------------------------------------------------------------
-- Админ и RLS
-- ------------------------------------------------------------

\echo 'Проверяем админа и RLS'

insert into public.admins (email) values ('admin@example.com');

select set_config('request.jwt.claim.email', 'admin@example.com', false);
select public.test_assert(public.is_admin() = true, 'is_admin true for admin');

set role authenticated;
select public.test_assert(
  (select count(*) from public.employees) = 4,
  'admin sees 4 employees through RLS'
);
select public.test_assert(
  (select count(*) from public.thanks) = 12,
  'admin sees 12 thanks through RLS'
);
select public.test_assert(
  (select count(*) from public.settings) = 1,
  'admin sees settings through RLS'
);
reset role;

select set_config('request.jwt.claim.email', 'nobody@example.com', false);

set role authenticated;
select public.test_assert(
  (select count(*) from public.employees) = 0,
  'non-admin sees no employees'
);
select public.test_assert(
  (select count(*) from public.thanks) = 0,
  'non-admin sees no thanks'
);
reset role;

set role anon;
select public.test_assert(
  (public.get_public_bootstrap() -> 'totalThanks')::int = 11,
  'anon can call bootstrap after test thanks'
);
select public.test_assert(
  public.get_app_state('00000000-0000-0000-0000-000000000001') ? 'me',
  'anon can call app state'
);
select public.test_assert(
  (public.get_wall('00000000-0000-0000-0000-000000000001') -> 'total')::int = 11,
  'anon can call wall'
);
reset role;

select public.test_assert(
  exists (select 1 from storage.buckets where id = 'avatars' and public = true),
  'avatars bucket is public'
);

-- ------------------------------------------------------------
-- Самостоятельная регистрация
-- ------------------------------------------------------------

update public.settings set finale_mode = false;

set role anon;
select public.test_assert(
  (public.register_employee(
    'Новый Коллега',
    'Стажёр',
    'Пришёл на ёлку'
  ) ->> 'fullName') = 'Новый Коллега',
  'anon can self-register'
);
reset role;

select public.test_assert(
  (public.get_public_bootstrap() ->> 'totalEmployees')::int = 5,
  'registered employee appears in public bootstrap'
);

do $$
begin
  perform public.register_employee(
    'Новый Коллега',
    'Стажёр',
    'Ещё раз'
  );
  raise exception 'FAIL: duplicate registration did not fire';
exception when others then
  if sqlerrm not like '%уже есть%' then
    raise;
  end if;
end;
$$;

select 'ALL TESTS PASSED' as result;
