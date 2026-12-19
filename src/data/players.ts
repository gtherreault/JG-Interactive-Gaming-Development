import {
  BotSkillLevel,
  Language,
  Player,
  PlayerGender,
  SavedCustomPlayer,
} from '../types/canasta';

export type SkillAvatarId =
  | 'expert_male'
  | 'inter_male'
  | 'beg_male'
  | 'expert_female'
  | 'inter_female'
  | 'beg_female';

/** Backwards-compatible alias */
export type DefaultPlayerId = SkillAvatarId;

export interface PlayerRosterEntry {
  id: string;
  name: string;
  gender: PlayerGender;
  skillLevel: BotSkillLevel;
  defaultAvatarId: SkillAvatarId;
  monogramBg: string;
  isCustom?: boolean;
  isHumanProfile?: boolean;
}

export interface DefaultPlayerProfile extends PlayerRosterEntry {
  slotIndex: number;
  defaultAvatarId: SkillAvatarId;
}

const LEGACY_AVATAR_MAP: Record<string, SkillAvatarId> = {
  alain: 'expert_male',
  gilles: 'inter_male',
  gerald: 'beg_male',
  johanne: 'expert_female',
  moorea: 'inter_female',
  nicole: 'beg_female',
  expert_male: 'expert_male',
  inter_male: 'inter_male',
  beg_male: 'beg_male',
  expert_female: 'expert_female',
  inter_female: 'inter_female',
  beg_female: 'beg_female',
};

export function normalizeSkillAvatarId(
  rawId?: string | null,
  gender: PlayerGender = 'male',
  skillLevel: BotSkillLevel = 'intermediate'
): SkillAvatarId {
  if (rawId) {
    const mapped = LEGACY_AVATAR_MAP[rawId.trim().toLowerCase()];
    if (mapped) return mapped;
  }
  return getSkillAvatarId(gender, skillLevel);
}

export function getSkillAvatarId(
  gender: PlayerGender,
  skillLevel: BotSkillLevel
): SkillAvatarId {
  if (gender === 'female') {
    if (skillLevel === 'expert') return 'expert_female';
    if (skillLevel === 'beginner') return 'beg_female';
    return 'inter_female';
  }
  if (skillLevel === 'expert') return 'expert_male';
  if (skillLevel === 'beginner') return 'beg_male';
  return 'inter_male';
}

const SLOT_TEMPLATES: readonly {
  slotIndex: number;
  gender: PlayerGender;
  skillLevel: BotSkillLevel;
  defaultAvatarId: SkillAvatarId;
  monogramBg: string;
}[] = [
  {
    slotIndex: 0,
    gender: 'male',
    skillLevel: 'expert',
    defaultAvatarId: 'expert_male',
    monogramBg: 'from-emerald-700 to-slate-900',
  },
  {
    slotIndex: 1,
    gender: 'male',
    skillLevel: 'intermediate',
    defaultAvatarId: 'inter_male',
    monogramBg: 'from-sky-700 to-indigo-900',
  },
  {
    slotIndex: 2,
    gender: 'male',
    skillLevel: 'beginner',
    defaultAvatarId: 'beg_male',
    monogramBg: 'from-blue-700 to-slate-900',
  },
  {
    slotIndex: 3,
    gender: 'female',
    skillLevel: 'expert',
    defaultAvatarId: 'expert_female',
    monogramBg: 'from-teal-600 to-emerald-900',
  },
  {
    slotIndex: 4,
    gender: 'female',
    skillLevel: 'intermediate',
    defaultAvatarId: 'inter_female',
    monogramBg: 'from-rose-700 to-amber-900',
  },
  {
    slotIndex: 5,
    gender: 'female',
    skillLevel: 'beginner',
    defaultAvatarId: 'beg_female',
    monogramBg: 'from-pink-700 to-purple-950',
  },
];

