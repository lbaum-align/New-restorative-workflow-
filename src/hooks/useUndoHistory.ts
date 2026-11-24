import { useReducer } from "react";

const MAX_HISTORY = 10;

export interface ScanSnapshot {
  tabJawStates: Record<string, { upper: boolean; lower: boolean; bite: boolean }>;
  scannedTabs: string[];
  activeTabId: string;
  tabs: Array<{ id: string; label: string; type: "treatment" | "bite" | "pre-treatment" | "additional" }>;
  currentJaw: 'upper' | 'lower' | 'bite' | null;
  /** Human-readable description of the action that produced this state, e.g. "Scanned upper jaw" */
  label: string;
}

export interface UndoHistoryState {
  /** Call after each meaningful mutation to record the new state. */
  push: (snapshot: Omit<ScanSnapshot, "label">, label: string) => void;
  /** Step back one. Returns the snapshot to restore, or null if at start. */
  undo: () => ScanSnapshot | null;
  /** Step forward one. Returns the snapshot to restore, or null if at latest. */
  redo: () => ScanSnapshot | null;
  /** Jump directly to any index in the combined history (used by timeline). */
  jumpTo: (index: number) => ScanSnapshot | null;
  /** Lock in current position — permanently discards all redo (future) states. */
  accept: () => void;
  /** Clear all history (e.g. on workflow change). */
  reset: () => void;
  canUndo: boolean;
  canRedo: boolean;
  /** "3 / 5" — current position + 1 out of total snapshots */
  stepInfo: string;
  /** Label of the snapshot at current position */
  currentLabel: string;
  /** All snapshots before current position */
  past: ScanSnapshot[];
  /** All snapshots after current position */
  future: ScanSnapshot[];
}

type State = { history: ScanSnapshot[]; pointer: number };
type Action =
  | { type: 'push'; snapshot: Omit<ScanSnapshot, 'label'>; label: string }
  | { type: 'undo' }
  | { type: 'redo' }
  | { type: 'jumpTo'; index: number }
  | { type: 'accept' }
  | { type: 'reset' };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case 'push': {
      const trimmed = state.history.slice(0, state.pointer + 1);
      const next = [...trimmed, { ...action.snapshot, label: action.label }];
      const bounded = next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
      return { history: bounded, pointer: bounded.length - 1 };
    }
    case 'undo':
      if (state.pointer <= 0) return state;
      return { ...state, pointer: state.pointer - 1 };
    case 'redo':
      if (state.pointer >= state.history.length - 1) return state;
      return { ...state, pointer: state.pointer + 1 };
    case 'jumpTo':
      if (action.index < 0 || action.index >= state.history.length) return state;
      return { ...state, pointer: action.index };
    case 'accept': {
      const newHistory = state.history.slice(0, state.pointer + 1);
      return { history: newHistory, pointer: newHistory.length - 1 };
    }
    case 'reset':
      return { history: [], pointer: -1 };
    default:
      return state;
  }
}

export function useUndoHistory(): UndoHistoryState {
  const [state, dispatch] = useReducer(reducer, { history: [], pointer: -1 });
  const { history, pointer } = state;

  const push = (snapshot: Omit<ScanSnapshot, 'label'>, label: string) => {
    dispatch({ type: 'push', snapshot, label });
  };

  const undo = (): ScanSnapshot | null => {
    if (pointer <= 0) return null;
    const snap = history[pointer - 1] ?? null;
    dispatch({ type: 'undo' });
    return snap;
  };

  const redo = (): ScanSnapshot | null => {
    if (pointer >= history.length - 1) return null;
    const snap = history[pointer + 1] ?? null;
    dispatch({ type: 'redo' });
    return snap;
  };

  const jumpTo = (index: number): ScanSnapshot | null => {
    if (index < 0 || index >= history.length) return null;
    const snap = history[index];
    dispatch({ type: 'jumpTo', index });
    return snap;
  };

  const accept = () => dispatch({ type: 'accept' });
  const reset = () => dispatch({ type: 'reset' });

  const safePointer = Math.max(0, pointer);
  const total = history.length;

  return {
    push,
    undo,
    redo,
    jumpTo,
    accept,
    reset,
    canUndo: pointer > 0,
    canRedo: pointer < history.length - 1 && history.length > 0,
    stepInfo: total > 0 ? `${safePointer + 1} / ${total}` : "—",
    currentLabel: history[pointer]?.label ?? "",
    past: history.slice(0, pointer),
    future: history.slice(pointer + 1),
  };
}
