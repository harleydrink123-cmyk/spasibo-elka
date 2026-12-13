import type {
  AdminData,
  AdminEmployee,
  AdminSession,
  AdminThanks,
  AppApi,
  AppState,
  BulkEmployeeInput,
  CategoryId,
  Employee,
  EmployeeInput,
  EventPhase,
  GiveThanksInput,
  GiveThanksResult,
  MyStats,
  PodiumEntry,
  ProfileData,
  PublicBootstrap,
  PublicEmployee,
  RatingEntry,
  RegisterEmployeeInput,
  Settings,
  Thanks,
  UpdateProfileInput,
  WallParams,
  WallResult,
} from '../types';
import { CATEGORY_IDS, isCategoryId } from '../data/categories';
import {
  DEMO_SESSION_KEY,
  DEMO_STORAGE_KEY,
  DEMO_VERSION,
  createDemoDb,
  type DemoDb,
  type DemoEmployee,
  type DemoThanks,
} from '../data/demoSeed';
import { clamp, newId } from './format';
import { compressImageToDataUrl } from './image';

let memoryDb: DemoDb | null = null;
let memoryAdminSession = false;
let storageBroken = false;

function delay(ms = 90): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function readStoredDb(): DemoDb | null {
  try {
    const raw = localStorage.getItem(DEMO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoDb;
    if (
      parsed.version !== DEMO_VERSION ||
      !Array.isArray(parsed.employees) ||
      !Array.isArray(parsed.thanks) ||
      !parsed.settings
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function saveDb(db: DemoDb): void {
  memoryDb = db;
  if (storageBroken) return;
  try {
    localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Если браузер не даёт сохранить (например, переполнен localStorage),
    // демо продолжит работать в памяти до перезагрузки.
    storageBroken = true;
  }
}

function loadDb(): DemoDb {
  if (!storageBroken) {
    const stored = readStoredDb();
    if (stored) {
      memoryDb = stored;
      return stored;
    }
  }
  if (memoryDb) return memoryDb;
  const created = createDemoDb();
  saveDb(created);
  return created;
}

function toPublicEmployee(employee: DemoEmployee): PublicEmployee {
  return {
    id: employee.id,
    fullName: employee.fullName,
    position: employee.position,
    about: employee.about,
    photoUrl: employee.photoUrl,
  };
}

function getPhase(settings: Settings, now = Date.now()): EventPhase {
  if (settings.finaleMode) return 'finale';
  if (now < new Date(settings.eventStart).getTime()) return 'upcoming';
  if (now > new Date(settings.eventEnd).getTime()) return 'finished';
  return 'active';
}

function visibleThanks(db: DemoDb): DemoThanks[] {
  return db.thanks.filter((item) => !item.isHidden);
}

function sortByCreatedDesc(items: DemoThanks[]): DemoThanks[] {
  return [...items].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function categoryCounts(items: DemoThanks[]): Record<CategoryId, number> {
  const result = Object.fromEntries(CATEGORY_IDS.map((id) => [id, 0])) as Record<
    CategoryId,
    number
  >;
  for (const item of items) {
    if (!item.isHidden) result[item.category] += 1;
  }
  return result;
}

function buildRanking(db: DemoDb): RatingEntry[] {
  const visible = visibleThanks(db);
  const staff = db.employees.filter((employee) => employee.isActive);
  const received = new Map<string, number>();
  const senders = new Map<string, Set<string>>();

  for (const item of visible) {
    received.set(item.toId, (received.get(item.toId) ?? 0) + 1);
    const set = senders.get(item.toId) ?? new Set<string>();
    set.add(item.fromId);
    senders.set(item.toId, set);
  }

  const sorted = staff
    .map((employee) => ({
      id: employee.id,
      fullName: employee.fullName,
      position: employee.position,
      photoUrl: employee.photoUrl,
      receivedCount: received.get(employee.id) ?? 0,
      uniqueSenders: senders.get(employee.id)?.size ?? 0,
      rank: 0,
    }))
    .sort(
      (a, b) =>
        b.receivedCount - a.receivedCount ||
        a.fullName.localeCompare(b.fullName, 'ru'),
    );

  let previousCount: number | null = null;
  let previousRank = 0;
  return sorted.map((entry, index) => {
    let rank = previousRank;
    if (entry.receivedCount !== previousCount) {
      rank = index + 1;
      previousCount = entry.receivedCount;
      previousRank = rank;
    }
    return { ...entry, rank };
  });
}

function buildTop(ranking: RatingEntry[]): PodiumEntry[] {
  return ranking
    .filter((entry) => entry.rank <= 3 && entry.receivedCount > 0)
    .map((entry) => ({
      id: entry.id,
      fullName: entry.fullName,
      position: entry.position,
      photoUrl: entry.photoUrl,
      receivedCount: entry.receivedCount,
      rank: entry.rank,
    }));
}

function mapThanks(
  db: DemoDb,
  item: DemoThanks,
  revealAnonymous: boolean,
): Thanks {
  const from = db.employees.find((employee) => employee.id === item.fromId);
  const to = db.employees.find((employee) => employee.id === item.toId);
  const senderVisible = !item.isAnonymous || revealAnonymous;
  return {
    id: item.id,
    fromId: senderVisible ? item.fromId : null,
    fromName: senderVisible ? (from?.fullName ?? 'Коллега') : null,
    toId: item.toId,
    toName: to?.fullName ?? 'Коллега',
    message: item.message,
    category: item.category,
    isAnonymous: item.isAnonymous,
    isRevealed: item.isAnonymous && revealAnonymous,
    isHidden: item.isHidden,
    createdAt: item.createdAt,
  };
}

function requireActiveEmployee(db: DemoDb, employeeId: string): DemoEmployee {
  const employee = db.employees.find(
    (item) => item.id === employeeId && item.isActive,
  );
  if (!employee) {
    throw new Error('Профиль не найден. Выберите себя заново.');
  }
  return employee;
}

function hasDemoSession(): boolean {
  if (memoryAdminSession) return true;
  try {
    return sessionStorage.getItem(DEMO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function setDemoSession(value: boolean): void {
  memoryAdminSession = value;
  try {
    if (value) sessionStorage.setItem(DEMO_SESSION_KEY, '1');
    else sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

function requireDemoAdmin(): void {
  if (!hasDemoSession()) {
    throw new Error('Нужен вход администратора.');
  }
}

function computeAdminEmployees(db: DemoDb): AdminEmployee[] {
  const visible = visibleThanks(db);
  const received = new Map<string, number>();
  const senders = new Map<string, Set<string>>();
  const given = new Map<string, number>();

  for (const item of visible) {
    received.set(item.toId, (received.get(item.toId) ?? 0) + 1);
    const set = senders.get(item.toId) ?? new Set<string>();
    set.add(item.fromId);
    senders.set(item.toId, set);
  }
  for (const item of db.thanks) {
    given.set(item.fromId, (given.get(item.fromId) ?? 0) + 1);
  }

  return db.employees
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, 'ru'))
    .map((employee) => ({
      ...toPublicEmployee(employee),
      isActive: employee.isActive,
      sortOrder: employee.sortOrder,
      receivedCount: received.get(employee.id) ?? 0,
      givenCount: given.get(employee.id) ?? 0,
      uniqueSenders: senders.get(employee.id)?.size ?? 0,
    }));
}

function computeAdminThanks(db: DemoDb): AdminThanks[] {
  return sortByCreatedDesc(db.thanks).map((item) => {
    const from = db.employees.find((employee) => employee.id === item.fromId);
    const to = db.employees.find((employee) => employee.id === item.toId);
    return {
      id: item.id,
      fromId: item.fromId,
      fromName: from?.fullName ?? 'Коллега',
      toId: item.toId,
      toName: to?.fullName ?? 'Коллега',
      message: item.message,
      category: item.category,
      isAnonymous: item.isAnonymous,
      isRevealed: false,
      isHidden: item.isHidden,
      createdAt: item.createdAt,
    };
  });
}

function findDuplicateName(
  db: DemoDb,
  fullName: string,
  exceptId?: string,
): boolean {
  const normalized = fullName.trim().toLocaleLowerCase('ru');
  return db.employees.some(
    (employee) =>
      employee.id !== exceptId &&
      employee.fullName.trim().toLocaleLowerCase('ru') === normalized,
  );
}

export const localApi: AppApi = {
  mode: 'demo',

  async getPublicBootstrap(): Promise<PublicBootstrap> {
    await delay(60);
    const db = loadDb();
    const employees = db.employees
      .filter((employee) => employee.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, 'ru'))
      .map(toPublicEmployee);
    return {
      settings: { ...db.settings },
      employees,
      totalThanks: visibleThanks(db).length,
      totalEmployees: employees.length,
      phase: getPhase(db.settings),
      serverNow: new Date().toISOString(),
    };
  },

  async getState(employeeId: string): Promise<AppState> {
    await delay(70);
    const db = loadDb();
    const me = requireActiveEmployee(db, employeeId);
    const phase = getPhase(db.settings);
    const visible = visibleThanks(db);
    const ranking = buildRanking(db);
    const myRanking = ranking.find((entry) => entry.id === me.id);
    const myReceived = visible.filter((item) => item.toId === me.id);
    const allGiven = db.thanks.filter((item) => item.fromId === me.id);
    const givenTo: Record<string, number> = {};
    for (const item of allGiven) {
      givenTo[item.toId] = (givenTo[item.toId] ?? 0) + 1;
    }

    const revealAnonymous = db.settings.finaleMode && db.settings.revealAnonymous;
    const recent = sortByCreatedDesc(visible);
    const counts = new Map<string, number>();
    for (const entry of ranking) counts.set(entry.id, entry.receivedCount);

    const employees: Employee[] = db.employees
      .filter((employee) => employee.isActive)
      .sort((a, b) => a.sortOrder - b.sortOrder || a.fullName.localeCompare(b.fullName, 'ru'))
      .map((employee) => ({
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
        sortOrder: employee.sortOrder,
        receivedCount: phase === 'finale' ? (counts.get(employee.id) ?? 0) : null,
      }));

    const myStats: MyStats = {
      receivedCount: myReceived.length,
      givenCount: allGiven.length,
      remaining: Math.max(0, db.settings.maxThanksPerUser - allGiven.length),
      rank: phase === 'finale' ? (myRanking?.rank ?? null) : null,
      uniqueSenders: new Set(myReceived.map((item) => item.fromId)).size,
      givenTo,
    };

    return {
      me: toPublicEmployee(me),
      employees,
      recentThanks: recent.slice(0, 12).map((item) => mapThanks(db, item, revealAnonymous)),
      treeThanks: recent.slice(0, 60).map((item) => mapThanks(db, item, revealAnonymous)),
      totalThanks: visible.length,
      totalEmployees: employees.length,
      activeEmployees: new Set(visible.map((item) => item.fromId)).size,
      goal: db.settings.goal,
      settings: { ...db.settings },
      myStats,
      top: phase === 'finale' ? buildTop(ranking) : null,
      rating: phase === 'finale' ? ranking : null,
      categories: categoryCounts(visible),
      phase,
      serverNow: new Date().toISOString(),
    };
  },

  async getWall(employeeId: string, params: WallParams = {}): Promise<WallResult> {
    await delay(50);
    const db = loadDb();
    requireActiveEmployee(db, employeeId);
    const revealAnonymous = db.settings.finaleMode && db.settings.revealAnonymous;
    const limit = clamp(params.limit ?? 20, 1, 50);
    const offset = Math.max(params.offset ?? 0, 0);
    const search = (params.search ?? '').trim().toLocaleLowerCase('ru');

    const filtered = sortByCreatedDesc(visibleThanks(db)).filter((item) => {
      if (params.category && item.category !== params.category) return false;
      if (!search) return true;
      const from = db.employees.find((employee) => employee.id === item.fromId);
      const to = db.employees.find((employee) => employee.id === item.toId);
      const haystack = [
        item.message,
        to?.fullName ?? '',
        !item.isAnonymous ? (from?.fullName ?? '') : '',
      ]
        .join(' ')
        .toLocaleLowerCase('ru');
      return haystack.includes(search);
    });

    return {
      items: filtered
        .slice(offset, offset + limit)
        .map((item) => mapThanks(db, item, revealAnonymous)),
      total: filtered.length,
      hasMore: offset + limit < filtered.length,
    };
  },

  async getProfile(employeeId: string, viewerId: string): Promise<ProfileData> {
    await delay(60);
    const db = loadDb();
    const viewer = requireActiveEmployee(db, viewerId);
    const employee = db.employees.find((item) => item.id === employeeId);
    if (!employee) throw new Error('Профиль не найден.');

    const phase = getPhase(db.settings);
    const revealAnonymous = phase === 'finale' && db.settings.revealAnonymous;
    const received = sortByCreatedDesc(
      visibleThanks(db).filter((item) => item.toId === employee.id),
    );
    const isSelf = viewer.id === employee.id;
    const showCounts = isSelf || phase === 'finale';
    const ranking = buildRanking(db);
    const rank = phase === 'finale'
      ? (ranking.find((entry) => entry.id === employee.id)?.rank ?? null)
      : null;
    const given = isSelf
      ? sortByCreatedDesc(db.thanks.filter((item) => item.fromId === employee.id))
      : [];

    return {
      employee: {
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
      },
      receivedThanks: received.map((item) => mapThanks(db, item, revealAnonymous)),
      givenThanks: given.map((item) => {
        const to = db.employees.find((recipient) => recipient.id === item.toId);
        return {
          id: item.id,
          fromId: employee.id,
          fromName: employee.fullName,
          toId: item.toId,
          toName: to?.fullName ?? 'Коллега',
          message: item.message,
          category: item.category,
          isAnonymous: item.isAnonymous,
          isRevealed: false,
          isHidden: item.isHidden,
          createdAt: item.createdAt,
        };
      }),
      receivedCount: showCounts ? received.length : null,
      uniqueSenders: showCounts
        ? new Set(received.map((item) => item.fromId)).size
        : null,
      rank,
      categoryCounts: categoryCounts(received),
      remaining: isSelf
        ? Math.max(
            0,
            db.settings.maxThanksPerUser -
              db.thanks.filter((item) => item.fromId === employee.id).length,
          )
        : null,
      isSelf,
    };
  },

  async giveThanks(
    employeeId: string,
    input: GiveThanksInput,
  ): Promise<GiveThanksResult> {
    await delay(140);
    const db = loadDb();
    const from = requireActiveEmployee(db, employeeId);
    const to = db.employees.find(
      (employee) => employee.id === input.toId && employee.isActive,
    );
    if (!to) throw new Error('Коллега не найден.');
    if (from.id === to.id) throw new Error('Себя благодарить нельзя 🙂');

    const phase = getPhase(db.settings);
    if (phase === 'finale') throw new Error('Игра завершена: ёлка уже зажжена!');
    if (phase === 'upcoming') throw new Error('Игра ещё не началась.');
    if (phase === 'finished') throw new Error('Приём спасибо уже завершён.');

    const message = input.message.trim();
    if (message.length < 3) throw new Error('Напишите, за что вы благодарите.');
    if (message.length > 1000) throw new Error('Текст слишком длинный (максимум 1000 символов).');
    if (!isCategoryId(input.category)) throw new Error('Неизвестная категория.');
    if (input.isAnonymous && !db.settings.allowAnonymous) {
      throw new Error('Анонимные спасибо сейчас отключены.');
    }

    const given = db.thanks.filter((item) => item.fromId === from.id);
    if (given.length >= db.settings.maxThanksPerUser) {
      throw new Error('У вас закончились снежинки. В следующий раз!');
    }
    const toThisPerson = given.filter((item) => item.toId === to.id);
    if (toThisPerson.length >= db.settings.maxThanksPerRecipient) {
      throw new Error(
        `Этому коллеге вы уже сказали максимум спасибо (${db.settings.maxThanksPerRecipient}).`,
      );
    }

    const item: DemoThanks = {
      id: newId(),
      fromId: from.id,
      toId: to.id,
      message,
      category: input.category,
      isAnonymous: input.isAnonymous,
      isHidden: false,
      createdAt: new Date().toISOString(),
    };
    db.thanks.push(item);
    saveDb(db);

    return {
      thanksId: item.id,
      remaining: Math.max(0, db.settings.maxThanksPerUser - given.length - 1),
      totalThanks: visibleThanks(db).length,
      recipientId: to.id,
      recipientName: to.fullName,
    };
  },

  async updateMyProfile(
    employeeId: string,
    input: UpdateProfileInput,
  ): Promise<PublicEmployee> {
    await delay(80);
    const db = loadDb();
    const employee = requireActiveEmployee(db, employeeId);
    employee.position = input.position.trim().slice(0, 120);
    employee.about = input.about.trim().slice(0, 300);
    saveDb(db);
    return toPublicEmployee(employee);
  },

  async registerEmployee(input: RegisterEmployeeInput): Promise<PublicEmployee> {
    await delay(120);
    const db = loadDb();
    const phase = getPhase(db.settings);
    if (phase === 'finale') {
      throw new Error('Игра завершена: новые профили больше не создаются.');
    }
    if (phase === 'finished') {
      throw new Error('Приём новых участников завершён.');
    }

    const fullName = input.fullName.trim();
    if (fullName.length < 2) throw new Error('Укажите имя и фамилию.');
    if (fullName.length > 120) {
      throw new Error('Слишком длинное имя (максимум 120 символов).');
    }
    if (findDuplicateName(db, fullName)) {
      throw new Error(
        'Сотрудник с таким именем уже есть. Добавьте отчество или обратитесь к администратору.',
      );
    }

    const maxOrder = db.employees.reduce(
      (max, employee) => Math.max(max, employee.sortOrder),
      0,
    );
    const employee: DemoEmployee = {
      id: newId(),
      fullName,
      position: input.position.trim().slice(0, 120),
      about: input.about.trim().slice(0, 300),
      photoUrl: null,
      isActive: true,
      sortOrder: maxOrder + 1,
    };
    db.employees.push(employee);
    saveDb(db);
    return toPublicEmployee(employee);
  },

  admin: {
    async signIn(email: string, password: string): Promise<void> {
      await delay(120);
      if (password !== 'admin') {
        throw new Error('Неверный пароль. В демо-режиме пароль: admin');
      }
      setDemoSession(true);
      void email;
    },

    async signOut(): Promise<void> {
      setDemoSession(false);
    },

    async getSession(): Promise<AdminSession | null> {
      return hasDemoSession() ? { email: 'admin@demo.local' } : null;
    },

    async checkAccess(): Promise<boolean> {
      return hasDemoSession();
    },

    async getData(): Promise<AdminData> {
      await delay(80);
      requireDemoAdmin();
      const db = loadDb();
      return {
        employees: computeAdminEmployees(db),
        thanks: computeAdminThanks(db),
        settings: { ...db.settings },
      };
    },

    async createEmployee(input: EmployeeInput): Promise<AdminEmployee> {
      await delay(100);
      requireDemoAdmin();
      const db = loadDb();
      const fullName = input.fullName.trim();
      if (fullName.length < 2) throw new Error('Укажите имя и фамилию.');
      if (findDuplicateName(db, fullName)) {
        throw new Error('Сотрудник с таким именем уже есть.');
      }
      const maxOrder = db.employees.reduce(
        (max, employee) => Math.max(max, employee.sortOrder),
        0,
      );
      const employee: DemoEmployee = {
        id: newId(),
        fullName,
        position: input.position.trim(),
        about: input.about.trim(),
        photoUrl: input.photoUrl,
        isActive: input.isActive,
        sortOrder: input.sortOrder || maxOrder + 1,
      };
      db.employees.push(employee);
      saveDb(db);
      return {
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
        sortOrder: employee.sortOrder,
        receivedCount: 0,
        givenCount: 0,
        uniqueSenders: 0,
      };
    },

    async updateEmployee(
      id: string,
      input: EmployeeInput,
    ): Promise<AdminEmployee> {
      await delay(100);
      requireDemoAdmin();
      const db = loadDb();
      const employee = db.employees.find((item) => item.id === id);
      if (!employee) throw new Error('Сотрудник не найден.');
      const fullName = input.fullName.trim();
      if (fullName.length < 2) throw new Error('Укажите имя и фамилию.');
      if (findDuplicateName(db, fullName, id)) {
        throw new Error('Сотрудник с таким именем уже есть.');
      }
      employee.fullName = fullName;
      employee.position = input.position.trim();
      employee.about = input.about.trim();
      employee.photoUrl = input.photoUrl;
      employee.isActive = input.isActive;
      employee.sortOrder = input.sortOrder;
      saveDb(db);
      const all = computeAdminEmployees(db);
      return all.find((item) => item.id === id) ?? {
        ...toPublicEmployee(employee),
        isActive: employee.isActive,
        sortOrder: employee.sortOrder,
        receivedCount: 0,
        givenCount: 0,
        uniqueSenders: 0,
      };
    },

    async deleteEmployee(id: string): Promise<void> {
      await delay(100);
      requireDemoAdmin();
      const db = loadDb();
      db.employees = db.employees.filter((employee) => employee.id !== id);
      db.thanks = db.thanks.filter(
        (item) => item.fromId !== id && item.toId !== id,
      );
      saveDb(db);
    },

    async uploadPhoto(employeeId: string, file: File): Promise<string> {
      requireDemoAdmin();
      void employeeId;
      const dataUrl = await compressImageToDataUrl(file, {
        maxSize: 640,
        quality: 0.8,
      });
      if (dataUrl.length > 450_000) {
        throw new Error('Фото получилось слишком большим. Выберите файл поменьше.');
      }
      return dataUrl;
    },

    async bulkCreateEmployees(inputs: BulkEmployeeInput[]): Promise<number> {
      await delay(120);
      requireDemoAdmin();
      const db = loadDb();
      let maxOrder = db.employees.reduce(
        (max, employee) => Math.max(max, employee.sortOrder),
        0,
      );
      let added = 0;
      for (const input of inputs) {
        const fullName = input.fullName.trim();
        if (fullName.length < 2) continue;
        if (findDuplicateName(db, fullName)) continue;
        maxOrder += 1;
        db.employees.push({
          id: newId(),
          fullName,
          position: input.position.trim(),
          about: input.about.trim(),
          photoUrl: null,
          isActive: true,
          sortOrder: maxOrder,
        });
        added += 1;
      }
      if (added > 0) saveDb(db);
      return added;
    },

    async setThanksHidden(id: string, hidden: boolean): Promise<void> {
      await delay(70);
      requireDemoAdmin();
      const db = loadDb();
      const item = db.thanks.find((thanks) => thanks.id === id);
      if (!item) throw new Error('Благодарность не найдена.');
      item.isHidden = hidden;
      saveDb(db);
    },

    async deleteThanks(id: string): Promise<void> {
      await delay(70);
      requireDemoAdmin();
      const db = loadDb();
      db.thanks = db.thanks.filter((item) => item.id !== id);
      saveDb(db);
    },

    async updateSettings(settings: Settings): Promise<Settings> {
      await delay(90);
      requireDemoAdmin();
      const db = loadDb();
      const start = new Date(settings.eventStart);
      const end = new Date(settings.eventEnd);
      const finale = new Date(settings.finaleAt);
      db.settings = {
        ...settings,
        eventTitle: settings.eventTitle.trim().slice(0, 80) || 'Ёлка тёплых слов',
        eventTagline: settings.eventTagline.trim().slice(0, 140),
        eventStart: Number.isNaN(start.getTime())
          ? db.settings.eventStart
          : start.toISOString(),
        eventEnd: Number.isNaN(end.getTime())
          ? db.settings.eventEnd
          : end.toISOString(),
        finaleAt: Number.isNaN(finale.getTime())
          ? db.settings.finaleAt
          : finale.toISOString(),
        goal: clamp(Math.round(settings.goal), 1, 100_000),
        maxThanksPerUser: clamp(Math.round(settings.maxThanksPerUser), 1, 100),
        maxThanksPerRecipient: clamp(
          Math.round(settings.maxThanksPerRecipient),
          1,
          100,
        ),
      };
      saveDb(db);
      return { ...db.settings };
    },

    async resetDemo(): Promise<void> {
      try {
        localStorage.removeItem(DEMO_STORAGE_KEY);
      } catch {
        // ignore
      }
      memoryDb = createDemoDb();
      saveDb(memoryDb);
    },
  },
};