const LANGUAGE_ROSTER_NAMES: Record<Language, readonly [string, string, string, string, string, string]> = {
  // Slot order: [M-Expert, M-Intermediate, M-Beginner, F-Expert, F-Intermediate, F-Beginner]
  fr: ['Alain', 'Gilles', 'Gerald', 'Johanne', 'Moorea', 'Nicole'],
  en: ['Alex', 'George', 'David', 'Claire', 'Maya', 'Sophie'],
  es: ['Alejandro', 'Carlos', 'Mateo', 'Elena', 'Sofia', 'Lucia'],
  de: ['Lukas', 'Thomas', 'Jonas', 'Clara', 'Hannah', 'Emma'],
  it: ['Alessandro', 'Marco', 'Luca', 'Giulia', 'Chiara', 'Martina'],
};

function buildProfilesForLanguage(lang: Language): readonly DefaultPlayerProfile[] {
  const names = LANGUAGE_ROSTER_NAMES[lang];
  return SLOT_TEMPLATES.map((tpl, idx) => ({
    id: tpl.defaultAvatarId,
    slotIndex: tpl.slotIndex,
    name: names[idx],
    gender: tpl.gender,
    skillLevel: tpl.skillLevel,
    defaultAvatarId: tpl.defaultAvatarId,
    monogramBg: tpl.monogramBg,
  }));
}

export const FRENCH_DEFAULT_PROFILES: readonly DefaultPlayerProfile[] = buildProfilesForLanguage('fr');
export const ENGLISH_DEFAULT_PROFILES: readonly DefaultPlayerProfile[] = buildProfilesForLanguage('en');

export const PROFILES_BY_LANGUAGE: Record<Language, readonly DefaultPlayerProfile[]> = {
  en: ENGLISH_DEFAULT_PROFILES,
  fr: FRENCH_DEFAULT_PROFILES,
  es: buildProfilesForLanguage('es'),
  de: buildProfilesForLanguage('de'),
  it: buildProfilesForLanguage('it'),
};

/** Backwards-compatible export referencing the French classic roster */
export const DEFAULT_PLAYER_PROFILES = FRENCH_DEFAULT_PROFILES;

const ALL_BUILTIN_PROFILES: readonly DefaultPlayerProfile[] = [
  ...PROFILES_BY_LANGUAGE.fr,
  ...PROFILES_BY_LANGUAGE.en,
  ...PROFILES_BY_LANGUAGE.es,
  ...PROFILES_BY_LANGUAGE.de,
  ...PROFILES_BY_LANGUAGE.it,
];

export function getDefaultProfilesForLanguage(lang: Language): readonly DefaultPlayerProfile[] {
  return PROFILES_BY_LANGUAGE[lang] ?? ENGLISH_DEFAULT_PROFILES;
}

export function mapBuiltinNameToLanguage(name: string, targetLang: Language): string {
  const norm = name.trim().toLowerCase();
  const match = ALL_BUILTIN_PROFILES.find((p) => p.name.toLowerCase() === norm);
  if (!match) return name;
  return getDefaultProfilesForLanguage(targetLang)[match.slotIndex]?.name ?? name;
}

export function getDefaultProfileByName(
  name?: string | null,
  customPlayers: readonly SavedCustomPlayer[] = []
): PlayerRosterEntry | undefined {
  if (!name) return undefined;
  const norm = name.trim().toLowerCase();
  const customMatch = customPlayers.find((p) => p.name.trim().toLowerCase() === norm);
  if (customMatch) {
    const skill: BotSkillLevel = customMatch.skillLevel ?? 'intermediate';
    return {
      id: customMatch.id,
      name: customMatch.name,
      gender: customMatch.gender,
      skillLevel: skill,
      defaultAvatarId: normalizeSkillAvatarId(customMatch.defaultAvatarId, customMatch.gender, skill),
      monogramBg:
        customMatch.gender === 'female'
          ? 'from-pink-600 to-rose-900'
          : 'from-sky-700 to-indigo-900',
      isCustom: true,
      isHumanProfile: Boolean(customMatch.isHumanProfile),
    };
  }
  return ALL_BUILTIN_PROFILES.find(
    (p) => p.name.toLowerCase() === norm || p.id === norm
  );
}

