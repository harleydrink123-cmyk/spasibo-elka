export type CategoryId =
  | 'help'
  | 'support'
  | 'idea'
  | 'mentorship'
  | 'mood'
  | 'other';

export type EventPhase = 'upcoming' | 'active' | 'finished' | 'finale';

export type ApiMode = 'demo' | 'supabase';

export interface Category {
  id: CategoryId;
  label: string;
  description: string;
  color: string;
}

export interface PublicEmployee {
  id: string;
  fullName: string;
  position: string;
  about: string;
  photoUrl: string | null;
}

export interface Employee extends PublicEmployee {
  isActive: boolean;
  sortOrder: number;
  receivedCount?: number | null;
}

export interface Settings {
  eventTitle: string;
  eventTagline: string;
  eventStart: string;
  eventEnd: string;
  finaleAt: string;
  goal: number;
  maxThanksPerUser: number;
  maxThanksPerRecipient: number;
  allowAnonymous: boolean;
  finaleMode: boolean;
  revealAnonymous: boolean;
}

export interface Thanks {
  id: string;
  fromId: string | null;
  fromName: string | null;
  toId: string;
  toName: string;
  message: string;
  category: CategoryId;
  isAnonymous: boolean;
  isRevealed?: boolean;
  isHidden?: boolean;
  createdAt: string;
}

export interface RatingEntry {
  id: string;
  fullName: string;
  position: string;
  photoUrl: string | null;
  receivedCount: number;
  uniqueSenders: number;
  rank: number;
}

export interface PodiumEntry {
  id: string;
  fullName: string;
  position: string;
  photoUrl: string | null;
  receivedCount: number;
  rank: number;
}

export interface MyStats {
  receivedCount: number;
  givenCount: number;
  remaining: number;
  rank: number | null;
  uniqueSenders: number;
  givenTo: Record<string, number>;
}

export interface AppState {
  me: PublicEmployee;
  employees: Employee[];
  recentThanks: Thanks[];
  treeThanks: Thanks[];
  totalThanks: number;
  totalEmployees: number;
  activeEmployees: number;
  goal: number;
  settings: Settings;
  myStats: MyStats;
  top: PodiumEntry[] | null;
  rating: RatingEntry[] | null;
  categories: Record<CategoryId, number>;
  phase: EventPhase;
  serverNow: string;
}

export interface PublicBootstrap {
  settings: Settings;
  employees: PublicEmployee[];
  totalThanks: number;
  totalEmployees: number;
  phase: EventPhase;
  serverNow: string;
}

export interface WallParams {
  limit?: number;
  offset?: number;
  category?: CategoryId | null;
  search?: string;
}

export interface WallResult {
  items: Thanks[];
  total: number;
  hasMore: boolean;
}

export interface ProfileData {
  employee: PublicEmployee & { isActive: boolean };
  receivedThanks: Thanks[];
  givenThanks: Thanks[];
  receivedCount: number | null;
  uniqueSenders: number | null;
  rank: number | null;
  categoryCounts: Record<CategoryId, number>;
  remaining: number | null;
  isSelf: boolean;
}

export interface GiveThanksInput {
  toId: string;
  message: string;
  category: CategoryId;
  isAnonymous: boolean;
}

export interface GiveThanksResult {
  thanksId: string;
  remaining: number;
  totalThanks: number;
  recipientId: string;
  recipientName: string;
}

export interface UpdateProfileInput {
  position: string;
  about: string;
}

export interface RegisterEmployeeInput {
  fullName: string;
  position: string;
  about: string;
}

export interface AdminEmployee extends PublicEmployee {
  isActive: boolean;
  sortOrder: number;
  receivedCount: number;
  givenCount: number;
  uniqueSenders: number;
}

export interface AdminThanks extends Thanks {
  fromId: string;
  fromName: string;
  isHidden: boolean;
}

export interface AdminData {
  employees: AdminEmployee[];
  thanks: AdminThanks[];
  settings: Settings;
}

export interface AdminSession {
  email: string;
}

export interface EmployeeInput {
  fullName: string;
  position: string;
  about: string;
  isActive: boolean;
  sortOrder: number;
  photoUrl: string | null;
}

export interface BulkEmployeeInput {
  fullName: string;
  position: string;
  about: string;
}

export interface AdminApi {
  signIn(email: string, password: string): Promise<void>;
  signOut(): Promise<void>;
  getSession(): Promise<AdminSession | null>;
  checkAccess(): Promise<boolean>;
  getData(): Promise<AdminData>;
  createEmployee(input: EmployeeInput): Promise<AdminEmployee>;
  updateEmployee(id: string, input: EmployeeInput): Promise<AdminEmployee>;
  deleteEmployee(id: string): Promise<void>;
  uploadPhoto(employeeId: string, file: File): Promise<string>;
  bulkCreateEmployees(inputs: BulkEmployeeInput[]): Promise<number>;
  setThanksHidden(id: string, hidden: boolean): Promise<void>;
  deleteThanks(id: string): Promise<void>;
  updateSettings(settings: Settings): Promise<Settings>;
  resetDemo(): Promise<void>;
}

export interface AppApi {
  mode: ApiMode;
  getPublicBootstrap(): Promise<PublicBootstrap>;
  getState(employeeId: string): Promise<AppState>;
  getWall(employeeId: string, params?: WallParams): Promise<WallResult>;
  getProfile(employeeId: string, viewerId: string): Promise<ProfileData>;
  giveThanks(employeeId: string, input: GiveThanksInput): Promise<GiveThanksResult>;
  updateMyProfile(
    employeeId: string,
    input: UpdateProfileInput,
  ): Promise<PublicEmployee>;
  registerEmployee(input: RegisterEmployeeInput): Promise<PublicEmployee>;
  admin: AdminApi;
}
