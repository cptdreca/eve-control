# Fitting engine and source

The fitting calculator (FittingTool.tsx, FittingBrowser.tsx, FittingSlots.tsx, FittingWorkspace.tsx, TankSimulation.tsx, tank-simulation.ts, fitting-fleet.ts, fitting-worker-client.ts, fitting-editor.ts, fitting-calculate.ts, fitting-dataset.ts,
fitting.worker.ts and prepare-fitting-data.mjs) is distributed under
GPL-3.0-or-later together with eve-fit-engine 0.2.38 by Capsuleers.app.
The engine mirrors Pyfa's fitting semantics; preserve its copyright and NOTICE.

Complete EVE Control integration source and build instructions:
https://github.com/cptdreca/eve-control

Engine source (including known differences from Pyfa):
https://github.com/capsuleers-app/capsuleers.fitting-engine

The unmodified dependency is pinned by package-lock.json. `npm ci` obtains it;
`npm run build` reproduces the app and public fitting data. Engine LICENSE and
NOTICE are served at /licenses/eve-fit-engine-LICENSE.txt and
/licenses/eve-fit-engine-NOTICE.txt. The bundled EVE SDE is separately licensed;
its terms are served at /licenses/EVE-SDE-LICENSE.md.

Calculations use the versioned bundled SDE snapshot, not an automatically
updated live database. Changing EVE items requires updating the engine/data,
rebuilding, and checking known regression values. Command-burst fleet effects use fully computed source strengths and the engine command-buff dispatcher. Recipients are assumed in range; duplicate buff IDs select the strongest value. The adapter uses transient, zero-cost carriers removed from the displayed/saved fit and fitting accounting. Source skills, hulls, modules, charges, and mindlink implants are computed before projection. The separate tank simulation implements fixed-geometry single-target deterministic mean-hit combat with local repair and cap cycles; it does not simulate remote repairs or external system effects. Damage application follows Pyfa GPL source, Copyright (C) 2010 Diego Duclos and other Pyfa contributors, commit 42df937597d87c5a63dafae943c8d2b96846893d, graphs/data/fitDamageStats/calc/application.py. EFT-imported implants and boosters in the final character-item section are treated as active character items. Drone counts and module states are
explicit; active ESI skill levels are respected when the user selects them.
