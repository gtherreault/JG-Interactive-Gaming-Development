import React, { useEffect, useState } from 'react';
import avatarExpertMale from '../assets/images/avatar_expert_male.webp';
import avatarExpertFemale from '../assets/images/avatar_expert_female.webp';
import avatarInterMale from '../assets/images/avatar_inter_male.webp';
import avatarInterFemale from '../assets/images/avatar_inter_female.webp';
import avatarBegMale from '../assets/images/avatar_beg_male.webp';
import avatarBegFemale from '../assets/images/avatar_beg_female.webp';
import { BotSkillLevel, Player, PlayerGender, TeamId } from '../types/canasta';
import {
  SkillAvatarId,
  getDefaultAvatarIdForPlayer,
  getDefaultProfileById,
  getDefaultProfileByName,
  normalizeSkillAvatarId,
} from '../data/players';

const AVATAR_IMAGE_MAP: Record<SkillAvatarId, string> = {
  expert_male: avatarExpertMale,
  expert_female: avatarExpertFemale,
  inter_male: avatarInterMale,
  inter_female: avatarInterFemale,
  beg_male: avatarBegMale,
  beg_female: avatarBegFemale,
};

interface PlayerAvatarProps {
  player?: Pick<Player, 'name' | 'gender' | 'skillLevel' | 'avatarId' | 'customAvatarDataUrl' | 'teamId'> | null;
  name?: string;
  gender?: PlayerGender;
  skillLevel?: BotSkillLevel;
  avatarId?: string;
  customAvatarDataUrl?: string;
  teamId?: TeamId;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  active?: boolean;
  className?: string;
}

const SIZE_CLASS: Record<'xs' | 'sm' | 'md' | 'lg', string> = {
  xs: 'w-6 h-6 text-[10px]',
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  player,
  name: nameProp,
  gender: genderProp,
  skillLevel: skillProp,
  avatarId: avatarIdProp,
  customAvatarDataUrl: customUrlProp,
  teamId: teamIdProp,
  size = 'sm',
  active = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);

  const effectiveName = player?.name ?? nameProp ?? 'Player';
  const effectiveGender = player?.gender ?? genderProp;
  const effectiveSkill = player?.skillLevel ?? skillProp;
  const effectiveAvatarId = player?.avatarId ?? avatarIdProp;
  const effectiveCustomUrl = player?.customAvatarDataUrl ?? customUrlProp;
  const effectiveTeamId = player?.teamId ?? teamIdProp;

  useEffect(() => {
    setImgError(false);
  }, [effectiveCustomUrl, effectiveAvatarId, effectiveName, effectiveGender, effectiveSkill]);

  const profile =
    getDefaultProfileById(effectiveAvatarId) ??
    getDefaultProfileByName(effectiveName);

  const resolvedSkillAvatarId: SkillAvatarId =
    effectiveAvatarId && effectiveAvatarId !== 'custom'
      ? normalizeSkillAvatarId(
          effectiveAvatarId,
          effectiveGender ?? profile?.gender ?? 'male',
          effectiveSkill ?? profile?.skillLevel ?? 'intermediate'
        )
      : profile?.defaultAvatarId ??
        getDefaultAvatarIdForPlayer(
          effectiveName,
          effectiveGender,
          [],
          effectiveSkill ?? 'intermediate'
        );

  let src: string | null = null;
  if (!imgError) {
    if (effectiveCustomUrl && effectiveCustomUrl.startsWith('data:image/')) {
      src = effectiveCustomUrl;
    } else {
      src = AVATAR_IMAGE_MAP[resolvedSkillAvatarId];
    }
  }

  const bgGradient =
    profile?.monogramBg ??
    (effectiveGender === 'female'
      ? 'from-pink-600 to-purple-900'
      : 'from-sky-600 to-emerald-800');

  const ringClass = active
    ? 'ring-2 ring-emerald-400 shadow-md shadow-emerald-400/35'
    : effectiveGender === 'female'
      ? 'ring-1 ring-pink-400/60'
      : effectiveTeamId === 'team1'
        ? 'ring-1 ring-sky-400/60'
        : 'ring-1 ring-white/25';

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 flex items-center justify-center bg-gradient-to-br ${bgGradient} ${SIZE_CLASS[size]} ${ringClass} ${className}`}
      title={effectiveName}
    >
      {src ? (
        <img
          src={src}
          alt={effectiveName}
          width={192}
          height={192}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className="font-extrabold text-white tracking-tight select-none">
          {getInitials(effectiveName)}
        </span>
      )}
    </div>
  );
};
