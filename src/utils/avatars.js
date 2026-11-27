/**
 * Skill Swap - Avatar presets
 * Students pick a gradient "aura" instead of uploading photos (no Storage bucket
 * needed and no personal photos stored). Unknown/missing ids fall back to a
 * deterministic preset derived from the uid so every student looks distinct.
 */

export const AVATAR_PRESETS = [
  { id: 'carmel', name: 'Carmel', from: '#1d4ed8', via: '#7c3aed', to: '#e11d48' },
  { id: 'aurora', name: 'Aurora', from: '#06b6d4', via: '#3b82f6', to: '#8b5cf6' },
  { id: 'sunset', name: 'Sunset', from: '#f59e0b', via: '#f43f5e', to: '#be123c' },
  { id: 'lagoon', name: 'Lagoon', from: '#10b981', via: '#14b8a6', to: '#0ea5e9' },
  { id: 'orchid', name: 'Orchid', from: '#c026d3', via: '#a855f7', to: '#6366f1' },
  { id: 'ember', name: 'Ember', from: '#ea580c', via: '#dc2626', to: '#9f1239' },
  { id: 'gold', name: 'Gilded', from: '#fbbf24', via: '#f59e0b', to: '#b45309' },
  { id: 'midnight', name: 'Midnight', from: '#1e3a8a', via: '#312e81', to: '#0f172a' },
  { id: 'mint', name: 'Mint', from: '#34d399', via: '#22d3ee', to: '#a3e635' },
  { id: 'rose', name: 'Rosé', from: '#fb7185', via: '#f472b6', to: '#c084fc' },
  { id: 'ocean', name: 'Ocean', from: '#0284c7', via: '#2563eb', to: '#1e40af' },
  { id: 'forest', name: 'Forest', from: '#15803d', via: '#047857', to: '#065f46' },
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

export const avatarGradient = (preset) =>
  `linear-gradient(135deg, ${preset.from} 0%, ${preset.via} 55%, ${preset.to} 100%)`;