export function getDefaultProfileById(id?: string | null): DefaultPlayerProfile | undefined {
  if (!id) return undefined;
  const normalized = LEGACY_AVATAR_MAP[id.trim().toLowerCase()];
  if (!normalized) return undefined;
  return FRENCH_DEFAULT_PROFILES.find((p) => p.defaultAvatarId === normalized);
}

export function getCombinedPlayerRoster(
  lang: Language,
  customPlayers: readonly SavedCustomPlayer[] = []
): PlayerRosterEntry[] {
  const defaults = getDefaultProfilesForLanguage(lang);
  const customEntries: PlayerRosterEntry[] = customPlayers.map((cp) => {
    const skill: BotSkillLevel = cp.skillLevel ?? 'intermediate';
    return {
      id: cp.id,
      name: cp.name,
      gender: cp.gender,
      skillLevel: skill,
      defaultAvatarId: normalizeSkillAvatarId(cp.defaultAvatarId, cp.gender, skill),
      monogramBg:
        cp.gender === 'female'
          ? 'from-pink-600 to-rose-900'
          : 'from-sky-700 to-indigo-900',
      isCustom: true,
      isHumanProfile: Boolean(cp.isHumanProfile),
    };
  });
  // Place Human-tagged players at the very top of the roster, followed by custom AI bots, then defaults
  customEntries.sort((a, b) => (a.isHumanProfile === b.isHumanProfile ? 0 : a.isHumanProfile ? -1 : 1));
  const seen = new Set(customEntries.map((c) => c.name.trim().toLowerCase()));
  const filteredDefaults = defaults.filter((d) => !seen.has(d.name.toLowerCase()));
  return [...customEntries, ...filteredDefaults];
}

export function resolvePlayerGender(
  playerOrName?: Pick<Player, 'name' | 'gender'> | string | null,
  customPlayers: readonly SavedCustomPlayer[] = []
): PlayerGender {
  if (!playerOrName) return 'male';
  if (typeof playerOrName === 'string') {
    return getDefaultProfileByName(playerOrName, customPlayers)?.gender ?? 'male';
  }
  if (playerOrName.gender) return playerOrName.gender;
  return getDefaultProfileByName(playerOrName.name, customPlayers)?.gender ?? 'male';
}

export function resolvePlayerSkill(
  playerOrName?: Pick<Player, 'name' | 'skillLevel'> | string | null,
  customPlayers: readonly SavedCustomPlayer[] = []
): BotSkillLevel {
  if (!playerOrName) return 'intermediate';
  if (typeof playerOrName === 'string') {
    return getDefaultProfileByName(playerOrName, customPlayers)?.skillLevel ?? 'intermediate';
  }
  if (playerOrName.skillLevel) return playerOrName.skillLevel;
  return getDefaultProfileByName(playerOrName.name, customPlayers)?.skillLevel ?? 'intermediate';
}

/**
 * Consistent player name color coding requested by the user:
 * - Green for the current player (active turn player during gameplay, or your own selected player on setup)
 * - Pink for female players
 * - Blue for male players
 */
export function getPlayerNameColorClass(
  gender?: PlayerGender,
  isCurrentPlayer = false
): string {
  if (isCurrentPlayer) return 'text-emerald-400';
  return gender === 'female' ? 'text-pink-400' : 'text-sky-400';
}

export function getPlayerNameColorOnLightClass(
  gender?: PlayerGender,
  isCurrentPlayer = false
): string {
  if (isCurrentPlayer) return 'text-emerald-800';
  return gender === 'female' ? 'text-pink-800' : 'text-blue-800';
}

export function getSkillBadgeClasses(skill: BotSkillLevel): string {
  if (skill === 'expert') {
    return 'bg-amber-500/20 text-amber-200 border-amber-400/45';
  }
  if (skill === 'intermediate') {
    return 'bg-sky-500/20 text-sky-200 border-sky-400/40';
  }
  return 'bg-slate-700/70 text-slate-200 border-slate-500/45';
}

