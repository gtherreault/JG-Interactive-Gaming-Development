import React, { useState } from 'react';
import { Bot, Camera, Check, Plus, RotateCcw, Trash2, User, UserPlus, X } from 'lucide-react';
import { BotSkillLevel, Language, PlayerGender, SavedCustomPlayer } from '../types/canasta';
import {
  SkillAvatarId,
  getCombinedPlayerRoster,
  getDefaultAvatarIdForPlayer,
  getDefaultProfileByName,
  getPlayerNameColorClass,
  getSavedPhotoForName,
  getSkillAvatarId,
  getSkillBadgeClasses,
} from '../data/players';
import { COPY } from '../i18n/translations';
import { PlayerAvatar } from './PlayerAvatar';

interface AvatarPhotosModalProps {
  open: boolean;
  lang: Language;
  humanName: string;
  humanGender: PlayerGender;
  customPlayers: SavedCustomPlayer[];
  savedPlayerPhotos: Record<string, string>;
  onAddCustomPlayer: (
    name: string,
    gender: PlayerGender,
    defaultAvatarId: SkillAvatarId,
    skillLevel: BotSkillLevel,
    isHumanProfile: boolean
  ) => boolean;
  onToggleCustomPlayerHuman: (id: string) => void;
  onSelectHumanPlayer: (name: string) => void;
  onDeleteCustomPlayer: (id: string) => void;
  onUploadPhoto: (playerName: string, e: React.ChangeEvent<HTMLInputElement>) => void;
  onResetToDefault: (playerName: string) => void;
  onClose: () => void;
}

const SKILL_OPTIONS: readonly BotSkillLevel[] = ['beginner', 'intermediate', 'expert'];

