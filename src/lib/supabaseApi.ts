import type {
  AdminData,
  AdminEmployee,
  AdminSession,
  AdminThanks,
  AppApi,
  AppState,
  BulkEmployeeInput,
  CategoryId,
  EmployeeInput,
  GiveThanksInput,
  GiveThanksResult,
  ProfileData,
  PublicBootstrap,
  PublicEmployee,
  RegisterEmployeeInput,
  Settings,
  UpdateProfileInput,
  WallParams,
  WallResult,
} from '../types';
import { requireSupabase } from './supabase';
import { compressImage } from './image';

interface EmployeeRow {
  id: string;
  full_name: string;
  position: string | null;
  about: string | null;
  photo_url: string | null;
  is_active: boolean;
  sort_order: number;
}

interface ThanksRow {
  id: string;
  from_id: string;
  to_id: string;
  message: string;
  category: string;
  is_anonymous: boolean;
  is_hidden: boolean;
  created_at: string;
}

interface SettingsRow {
  id: number;
  event_title: string;
  event_tagline: string;
  event_start: string;
  event_end: string;
  finale_at: string;
  goal: number;
  max_thanks_per_user: number;
  max_thanks_per_recipient: number;
  allow_anonymous: boolean;
  finale_mode: boolean;
  reveal_anonymous: boolean;
}

function friendlyMessage(error: unknown, fallback: string): string {
  const raw =
    error && typeof error === 'object' && 'message' in error
      ? String((error as { message: unknown }).message)
      : typeof error === 'string'
        ? error
        : '';
  const message = raw.trim();
  if (!message) return fallback;
  const lower = message.toLowerCase();

  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed')
  ) {
    return 'Не удалось связаться с сервером. Проверьте интернет и попробуйте ещё раз.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Неверный email или пароль.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Email администратора не подтверждён. Подтвердите его в Supabase.';
  }
  if (lower.includes('duplicate key value')) {
    return 'Сотрудник с таким именем уже есть.';
  }
  if (lower.includes('row-level security')) {
    return 'Нет доступа. Проверьте, что ваш email добавлен в таблицу admins.';
  }
  if (lower.startsWith('pgrst')) {
    return fallback;
  }
  return message;
}

function fail(error: unknown, fallback: string): never {
  throw new Error(friendlyMessage(error, fallback));
}

function mapEmployee(row: EmployeeRow): PublicEmployee {
  return {
    id: row.id,
    fullName: row.full_name,
    position: row.position ?? '',
    about: row.about ?? '',
    photoUrl: row.photo_url,
  };
}

function mapSettings(row: SettingsRow): Settings {
  return {
    eventTitle: row.event_title,
    eventTagline: row.event_tagline,
    eventStart: row.event_start,
    eventEnd: row.event_end,
    finaleAt: row.finale_at,
    goal: row.goal,
    maxThanksPerUser: row.max_thanks_per_user,
    maxThanksPerRecipient: row.max_thanks_per_recipient,
    allowAnonymous: row.allow_anonymous,
    finaleMode: row.finale_mode,
    revealAnonymous: row.reveal_anonymous,
  };
}

function settingsPayload(settings: Settings) {
  return {
    event_title: settings.eventTitle,
    event_tagline: settings.eventTagline,
    event_start: settings.eventStart,
    event_end: settings.eventEnd,
    finale_at: settings.finaleAt,
    goal: settings.goal,
    max_thanks_per_user: settings.maxThanksPerUser,
    max_thanks_per_recipient: settings.maxThanksPerRecipient,
    allow_anonymous: settings.allowAnonymous,
    finale_mode: settings.finaleMode,
    reveal_anonymous: settings.revealAnonymous,
  };
}

function computeAdminEmployees(
  employees: EmployeeRow[],
  thanks: ThanksRow[],
): AdminEmployee[] {
  const visible = thanks.filter((item) => !item.is_hidden);
  const received = new Map<string, number>();
  const senders = new Map<string, Set<string>>();
  const given = new Map<string, number>();

  for (const item of visible) {
    received.set(item.to_id, (received.get(item.to_id) ?? 0) + 1);
    const set = senders.get(item.to_id) ?? new Set<string>();
    set.add(item.from_id);
    senders.set(item.to_id, set);
  }
  for (const item of thanks) {
    given.set(item.from_id, (given.get(item.from_id) ?? 0) + 1);
  }

  return employees
    .slice()
    .sort(
      (a, b) =>
        a.sort_order - b.sort_order ||
        a.full_name.localeCompare(b.full_name, 'ru'),
    )
    .map((row) => ({
      ...mapEmployee(row),
      isActive: row.is_active,
      sortOrder: row.sort_order,
      receivedCount: received.get(row.id) ?? 0,
      givenCount: given.get(row.id) ?? 0,
      uniqueSenders: senders.get(row.id)?.size ?? 0,
    }));
}

