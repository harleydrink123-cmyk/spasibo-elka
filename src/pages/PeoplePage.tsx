import { useMemo, useState } from 'react';
import { Search, Snowflake, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { cn, plural } from '../lib/format';
import type { Employee } from '../types';
import { EmptyState } from '../components/EmptyState';
import { EmployeeCard } from '../components/EmployeeCard';
import { GiveThanksModal } from '../components/GiveThanksModal';
import { PageLoader } from '../components/PageLoader';

type Filter = 'all' | 'not-thanked';

export function PeoplePage() {
  const { state } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [giveOpen, setGiveOpen] = useState(false);
  const [recipientId, setRecipientId] = useState<string | null>(null);

  const employees = useMemo(() => {
    if (!state) return [];
    return state.employees.filter((employee) => employee.id !== state.me.id);
  }, [state]);

  const notThankedCount = useMemo(() => {
    if (!state) return 0;
    return employees.filter(
      (employee) => (state.myStats.givenTo[employee.id] ?? 0) === 0,
    ).length;
  }, [employees, state]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('ru');
    return employees.filter((employee) => {
      if (
        filter === 'not-thanked' &&
        (state?.myStats.givenTo[employee.id] ?? 0) > 0
      ) {
        return false;
      }
      if (!normalized) return true;
      return `${employee.fullName} ${employee.position}`
        .toLocaleLowerCase('ru')
        .includes(normalized);
    });
  }, [employees, filter, query, state]);

  if (!state) return <PageLoader />;

  const openGive = (employee: Employee) => {
    setRecipientId(employee.id);
    setGiveOpen(true);
  };

  const closeGive = () => {
    setGiveOpen(false);
    setRecipientId(null);
  };

  return (
    <div className="page">
      <section className="container people-hero">
        <div className="people-hero__copy">
          <span className="eyebrow">
            <span className="eyebrow__dot" />
            Команда
          </span>
          <h1>Коллеги</h1>
          <p className="lead">
            Найдите того, кому давно хотелось сказать спасибо. У вас{' '}
            {state.myStats.remaining}{' '}
            {plural(state.myStats.remaining, 'снежинка', 'снежинки', 'снежинок')},
            и одному коллеге можно сказать не больше{' '}
            {state.settings.maxThanksPerRecipient} раз.
          </p>
        </div>
        <span className="chip chip--gold">
          <Users size={14} aria-hidden="true" />
          {employees.length}{' '}
          {plural(employees.length, 'коллега', 'коллеги', 'коллег')}
        </span>
      </section>

      <section className="container">
        <div className="people-toolbar">
          <div className="people-toolbar__search">
            <Search size={16} aria-hidden="true" />
            <input
              className="input"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Найти коллегу по имени или должности…"
              aria-label="Найти коллегу"
            />
          </div>
          <div className="people-toolbar__filters">
            <button
              type="button"
              className={cn('chip chip--button', filter === 'all' && 'chip--active')}
              onClick={() => setFilter('all')}
              aria-pressed={filter === 'all'}
            >
              Все
            </button>
            <button
              type="button"
              className={cn(
                'chip chip--button',
                filter === 'not-thanked' && 'chip--active',
              )}
              onClick={() => setFilter('not-thanked')}
              aria-pressed={filter === 'not-thanked'}
            >
              <Snowflake size={12} aria-hidden="true" />
              Кому я ещё не говорил · {notThankedCount}
            </button>
          </div>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            title="Никого не нашли"
            text={
              filter === 'not-thanked'
                ? 'Похоже, вы уже сказали спасибо всем, кому могли. Это здорово!'
                : 'Попробуйте другое имя или сбросьте фильтр.'
            }
          />
        ) : (
          <div className="people-grid">
            {filtered.map((employee) => (
              <EmployeeCard
                key={employee.id}
                employee={employee}
                currentEmployeeId={state.me.id}
                maxPerRecipient={state.settings.maxThanksPerRecipient}
                remaining={state.myStats.remaining}
                givenToCount={state.myStats.givenTo[employee.id] ?? 0}
                showCount={state.phase === 'finale'}
                canGive={state.phase === 'active'}
                onThanks={openGive}
              />
            ))}
          </div>
        )}

        <div className="note people-note">
          <Snowflake size={14} aria-hidden="true" />
          <span>
            Нельзя благодарить себя, а одному коллеге — говорить спасибо больше{' '}
            {state.settings.maxThanksPerRecipient} раз. Если кто-то ещё не
            получил ваше спасибо, самое время это исправить.
          </span>
        </div>
      </section>

      <GiveThanksModal
        open={giveOpen}
        onClose={closeGive}
        recipientId={recipientId}
      />
    </div>
  );
}
