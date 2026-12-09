<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Game architecture
- Simulation and rules live in `src/game/engine.ts` and `src/game/rules.ts` with no React or three.js imports, so they stay unit-testable (`src/test/rules.test.ts`).
- `src/game/Game.tsx` owns the only `useFrame`: input, step, audio, camera, scene, HUD sync in that order; per-frame state stays in plain objects, zustand (`store.ts`) only feeds the HUD at 10 Hz.
- Hero and enemy models are procedural (`src/game/scene/`), merged per material via `PB` in `builders.ts`, to keep draw calls low.
- Dev-only `window.__game` exposes `game`, `input`, `begin()` and `sim(seconds)` for scripted checks, because the sandbox renders too slowly to test by waiting.
- The game route uses `ssr: false`; the canvas wrapper gets `data-scene-ready` after the first frames.
- Soft glows on projectiles and impacts come from the shared `halo()` sprite pool in `src/game/scene/entities.ts` (size `HALOS`), not new sprites per effect, to keep draw calls bounded.
- Position sprites/objects with `.position.set(...)`, never `Object.assign(obj, { position })`: `position` is read-only and the scene crashes on load.

- Critical rolls and skill tuning are pure rules; E covenant is team simulation state so healing/crit persist across swaps, while laser attacks require the active caster.
- Pegasus attack phases and Capitano plunge are timed simulation state, not rendering timers; the scene only interpolates their articulated poses.
- Boss body materials are opaque depth-writing shells; translucent casting effects are separate pooled visuals so silhouettes stay readable.
- Boss terrain uses the same pure footprint constraints in rules as the scene's floor shapes, preventing invisible circular boundaries.
- All danger zones share an instanced shader with exact cone angles; never add per-warning meshes, so attack variety does not multiply draw calls.
- Render resolution uses a 740px shortest-axis floor and adaptive supersampling above it, avoiding performance fallbacks that blur the picture.

- Gilgamesh skill state (Gate, blades, Enkidu and Ea) belongs to the pure simulation; scene effects use bounded instance pools so large barrages do not allocate meshes each frame.
- Gilgamesh has an independent secondary skill input and HUD cooldown; derive party state from HEROES so new slots cannot be silently rejected.

- Damage attribution uses an explicit source hero for shared-color attacks and ground zones; color alone cannot distinguish sovereign weapons from holy skills.
- Reactions, resurrection and stagger are pure simulation state with rule tests; the scene interpolates transformations and the HUD reads bounded snapshots.
