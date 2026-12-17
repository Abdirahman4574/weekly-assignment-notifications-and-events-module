export interface UserProfile {
  displayName?: string;
  bio?: string;
  location?: string;
  avatarUrl?: string;
}

export interface AuthUser {
  id: string;
  email: string;
  profile: UserProfile;
  skills: string[];
  createdAt?: string;
  updatedAt?: string;
}

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials extends LoginCredentials {
  displayName?: string;
}

export interface AuthResponse {
  accessToken: string;
  user: AuthUser | Record<string, unknown>;
}

export function normaliseUser(value: AuthUser | Record<string, unknown>): AuthUser {
  const raw = value as Record<string, unknown>;
  const rawProfile = raw.profile && typeof raw.profile === 'object'
    ? raw.profile as Record<string, unknown>
    : {};

  return {
    id: String(raw.id ?? raw._id ?? ''),
    email: String(raw.email ?? ''),
    profile: {
      displayName: typeof rawProfile.displayName === 'string' ? rawProfile.displayName : '',
      bio: typeof rawProfile.bio === 'string' ? rawProfile.bio : '',
      location: typeof rawProfile.location === 'string' ? rawProfile.location : '',
      avatarUrl: typeof rawProfile.avatarUrl === 'string' ? rawProfile.avatarUrl : '',
    },
    skills: Array.isArray(raw.skills)
      ? raw.skills.filter((skill): skill is string => typeof skill === 'string')
      : [],
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : undefined,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : undefined,
  };
}
