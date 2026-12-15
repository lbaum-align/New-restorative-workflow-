import { useSyncExternalStore } from 'react';
import upperJawModel from '@/assets/3d-models/new 3d models /Upper.ply?url';
import lowerJawModel from '@/assets/3d-models/new 3d models /Lower.ply?url';
import biteModel from '@/assets/3d-models/new 3d models /Both Arches.ply?url';

// The raw iTero export: textured PLYs. Copies without the "#" in their names, which Vite can't import.
import iteroUpper from '@/assets/3d-models/iTero_Export_331135887/upper_jaw_with_ditch_331135887.ply?url';
import iteroUpperTex from '@/assets/3d-models/iTero_Export_331135887/upper_jaw_with_ditch_331135887_texture.jpg?url';
import iteroLower from '@/assets/3d-models/iTero_Export_331135887/lower_jaw_with_ditch_331135887.ply?url';
import iteroLowerTex from '@/assets/3d-models/iTero_Export_331135887/lower_jaw_with_ditch_331135887_texture.jpg?url';
const ITERO_UPPER = { ply: iteroUpper, texture: iteroUpperTex };
const ITERO_LOWER = { ply: iteroLower, texture: iteroLowerTex };

export type JawType = 'upper' | 'lower' | 'bite';
/** One PLY file, with its texture when the colours are not baked into the vertices */
export interface ModelPart { ply: string; texture?: string }
/** `scale` evens out the size against the current models (the raw export includes the palate, so it reads larger) */

export const MODEL_SETS = {
  current: {
    label: 'Current',
    scale: 1,
    jaws: { upper: [{ ply: upperJawModel }], lower: [{ ply: lowerJawModel }], bite: [{ ply: biteModel }] },
  },
  'itero-331135887': {
    label: 'iTero #331135887',
    scale: 0.82,
    jaws: {
      upper: [ITERO_UPPER],
      lower: [ITERO_LOWER],
      // The export has no bite file: its upper and lower scans are already in bite position, so both are shown together
      bite: [ITERO_UPPER, ITERO_LOWER],
    },
  },
} satisfies Record<string, { label: string; scale: number; jaws: Record<JawType, ModelPart[]> }>;

export type ModelSetId = keyof typeof MODEL_SETS;

// The chosen set is shared by every viewer and remembered between visits
const STORE = 'scan:modelSet';
let current: ModelSetId = (() => {
  try { const v = localStorage.getItem(STORE); return v && v in MODEL_SETS ? (v as ModelSetId) : 'current'; } catch { return 'current'; }
})();
const listeners = new Set<() => void>();

export const getModelSet = () => current;
export function setModelSet(id: ModelSetId) {
  if (id === current) return;
  current = id;
  try { localStorage.setItem(STORE, id); } catch { /* ignore */ }
  listeners.forEach((l) => l());
}
export function useModelSet(): ModelSetId {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, getModelSet);
}