function computeAdminThanks(
  thanks: ThanksRow[],
  employees: EmployeeRow[],
): AdminThanks[] {
  const names = new Map(employees.map((row) => [row.id, row.full_name]));
  return thanks
    .slice()
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .map((row) => ({
      id: row.id,
      fromId: row.from_id,
      fromName: names.get(row.from_id) ?? 'Коллега',
      toId: row.to_id,
      toName: names.get(row.to_id) ?? 'Коллега',
      message: row.message,
      category: row.category as CategoryId,
      isAnonymous: row.is_anonymous,
      isRevealed: false,
      isHidden: row.is_hidden,
      createdAt: row.created_at,
    }));
}

export const supabaseApi: AppApi = {
  mode: 'supabase',

  async getPublicBootstrap(): Promise<PublicBootstrap> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_public_bootstrap');
    if (error) fail(error, 'Не удалось загрузить данные игры.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as PublicBootstrap;
  },

  async getState(employeeId: string): Promise<AppState> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_app_state', {
      p_employee_id: employeeId,
    });
    if (error) fail(error, 'Не удалось загрузить ёлку.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as AppState;
  },

  async getWall(employeeId: string, params: WallParams = {}): Promise<WallResult> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_wall', {
      p_employee_id: employeeId,
      p_limit: params.limit ?? 20,
      p_offset: params.offset ?? 0,
      p_category: params.category ?? null,
      p_search: params.search?.trim() || null,
    });
    if (error) fail(error, 'Не удалось загрузить стену.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as WallResult;
  },

  async getProfile(employeeId: string, viewerId: string): Promise<ProfileData> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('get_profile', {
      p_employee_id: employeeId,
      p_viewer_id: viewerId,
    });
    if (error) fail(error, 'Не удалось загрузить профиль.');
    if (!data) throw new Error('Профиль не найден.');
    return data as ProfileData;
  },

  async giveThanks(
    employeeId: string,
    input: GiveThanksInput,
  ): Promise<GiveThanksResult> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('give_thanks', {
      p_employee_id: employeeId,
      p_to_id: input.toId,
      p_message: input.message,
      p_category: input.category,
      p_is_anonymous: input.isAnonymous,
    });
    if (error) fail(error, 'Не удалось отправить спасибо.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as GiveThanksResult;
  },

  async updateMyProfile(
    employeeId: string,
    input: UpdateProfileInput,
  ): Promise<PublicEmployee> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('update_my_profile', {
      p_employee_id: employeeId,
      p_position: input.position,
      p_about: input.about,
    });
    if (error) fail(error, 'Не удалось обновить профиль.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as PublicEmployee;
  },

  async registerEmployee(
    input: RegisterEmployeeInput,
  ): Promise<PublicEmployee> {
    const client = requireSupabase();
    const { data, error } = await client.rpc('register_employee', {
      p_full_name: input.fullName,
      p_position: input.position,
      p_about: input.about,
    });
    if (error) fail(error, 'Не удалось создать профиль.');
    if (!data) throw new Error('Пустой ответ сервера.');
    return data as PublicEmployee;
  },

  admin: {
    async signIn(email: string, password: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.auth.signInWithPassword({ email, password });
      if (error) fail(error, 'Не удалось войти.');
    },

    async signOut(): Promise<void> {
      const client = requireSupabase();
      await client.auth.signOut();
    },

    async getSession(): Promise<AdminSession | null> {
      const client = requireSupabase();
      const { data, error } = await client.auth.getSession();
      if (error) return null;
      const email = data.session?.user.email;
      return email ? { email } : null;
    },

    async checkAccess(): Promise<boolean> {
      const client = requireSupabase();
      const { data, error } = await client.rpc('is_admin');
      if (error) return false;
      return Boolean(data);
    },

    async getData(): Promise<AdminData> {
      const client = requireSupabase();
      const [employeesResult, thanksResult, settingsResult] = await Promise.all([
        client.from('employees').select('*').order('sort_order', { ascending: true }),
        client
          .from('thanks')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(2000),
        client.from('settings').select('*').eq('id', 1).single(),
      ]);
      if (employeesResult.error) {
        fail(employeesResult.error, 'Не удалось загрузить сотрудников.');
      }
      if (thanksResult.error) {
        fail(thanksResult.error, 'Не удалось загрузить благодарности.');
      }
      if (settingsResult.error) {
        fail(settingsResult.error, 'Не удалось загрузить настройки.');
      }
      const employees = (employeesResult.data ?? []) as EmployeeRow[];
      const thanks = (thanksResult.data ?? []) as ThanksRow[];
      const settingsRow = settingsResult.data as SettingsRow | null;
      if (!settingsRow) {
        throw new Error('Настройки не найдены. Выполните schema.sql в Supabase.');
      }
      return {
        employees: computeAdminEmployees(employees, thanks),
        thanks: computeAdminThanks(thanks, employees),
        settings: mapSettings(settingsRow),
      };
    },

    async createEmployee(input: EmployeeInput): Promise<AdminEmployee> {
      const client = requireSupabase();
      const { data, error } = await client
        .from('employees')
        .insert({
          full_name: input.fullName.trim(),
          position: input.position.trim(),
          about: input.about.trim(),
          photo_url: input.photoUrl,
          is_active: input.isActive,
          sort_order: input.sortOrder,
        })
        .select('*')
        .single();
      if (error) fail(error, 'Не удалось добавить сотрудника.');
      const row = data as EmployeeRow;
      return {
        ...mapEmployee(row),
        isActive: row.is_active,
        sortOrder: row.sort_order,
        receivedCount: 0,
        givenCount: 0,
        uniqueSenders: 0,
      };
    },

    async updateEmployee(
      id: string,
      input: EmployeeInput,
    ): Promise<AdminEmployee> {
      const client = requireSupabase();
      const { data, error } = await client
        .from('employees')
        .update({
          full_name: input.fullName.trim(),
          position: input.position.trim(),
          about: input.about.trim(),
          photo_url: input.photoUrl,
          is_active: input.isActive,
          sort_order: input.sortOrder,
        })
        .eq('id', id)
        .select('*')
        .single();
      if (error) fail(error, 'Не удалось сохранить сотрудника.');
      const row = data as EmployeeRow;
      return {
        ...mapEmployee(row),
        isActive: row.is_active,
        sortOrder: row.sort_order,
        receivedCount: 0,
        givenCount: 0,
        uniqueSenders: 0,
      };
    },

    async deleteEmployee(id: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.from('employees').delete().eq('id', id);
      if (error) fail(error, 'Не удалось удалить сотрудника.');
    },

    async uploadPhoto(employeeId: string, file: File): Promise<string> {
      const client = requireSupabase();
      const blob = await compressImage(file, {
        maxSize: 640,
        quality: 0.82,
      });
      const path = `${employeeId}/${Date.now()}.jpg`;
      const { error } = await client.storage.from('avatars').upload(path, blob, {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
        upsert: true,
      });
      if (error) fail(error, 'Не удалось загрузить фото.');
      const { data } = client.storage.from('avatars').getPublicUrl(path);
      return data.publicUrl;
    },

    async bulkCreateEmployees(inputs: BulkEmployeeInput[]): Promise<number> {
      const client = requireSupabase();
      if (inputs.length === 0) return 0;

      const [lastResult, existingResult] = await Promise.all([
        client
          .from('employees')
          .select('sort_order')
          .order('sort_order', { ascending: false })
          .limit(1),
        client.from('employees').select('full_name'),
      ]);
      if (lastResult.error) {
        fail(lastResult.error, 'Не удалось подготовить импорт.');
      }
      if (existingResult.error) {
        fail(existingResult.error, 'Не удалось проверить существующих сотрудников.');
      }

      const existing = new Set(
        ((existingResult.data ?? []) as Array<{ full_name: string }>).map((row) =>
          row.full_name.trim().toLocaleLowerCase('ru'),
        ),
      );
      let order =
        ((lastResult.data as Array<{ sort_order: number }> | null)?.[0]?.sort_order ??
          0) + 1;

      const seen = new Set<string>();
      const rows = inputs
        .filter((input) => input.fullName.trim().length >= 2)
        .filter((input) => {
          const key = input.fullName.trim().toLocaleLowerCase('ru');
          if (existing.has(key) || seen.has(key)) return false;
          seen.add(key);
          return true;
        })
        .map((input) => ({
          full_name: input.fullName.trim(),
          position: input.position.trim(),
          about: input.about.trim(),
          photo_url: null,
          is_active: true,
          sort_order: order++,
        }));
      if (rows.length === 0) return 0;
      const { data, error } = await client
        .from('employees')
        .insert(rows)
        .select('id');
      if (error) fail(error, 'Не удалось импортировать сотрудников.');
      return (data as Array<{ id: string }> | null)?.length ?? 0;
    },

    async setThanksHidden(id: string, hidden: boolean): Promise<void> {
      const client = requireSupabase();
      const { error } = await client
        .from('thanks')
        .update({ is_hidden: hidden })
        .eq('id', id);
      if (error) fail(error, 'Не удалось изменить видимость.');
    },

    async deleteThanks(id: string): Promise<void> {
      const client = requireSupabase();
      const { error } = await client.from('thanks').delete().eq('id', id);
      if (error) fail(error, 'Не удалось удалить благодарность.');
    },

    async updateSettings(settings: Settings): Promise<Settings> {
      const client = requireSupabase();
      const { data, error } = await client
        .from('settings')
        .update(settingsPayload(settings))
        .eq('id', 1)
        .select('*')
        .single();
      if (error) fail(error, 'Не удалось сохранить настройки.');
      return mapSettings(data as SettingsRow);
    },

    async resetDemo(): Promise<void> {
      throw new Error('Сброс демо-данных доступен только в демо-режиме.');
    },
  },
};
