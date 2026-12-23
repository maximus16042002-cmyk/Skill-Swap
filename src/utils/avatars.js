/**
 * Skill Swap - Avatar colours
 * Students pick a colour instead of uploading a photo (no Storage bucket
 * needed and no personal photos stored). Unknown or missing ids fall back to a
 * colour worked out from the uid, so every student looks distinct.
 *
 * The ids are saved on student profiles, so they can't be renamed.
 */

export const AVATAR_PRESETS = [
  { id: 'carmel', name: 'Sand', color: '#ead9bd' },
  { id: 'aurora', name: 'Sky', color: '#c4dfee' },
  { id: 'sunset', name: 'Apricot', color: '#f6d3a0' },
  { id: 'lagoon', name: 'Lagoon', color: '#b9e0de' },
  { id: 'orchid', name: 'Orchid', color: '#e0cfec' },
  { id: 'ember', name: 'Clay', color: '#e3c3a9' },
  { id: 'gold', name: 'Mango', color: '#f5db84' },
  { id: 'midnight', name: 'Dusk', color: '#bfc9de' },
  { id: 'mint', name: 'Lime', color: '#d9e7a9' },
  { id: 'rose', name: 'Rose', color: '#f3cbd8' },
  { id: 'ocean', name: 'Ocean', color: '#a9cbe6' },
  { id: 'forest', name: 'Sage', color: '#c4d3b2' },
];

const hashString = (value = '') => {
  let hash = 0;
  for (let i = 0; i < value.length; i += 1) {
    hash = (hash * 31 + value.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
};

export const getAvatarPreset = (avatarId, seed = '') => {
  const chosen = AVATAR_PRESETS.find((p) => p.id === avatarId);
  if (chosen) return chosen;
  return AVATAR_PRESETS[hashString(seed || 'skill-swap') % AVATAR_PRESETS.length];
};

/** The preset as a CSS background-image, for the profile header and picker. */
export const avatarGradient = (preset) => `linear-gradient(${preset.color}, ${preset.color})`;
