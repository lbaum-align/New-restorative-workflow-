# CLAUDE.md

React + Vite prototype of the iTero restorative workflow: multi-layer scan capture, flexible treatment planning, 3D scan guidance, prep-analysis copilot. Generated from Figma.

## Commands

```bash
npm i                 # Install dependencies
npm run dev           # Start development server (runs on http://localhost:3000)
npm run build         # Build for production (outputs to ./build)
```

- No lint or test scripts.

## Stack

- React 18.3, TypeScript 6.0, Vite 6.3.5, Tailwind CSS 4.1.12 (@tailwindcss/vite)
- Three.js 0.170, @react-three/fiber 8.18, @react-three/drei 9.122
- Radix UI, React Hook Form 7.55, Motion React, Lucide React 0.487, Recharts 2.15.2, Sonner 2.0.3, Embla Carousel React 8.6

## Asset Handling

- `figmaAssetResolver` Vite plugin (vite.config.ts) maps `figma:asset/` imports to `/src/assets`:

```tsx
import imgName from "figma:asset/hash.png";  // Resolves to src/assets/hash.png
import model from "figma:asset/model.glb";   // Works for .ply, .stl, .glb, .gltf too
```

- .ply, .stl, .glb, .gltf are in `assetsInclude`.

## App State Machine (App.tsx)

- Views: `home` | `flow` | `resto` | `iteroHome` | `patientDetails` | `scanGuidance` | `canvasTheme`
- Flow steps (in `flow`): `search` | `create` | `scanning` | `newScan` | `scanMultiLayer` | `multiLayerView` | `summary`
- Key state: `currentView`, `flowStep`, `selectedPatient`, `selectedScanType` ("crown", "implantPlanning", "dentures", "appliances", "invisalign"), `scannedLayers`, `toothTreatments`, `toothSpecifications`, `selectedBiteOptions`, `canvasBg` (default #D6E7F1), `isCanvasThemeMode`.
- `toothTreatments` / `toothSpecifications` flow App → NewScan → ScanPageMultiLayer; Summary reads the same App state.
- Scan Guidance entry (from homepage) uses a demo patient, no full workflow.
- Canvas Theme page picks a color applied to the iTero flow on return.

### Keyboard Shortcuts

- **R** / **Escape** — reset to home
- **H** — home
- **←/→** — back/forward in flow
- **1, 2, 3** from home — iTero, flow, resto

## Key Locations

- `/src/flow` — full-viewport workflow screens (PatientSearch, CreatePatient, ScanningSelection, NewScan, procedure variants, ScanPageMultiLayer, MultiLayerView, Summary, RestoHome).
- `/src/components` — UI/domain components; `scan-guidance/` (3D guidance engine), `prep-copilot/` (prep analysis overlays).
- `/src/imports` — Figma auto-generated layouts (absolute positioning, `figma:asset/` images), wrapped by hand-written components for interactivity.
- `/src/design-system/tokens.ts` — single source of truth: `color.*` (primary #009ACE, danger #D43F58), `space.*` (0–16, 4px steps), `radius.*`, `font.*`, `shadow.*`, `transition.*`.
- `SecondaryButton.tsx` — reference for inline-style composition with hover/active/focus/disabled; has "toolbar" variant.

## Scan Guidance (`src/components/scan-guidance/`)

- `types.ts`: `ScanPhase` ('idle' | 'scanning' | 'paused' | 'complete'), `GuidanceMode` (40+ modes: `dof-*`, `ghost-*`, `wand-*`, `gwand-*`, `fagwand-*`, `rot-*`), `ScanStage` ('occlusal' | 'buccal' | 'lingual'), `GuidanceState`.
- `useGuidanceEngine.ts`: 4×4 region grid; stages auto-advance occlusal (0–40%) → buccal (40–70%) → lingual (70–95%); weakest region with <5% imbalance threshold; projects it to screen space for the reticle.
- `useScanProgress.ts`: simulated coverage from cursor movement & time.
- `ScanGuidanceViewer.tsx`: R3F canvas, PLY loader, OrbitControls, RevealMaterial. `GuidanceOverlay.tsx`: 2D hints.

## Multi-Layer Scan (`ScanPageMultiLayer.tsx`)

```typescript
interface ScannedLayer {
  id: string;
  label: string;
  type: "treatment" | "bite" | "pre-treatment" | "additional";
  scannedJaws: {
    upper: boolean;
    lower: boolean;
    bite: boolean;
  };
}
```

- Auto-detects workflow (crown, implant-based, fixed-restorative, dentures) from tooth treatments.
- ChromeTabs (Upper/Lower/Both) toggle jaw visibility; BiteToolbarContainer handles bite interactions.

## Patterns

- State lifting: components get state + `on*Change` callbacks.
- Modals: Radix UI Dialog, parent-owned open state, confirm/cancel callbacks.

## 3D Models

- Upper jaw model: `/src/assets/3d-models/upper-jaw.ply`
- Models support RevealMaterial for heatmap visualization.
- `canvasBg` passed to ScanPageMultiLayer as a prop.

## Design Guidelines

- Use only components from the existing component library. If a component doesn't exist, ask before creating it.
- Use design tokens from `src/design-system/tokens.ts` (`color.*`, `space.*`, `radius.*`, `font.*`) — no hardcoded magic values.
- Tailwind classes for layout; inline styles for dynamic/state-driven visuals (hover, active, disabled).
- `canvasBg` supports solid hex colors and CSS gradient strings (`linear-gradient(...)`, `radial-gradient(...)`). Use `background:` (not `backgroundColor:`) when applying it.