export const AvatarPhotosModal: React.FC<AvatarPhotosModalProps> = ({
  open,
  lang,
  humanName,
  humanGender,
  customPlayers,
  savedPlayerPhotos,
  onAddCustomPlayer,
  onToggleCustomPlayerHuman,
  onSelectHumanPlayer,
  onDeleteCustomPlayer,
  onUploadPhoto,
  onResetToDefault,
  onClose,
}) => {
  const [newName, setNewName] = useState('');
  const [newGender, setNewGender] = useState<PlayerGender>('male');
  const [newSkill, setNewSkill] = useState<BotSkillLevel>('intermediate');
  const [newIsHuman, setNewIsHuman] = useState<boolean>(true);
  const [formError, setFormError] = useState<string | null>(null);

  if (!open) return null;
  const t = COPY[lang];
  const fr = lang === 'fr';

  const getSkillLabel = (skill: BotSkillLevel) =>
    skill === 'expert'
      ? t.skillExpert
      : skill === 'intermediate'
        ? t.skillIntermediate
        : t.skillBeginner;

  const getRoleLabel = (skill: BotSkillLevel) =>
    skill === 'expert'
      ? t.roleExpert
      : skill === 'intermediate'
        ? t.roleIntermediate
        : t.roleBeginner;

  const roster = getCombinedPlayerRoster(lang, customPlayers);
  const trimmedHuman = humanName.trim();
  const isUnsavedCustomHuman =
    trimmedHuman.length > 0 && !getDefaultProfileByName(trimmedHuman, customPlayers);

  const playerEntries: Array<{
    key: string;
    id: string;
    name: string;
    gender: PlayerGender;
    skillLevel: BotSkillLevel;
    defaultAvatarId: SkillAvatarId;
    isActivePlayer: boolean;
    isHumanProfile: boolean;
    isCustom: boolean;
  }> = [
    ...(isUnsavedCustomHuman
      ? [
          {
            key: `unsaved_${trimmedHuman.toLowerCase()}`,
            id: `unsaved_${trimmedHuman.toLowerCase()}`,
            name: trimmedHuman,
            gender: humanGender,
            skillLevel: 'intermediate' as BotSkillLevel,
            defaultAvatarId: getDefaultAvatarIdForPlayer(trimmedHuman, humanGender, customPlayers),
            isActivePlayer: true,
            isHumanProfile: true,
            isCustom: false,
          },
        ]
      : []),
    ...roster.map((entry) => ({
      key: `${entry.isCustom ? 'cp' : 'def'}_${entry.name.toLowerCase()}`,
      id: entry.id,
      name: entry.name,
      gender: entry.gender,
      skillLevel: entry.skillLevel,
      defaultAvatarId: entry.defaultAvatarId,
      isActivePlayer: trimmedHuman.toLowerCase() === entry.name.toLowerCase(),
      isHumanProfile: Boolean(entry.isHumanProfile),
      isCustom: Boolean(entry.isCustom),
    })),
  ];

  const previewAvatarId = getSkillAvatarId(newGender, newSkill);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newName.trim();
    if (!cleaned) {
      setFormError(fr ? 'Entrez un nom de joueur.' : 'Please enter a player name.');
      return;
    }
    const ok = onAddCustomPlayer(cleaned, newGender, previewAvatarId, newSkill, newIsHuman);
    if (!ok) {
      setFormError(
        fr ? 'Ce nom existe déjà dans la liste.' : 'That player name already exists.'
      );
      return;
    }
    setFormError(null);
    setNewName('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] rounded-2xl bg-slate-900 border border-emerald-400/35 shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 border-b border-white/10 flex items-center justify-between gap-2 bg-slate-950/60">
          <div>
            <h2 className="text-base font-extrabold text-white flex items-center gap-2">
              <Camera className="w-4 h-4 text-amber-300" />
              {t.customPlayersPhotos}
            </h2>
            <p className="text-[11px] text-slate-300 mt-0.5">
              {fr
                ? "Créez vos propres joueurs (niveau IA & photo personnelle). Chaque photo reste enregistrée jusqu'à modification."
                : 'Create saved custom players with an AI skill level and upload an individual photo for any player.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 flex items-center justify-center cursor-pointer shrink-0"
            aria-label={t.closeLabel}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 sm:p-4 overflow-y-auto space-y-4">
          {/* Add New Custom Player Form */}
          <form
            onSubmit={handleCreateSubmit}
            className="rounded-xl bg-slate-950/80 border border-emerald-400/30 p-3 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-emerald-300 flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5" />
                {t.createCustomPlayer}
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                {/* Tag as Human Player vs AI Bot */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-900 border border-white/10 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setNewIsHuman(true)}
                    className={`px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
                      newIsHuman
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <User className="w-3 h-3" />
                    {fr ? 'Humain' : 'Human'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewIsHuman(false)}
                    className={`px-2 py-0.5 rounded-md flex items-center gap-1 cursor-pointer transition-colors ${
                      !newIsHuman
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Bot className="w-3 h-3" />
                    {fr ? 'Bot IA' : 'AI Bot'}
                  </button>
                </div>

                {/* Gender toggle */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-900 border border-white/10 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setNewGender('male')}
                    className={`px-2 py-0.5 rounded-md cursor-pointer ${
                      newGender === 'male'
                        ? 'bg-sky-500 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.male}
                  </button>
                  <button
                    type="button"
                    onClick={() => setNewGender('female')}
                    className={`px-2 py-0.5 rounded-md cursor-pointer ${
                      newGender === 'female'
                        ? 'bg-pink-400 text-slate-950'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.female}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <PlayerAvatar
                  name={newName || 'New'}
                  gender={newGender}
                  skillLevel={newSkill}
                  avatarId={previewAvatarId}
                  size="md"
                />
                <input
                  type="text"
                  maxLength={18}
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder={t.enterYourName}
                  className="flex-1 min-w-0 min-h-[38px] px-3 rounded-lg bg-slate-900 border border-white/15 focus:border-emerald-400 focus:outline-none text-sm font-bold text-white placeholder:text-slate-500"
                />
              </div>

              <button
                type="submit"
                className="min-h-[38px] px-3.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1 cursor-pointer shrink-0 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                {newIsHuman
                  ? fr
                    ? 'Ajouter Humain'
                    : 'Add Human'
                  : t.savePlayerBtn}
              </button>
            </div>

            {/* Pick Default Avatar Style / AI Skill Level */}
            <div className="space-y-1">
              <div className="text-[10px] font-semibold text-slate-400">
                {newIsHuman
                  ? fr
                    ? 'Avatar par défaut (ou téléversez sa photo ci-dessous) :'
                    : 'Default avatar style (or upload their personal photo below):'
                  : fr
                    ? 'Niveau d’intelligence du Bot IA :'
                    : 'AI Bot skill level & avatar:'}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SKILL_OPTIONS.map((sk) => {
                  const avId = getSkillAvatarId(newGender, sk);
                  const selected = newSkill === sk;
                  return (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => setNewSkill(sk)}
                      className={`rounded-lg px-2 py-1.5 border flex items-center gap-1.5 text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-amber-400/15 border-amber-400 text-white'
                          : 'bg-slate-900/70 border-white/10 text-slate-300 hover:border-white/25'
                      }`}
                    >
                      <PlayerAvatar name={sk} gender={newGender} avatarId={avId} size="xs" />
                      <div className="min-w-0 leading-tight">
                        <div className="text-[11px] font-extrabold truncate">
                          {newIsHuman ? getRoleLabel(sk) : getSkillLabel(sk)}
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          {newIsHuman ? getSkillLabel(sk) : getRoleLabel(sk)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {formError && (
              <div className="text-[11px] font-semibold text-rose-300">{formError}</div>
            )}
          </form>

          {/* Individual Player Photo & Human Tag List */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {playerEntries.map((entry) => {
              const savedPhoto = getSavedPhotoForName(savedPlayerPhotos, entry.name);
              const hasPersonalPhoto = Boolean(savedPhoto);
              const nameColor = getPlayerNameColorClass(entry.gender, entry.isActivePlayer);

              return (
                <div
                  key={entry.key}
                  className={`rounded-xl p-3 border flex flex-col gap-2.5 transition-colors ${
                    entry.isActivePlayer
                      ? 'bg-emerald-950/45 border-emerald-400/65 ring-1 ring-emerald-400/40'
                      : entry.isHumanProfile
                        ? 'bg-emerald-950/20 border-emerald-400/35'
                        : hasPersonalPhoto
                          ? 'bg-slate-900/80 border-amber-400/35'
                          : 'bg-slate-950/70 border-white/10'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <PlayerAvatar
                      name={entry.name}
                      gender={entry.gender}
                      skillLevel={entry.skillLevel}
                      avatarId={hasPersonalPhoto ? 'custom' : entry.defaultAvatarId}
                      customAvatarDataUrl={savedPhoto}
                      teamId={entry.isActivePlayer ? 'team1' : undefined}
                      size="lg"
                      active={entry.isActivePlayer}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className={`text-sm font-extrabold truncate ${nameColor}`}>
                          {entry.name}
                        </span>
                        {entry.isHumanProfile ? (
                          <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded border bg-emerald-500/20 text-emerald-200 border-emerald-400/50 shrink-0">
                            {fr ? 'HUMAIN' : 'HUMAN'}
                          </span>
                        ) : (
                          <span
                            className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded border shrink-0 ${getSkillBadgeClasses(
                              entry.skillLevel
                            )}`}
                          >
                            {getSkillLabel(entry.skillLevel)}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1 text-[11px] font-semibold">
                        {hasPersonalPhoto ? (
                          <span className="text-emerald-300 flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            {fr ? 'Photo sauvegardée' : 'Personal Photo Saved'}
                          </span>
                        ) : (
                          <span className="text-slate-400">
                            {getRoleLabel(entry.skillLevel)} ·{' '}
                            {fr ? 'Avatar par défaut' : 'Default Avatar'}
                          </span>
                        )}
                      </div>
                    </div>

                    {entry.isCustom && (
                      <div className="flex flex-col items-end gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleCustomPlayerHuman(entry.id)}
                          className={`px-2 py-0.5 rounded-md border text-[9px] font-extrabold cursor-pointer transition-colors ${
                            entry.isHumanProfile
                              ? 'bg-emerald-500/20 hover:bg-emerald-500/30 border-emerald-400/50 text-emerald-200'
                              : 'bg-slate-800 hover:bg-slate-700 border-white/15 text-slate-300'
                          }`}
                          title={
                            entry.isHumanProfile
                              ? fr
                                ? 'Changer en Bot IA'
                                : 'Switch tag to AI Bot'
                              : fr
                                ? 'Étiqueter comme joueur Humain'
                                : 'Tag as Human player'
                          }
                        >
                          {entry.isHumanProfile
                            ? fr
                              ? 'Humain ✓'
                              : 'Human ✓'
                            : fr
                              ? '+ Humain'
                              : '+ Human'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomPlayer(entry.id)}
                          className="min-w-[26px] min-h-[26px] rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 text-rose-300 flex items-center justify-center cursor-pointer transition-colors"
                          title={fr ? `Supprimer ${entry.name}` : `Remove ${entry.name}`}
                          aria-label={fr ? `Supprimer ${entry.name}` : `Remove ${entry.name}`}
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    {entry.isActivePlayer ? (
                      <span className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/20 border border-emerald-400/50 text-emerald-200 text-[11px] font-extrabold flex items-center gap-1 shrink-0">
                        <Check className="w-3.5 h-3.5" />
                        {fr ? 'Actif' : 'Playing'}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onSelectHumanPlayer(entry.name)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-emerald-200 text-[11px] font-extrabold flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
                      >
                        <User className="w-3 h-3" />
                        {fr ? 'Jouer' : 'Play As'}
                      </button>
                    )}

                    <label className="flex-1 min-h-[34px] px-2.5 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/40 text-amber-200 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors">
                      <Camera className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {hasPersonalPhoto ? t.changeMyPhoto : t.myPhoto}
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => onUploadPhoto(entry.name, e)}
                        className="hidden"
                      />
                    </label>

                    {hasPersonalPhoto && (
                      <button
                        type="button"
                        onClick={() => onResetToDefault(entry.name)}
                        className="min-h-[34px] px-2 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-xs font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors shrink-0"
                        title={
                          fr
                            ? `Remettre l'avatar par défaut pour ${entry.name}`
                            : `Restore default avatar for ${entry.name}`
                        }
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-white/10 bg-slate-950/60 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-sm font-extrabold cursor-pointer transition-colors"
          >
            {t.doneLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
