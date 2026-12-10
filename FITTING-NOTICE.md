# Fitting engine and source

The fitting calculator (FittingTool.tsx, FittingBrowser.tsx, FittingSlots.tsx, fitting-editor.ts, fitting-calculate.ts, fitting-dataset.ts,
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
rebuilding, and checking known regression values. No fleet or external/system
effects are configured by this interface. Drone counts and module states are
explicit; active ESI skill levels are respected when the user selects them.