export function getSkillBadgeOnLightClasses(skill: BotSkillLevel): string {
  if (skill === 'expert') {
    return 'bg-amber-700/15 text-amber-950 border-amber-700/40';
  }
  if (skill === 'intermediate') {
    return 'bg-sky-700/15 text-sky-950 border-sky-700/35';
  }
  return 'bg-slate-900/10 text-slate-800 border-slate-700/30';
}

export interface GenderPronouns {
  pos: 'his' | 'her';
  subj: 'he' | 'she';
  obj: 'him' | 'her';
  frSubj: 'il' | 'elle';
  frSubjCap: 'Il' | 'Elle';
  frE: '' | 'e';
}

export function getPronouns(gender?: PlayerGender): GenderPronouns {
  if (gender === 'female') {
    return {
      pos: 'her',
      subj: 'she',
      obj: 'her',
      frSubj: 'elle',
      frSubjCap: 'Elle',
      frE: 'e',
    };
  }
  return {
    pos: 'his',
    subj: 'he',
    obj: 'him',
    frSubj: 'il',
    frSubjCap: 'Il',
    frE: '',
  };
}

export const STORAGE_PLAYER_PHOTOS_KEY = 'canasta_iphone_player_photos_v1';
export const STORAGE_CUSTOM_PLAYERS_KEY = 'canasta_iphone_custom_players_v1';

export function loadSavedCustomPlayers(): SavedCustomPlayer[] {
  try {
    const raw = localStorage.getItem(STORAGE_CUSTOM_PLAYERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const out: SavedCustomPlayer[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const obj = item as Partial<SavedCustomPlayer>;
      const name = typeof obj.name === 'string' ? obj.name.trim().slice(0, 18) : '';
      if (!name) continue;
      const key = name.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      const gender: PlayerGender = obj.gender === 'female' ? 'female' : 'male';
      const skillLevel: BotSkillLevel =
        obj.skillLevel === 'beginner' || obj.skillLevel === 'expert'
          ? obj.skillLevel
          : 'intermediate';
      const defaultAvatarId = normalizeSkillAvatarId(obj.defaultAvatarId, gender, skillLevel);
      out.push({
        id: typeof obj.id === 'string' && obj.id ? obj.id : `cp_${key}`,
        name,
        gender,
        skillLevel,
        defaultAvatarId,
        isHumanProfile: obj.isHumanProfile === true,
      });
    }
    return out;
  } catch {
    return [];
  }
}

export function saveCustomPlayers(players: SavedCustomPlayer[]): void {
  try {
    localStorage.setItem(STORAGE_CUSTOM_PLAYERS_KEY, JSON.stringify(players));
  } catch {
    // ignore quota errors
  }
}

export function normalizePlayerPhotoKey(name: string): string {
  return name.trim().toLowerCase();
}

export function loadSavedPlayerPhotos(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_PLAYER_PHOTOS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && v.startsWith('data:image/')) {
        clean[normalizePlayerPhotoKey(k)] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function getDefaultAvatarIdForPlayer(
  name?: string | null,
  gender?: PlayerGender,
  customPlayers: readonly SavedCustomPlayer[] = [],
  skillLevel: BotSkillLevel = 'intermediate'
): SkillAvatarId {
  const prof = getDefaultProfileByName(name, customPlayers);
  if (prof) return prof.defaultAvatarId;
  return getSkillAvatarId(gender === 'female' ? 'female' : 'male', skillLevel);
}

export function savePlayerPhotos(photos: Record<string, string>): boolean {
  try {
    localStorage.setItem(STORAGE_PLAYER_PHOTOS_KEY, JSON.stringify(photos));
    return true;
  } catch {
    return false;
  }
}

export function getSavedPhotoForName(
  photos: Record<string, string>,
  name?: string | null
): string | undefined {
  if (!name) return undefined;
  return photos[normalizePlayerPhotoKey(name)];
}
