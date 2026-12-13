import type { CategoryId, Settings } from '../types';
import { CATEGORY_IDS } from './categories';

export const DEMO_VERSION = 1;
export const DEMO_STORAGE_KEY = 'elka-teplyh-slov-demo-v1';
export const DEMO_SESSION_KEY = 'elka-admin-demo-session';

export interface DemoEmployee {
  id: string;
  fullName: string;
  position: string;
  about: string;
  photoUrl: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface DemoThanks {
  id: string;
  fromId: string;
  toId: string;
  message: string;
  category: CategoryId;
  isAnonymous: boolean;
  isHidden: boolean;
  createdAt: string;
}

export interface DemoDb {
  version: number;
  employees: DemoEmployee[];
  thanks: DemoThanks[];
  settings: Settings;
}

const NAMES: Array<[string, string, string]> = [
  ['Анна Морозова', 'HR-директор', 'Собираю людей и хорошее настроение'],
  ['Дмитрий Соколов', 'Ведущий разработчик', 'Пишу код и иногда шучу в комментариях'],
  ['Марина Лебедева', 'Продуктовый дизайнер', 'Люблю, когда интерфейс понятен с первого взгляда'],
  ['Илья Волков', 'Аккаунт-менеджер', 'На связи с клиентами 24/7'],
  ['Екатерина Смирнова', 'Финансовый аналитик', 'Цифры, таблицы и немного магии'],
  ['Павел Кузнецов', 'DevOps-инженер', 'Слежу, чтобы всё работало'],
  ['Ольга Попова', 'Копирайтер', 'Ищу слова, которые попадают в сердце'],
  ['Артём Новиков', 'QA-инженер', 'Ловлю баги до того, как их поймают пользователи'],
  ['Софья Морозова', 'Маркетолог', 'Запускаю кампании и собираю идеи'],
  ['Максим Орлов', 'Аналитик данных', 'Превращаю данные в решения'],
  ['Виктория Зайцева', 'Офис-менеджер', 'Делаю так, чтобы всем было удобно'],
  ['Роман Павлов', 'Backend-разработчик', 'API, базы и спокойствие'],
  ['Алина Фёдорова', 'SMM-менеджер', 'Пишу посты и отвечаю за настроение'],
  ['Сергей Михайлов', 'Руководитель проекта', 'Собираю команду вокруг цели'],
  ['Ксения Белова', 'UX-исследователь', 'Слушаю людей и задаю вопросы'],
  ['Никита Егоров', 'Системный администратор', 'Чиню то, что сломалось само'],
];

const TARGET_COUNTS = [11, 9, 8, 6, 5, 4, 4, 3, 3, 2, 2, 2, 1, 1, 1, 1];

const MESSAGES: Array<{ text: string; category: CategoryId }> = [
  { text: 'Спасибо за помощь с квартальным отчётом — ты спас меня в последний день!', category: 'help' },
  { text: 'Огромное спасибо за то, что подхватил срочную задачу, пока я был на созвоне.', category: 'help' },
  { text: 'Спасибо за разбор сложного бага: без тебя я бы ещё неделю смотрел в логи.', category: 'help' },
  { text: 'Спасибо, что помог подготовить презентацию к защите. Слайды получились огонь.', category: 'help' },
  { text: 'Спасибо за оперативный доступ к аналитике — с тобой дедлайны перестали быть страшными.', category: 'help' },
  { text: 'Спасибо, что выручил с релизом в пятницу вечером. Это было по-настоящему геройски.', category: 'help' },
  { text: 'Спасибо за помощь с клиентом: ты спокойно разрулил то, что грозило сорвать сделку.', category: 'help' },
  { text: 'Спасибо, что взял на себя часть моих задач, когда я болел. Очень выручил.', category: 'help' },
  { text: 'Спасибо, что был рядом в трудный день и нашёл слова, которые мне были нужны.', category: 'support' },
  { text: 'Спасибо за поддержку на защите проекта. Твоё «давай попробуем ещё раз» очень помогло.', category: 'support' },
  { text: 'Спасибо, что выслушал без осуждения и помог посмотреть на ситуацию спокойнее.', category: 'support' },
  { text: 'Спасибо за веру в меня, когда я сам в себя не очень верил.', category: 'support' },
  { text: 'Спасибо, что напомнил сделать паузу. Иногда это самое важное.', category: 'support' },
  { text: 'Спасибо, что заметил, как я выгораю, и предложил перераспределить задачи.', category: 'support' },
  { text: 'Спасибо за тёплые слова в самый неожиданный момент. Они правда греют.', category: 'support' },
  { text: 'Спасибо за идею, которая превратила скучный отчёт в понятную историю.', category: 'idea' },
  { text: 'Спасибо за свежий взгляд на задачу — решение оказалось гораздо проще, чем казалось.', category: 'idea' },
  { text: 'Спасибо за набросок сценария: мы взяли его за основу и получили отличный результат.', category: 'idea' },
  { text: 'Спасибо за подсказку с автоматизацией. Теперь рутины стало заметно меньше.', category: 'idea' },
  { text: 'Спасибо за идею с рубрикой — она неожиданно стала одной из самых читаемых.', category: 'idea' },
  { text: 'Спасибо, что предложил нестандартный ход. Он сработал лучше стандартного.', category: 'idea' },
  { text: 'Спасибо за мысль, которую ты бросил на созвоне. Мы её вырастили в целый проект.', category: 'idea' },
  { text: 'Спасибо за терпение и подробные объяснения. С тобой сложное становится понятным.', category: 'mentorship' },
  { text: 'Спасибо за ревью кода: ты не просто указал на ошибки, а научил, как их не повторять.', category: 'mentorship' },
  { text: 'Спасибо за менторство в этом году. Я вырос больше, чем за два предыдущих.', category: 'mentorship' },
  { text: 'Спасибо, что поделился своим опытом без снобизма и с искренним желанием помочь.', category: 'mentorship' },
  { text: 'Спасибо за разбор моей презентации по полочкам — это был лучший урок года.', category: 'mentorship' },
  { text: 'Спасибо, что помог мне разобраться в новой теме с нуля. Теперь я не боюсь этих задач.', category: 'mentorship' },
  { text: 'Спасибо за честную обратную связь. Она была непростой, но очень полезной.', category: 'mentorship' },
  { text: 'Спасибо за мемы в общем чате — иногда именно они спасают день.', category: 'mood' },
  { text: 'Спасибо за атмосферу на созвонах: с тобой даже понедельник звучит бодрее.', category: 'mood' },
  { text: 'Спасибо за то, что приносишь на встречи хорошее настроение и печенье.', category: 'mood' },
  { text: 'Спасибо за твой смех в коридоре — в удалёнке его особенно не хватает.', category: 'mood' },
  { text: 'Спасибо за новогоднее настроение, которое ты создаёшь вокруг себя.', category: 'mood' },
  { text: 'Спасибо за то, что умеешь разрядить обстановку одной фразой.', category: 'mood' },
  { text: 'Спасибо за доброе утро в чате. Это маленькая, но важная традиция.', category: 'mood' },
  { text: 'Спасибо за то, что всегда отвечаешь быстро и по делу.', category: 'other' },
  { text: 'Спасибо за аккуратность: с тобой приятно работать над общим документом.', category: 'other' },
  { text: 'Спасибо за то, что помнишь о мелочах, которые важны для клиента.', category: 'other' },
  { text: 'Спасибо за надёжность. На тебя правда можно положиться.', category: 'other' },
  { text: 'Спасибо за то, что делишься полезными ссылками и находками.', category: 'other' },
  { text: 'Спасибо за умение доводить до конца даже скучные задачи.', category: 'other' },
  { text: 'Спасибо за то, что делаешь общую работу чуть более человечной.', category: 'other' },
  { text: 'Спасибо за ещё один год рядом. Это многого стоит.', category: 'other' },
];

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function weightedPick<T>(
  items: T[],
  weight: (item: T) => number,
  random: () => number,
): T | null {
  if (items.length === 0) return null;
  const total = items.reduce((sum, item) => sum + Math.max(weight(item), 0.0001), 0);
  let threshold = random() * total;
  for (const item of items) {
    threshold -= Math.max(weight(item), 0.0001);
    if (threshold <= 0) return item;
  }
  return items[items.length - 1];
}

function utcId(prefix: string, index: number): string {
  return `${prefix}-${String(index).padStart(4, '0')}`;
}

export function createDemoDb(now = new Date()): DemoDb {
  const random = mulberry32(20261231);
  const employees: DemoEmployee[] = NAMES.map(([fullName, position, about], index) => ({
    id: utcId('demo-person', index + 1),
    fullName,
    position,
    about,
    photoUrl: null,
    isActive: true,
    sortOrder: index,
  }));

  const givenBy = new Map<string, number>(employees.map((employee) => [employee.id, 0]));
  const pairCount = new Map<string, number>();
  const messageUse = new Map<string, Set<number>>();
  const thanks: DemoThanks[] = [];
  let thanksIndex = 0;

  const pairKey = (fromId: string, toId: string) => `${fromId}->${toId}`;

  const orderedRecipients = employees
    .map((employee, index) => ({ employee, target: TARGET_COUNTS[index] ?? 1 }))
    .sort((a, b) => b.target - a.target);

  for (const { employee: recipient, target } of orderedRecipients) {
    for (let i = 0; i < target; i += 1) {
      const candidates = employees.filter((candidate) => {
        if (candidate.id === recipient.id) return false;
        if ((givenBy.get(candidate.id) ?? 0) >= 7) return false;
        if ((pairCount.get(pairKey(candidate.id, recipient.id)) ?? 0) >= 2) return false;
        return true;
      });

      const sender = weightedPick(
        candidates,
        (candidate) => {
          const given = givenBy.get(candidate.id) ?? 0;
          const pair = pairCount.get(pairKey(candidate.id, recipient.id)) ?? 0;
          return (1 / (given + 1)) * (pair === 0 ? 1 : 0.25);
        },
        random,
      );

      if (!sender) {
        // На всякий случай ослабляем ограничение — в демо важнее заполнить данные.
        const relaxed = employees.filter(
          (candidate) =>
            candidate.id !== recipient.id &&
            (pairCount.get(pairKey(candidate.id, recipient.id)) ?? 0) < 2,
        );
        const fallback = weightedPick(relaxed, () => 1, random);
        if (!fallback) continue;
        addThanks(fallback, recipient);
      } else {
        addThanks(sender, recipient);
      }
    }
  }

  function addThanks(sender: DemoEmployee, recipient: DemoEmployee) {
    const used = messageUse.get(recipient.id) ?? new Set<number>();
    let available = MESSAGES.map((_, index) => index).filter((index) => !used.has(index));
    if (available.length === 0) available = MESSAGES.map((_, index) => index);
    const messageIndex = available[Math.floor(random() * available.length)];
    used.add(messageIndex);
    messageUse.set(recipient.id, used);

    const message = MESSAGES[messageIndex];
    const anonymous = random() < 0.18;
    const daysAgo = 0.3 + random() * 12.5;
    const createdAt = new Date(now.getTime() - daysAgo * 86_400_000).toISOString();

    thanks.push({
      id: utcId('demo-thanks', ++thanksIndex),
      fromId: sender.id,
      toId: recipient.id,
      message: message.text,
      category: message.category,
      isAnonymous: anonymous,
      isHidden: false,
      createdAt,
    });

    givenBy.set(sender.id, (givenBy.get(sender.id) ?? 0) + 1);
    pairCount.set(
      pairKey(sender.id, recipient.id),
      (pairCount.get(pairKey(sender.id, recipient.id)) ?? 0) + 1,
    );
  }

  thanks.sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  const settings: Settings = {
    eventTitle: 'Ёлка тёплых слов',
    eventTagline: 'Скажи спасибо — зажги огонёк',
    eventStart: new Date(now.getTime() - 13 * 86_400_000).toISOString(),
    eventEnd: new Date(now.getTime() + 15 * 86_400_000).toISOString(),
    finaleAt: new Date(now.getTime() + 10 * 86_400_000).toISOString(),
    goal: 70,
    maxThanksPerUser: 10,
    maxThanksPerRecipient: 2,
    allowAnonymous: true,
    finaleMode: false,
    revealAnonymous: false,
  };

  return {
    version: DEMO_VERSION,
    employees,
    thanks,
    settings,
  };
}

export function countByCategory(thanks: DemoThanks[]): Record<CategoryId, number> {
  const result = Object.fromEntries(CATEGORY_IDS.map((id) => [id, 0])) as Record<
    CategoryId,
    number
  >;
  for (const item of thanks) {
    if (!item.isHidden) result[item.category] += 1;
  }
  return result;
}
