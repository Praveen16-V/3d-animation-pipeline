// sets.js — the land sets for the Emden Short. Each make*() returns { group, anchors, update(t, state) }.
// Call `await loadSetFonts()` once before building any set (signs and posters are drawn on canvas with Tamil text).
//
//   makeStreet()            A  Chennai street today, golden (shots 1–2, 30–31)    state: { crashT }  (oranges fly from crashT)
//   makeMadrasShore1914()   D  Madras shore, night of the raid (shots 8–16)      state: { burnA, burnB, recoil1, recoil2 }
//   makeRoad1914()          E  road out of Madras + station, morning (18–19)      state: { trainT0 }  (train pulls out from trainT0)
//   makePenang()            F  Penang harbour, dawn (22)
//   makeIsland()            G  North Keeling reef island, day (26)
//   makeHighCourt()         H  High Court facade today, golden (27–29)
//
// Conventions as core.js: metres, Y up, ground y = 0 (the shore slopes below 0 into the sea; the sea module draws open
// water at y = 0). Each set has anchors.cameraHints = { name: { pos, target, fov } } for the shot list.
export { loadSetFonts } from './sets/kit.js';
export { makeStreet } from './sets/street.js';
export { makeMadrasShore1914 } from './sets/shore.js';
export { makeRoad1914 } from './sets/road.js';
export { makePenang, makeIsland } from './sets/tropic.js';
export { makeHighCourt } from './sets/highcourt.js';
