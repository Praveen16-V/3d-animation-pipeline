# 01 — Tools, Sites and Repos (List Items 1–13, 24–26)

Researched 10 December 2026. Star counts, benchmarks and quality claims come from each project's own README unless stated otherwise. Nothing was installed.

## Summary

| # | Item (as written) | What it actually is | Verdict |
|---|---|---|---|
| 1 | jolteon | **Jolteon** (wrong-nebula): headless Rust renderer (raster, "EEVEE-lite", path tracer) with MCP | **SKIP for now** (photoreal only, no toon; Blender does this better) |
| 2 | bone dry | **BoneDry** (wrong-nebula): headless Rust rigging + procedural animation engine with MCP | **TRY** (walk cycles / rigs for simple characters, exports GLB) |
| 3 | hollyyah | **HullYeah** (wrong-nebula), the closest match: mesh repair/decimate/UV/LOD for AI-generated models | **USE** (cleans Tripo/Meshy models before Blender) |
| 4 | forma | Old name of **Sculta** (renamed early Dec 2026) | see #5 |
| 5 | sculta | **Sculta** (wrong-nebula): headless 3D modeling language for agents, MCP, GLB export | **TRY** (precise machine parts: gears, shields, pantographs) |
| 6 | graphify | Knowledge-graph skill for code/docs (already installed for you) | **SKIP for animation**; optional for mapping pipeline docs |
| 7 | getupinside.com | **Get Up Inside**: paid membership selling Claude Code skills + prompts for code-built 3D Shorts (incl. "3D Explainer Inside Things") | **STUDY, maybe buy Lifetime $35** (closest commercial match to our format) |
| 8 | egoist/motionscript | **MotionScript (`mos`)**: Go CLI, GPU-rendered programmatic video from TSX | **SKIP** (young, 2D-first; HyperFrames/Remotion cover it) |
| 9 | scenario open source | **scenario-labs/skills** (MIT, 5k stars): agent skills over Scenario's **paid** API (image/3D/video, consistent characters) + free "expert" skills that drive Blender/Unreal/Unity | **ADAPT**: free Blender expert skills + consistency ideas; paid API optional |
| 10 | trends.google.com | Google Trends | covered in `02-skills-and-writing.md` |
| 11 | mifblender | **MifBlender**: free Blender MCP server, ~737 typed tools, render-vs-reference check | **USE** (main way for Claude to drive Blender) |
| 12 | threejs | Three.js web 3D library | **USE (secondary)**: huge ecosystem for toon/outline/post effects |
| 13 | babylonjs | Babylon.js (current engine) | **KEEP for preview/legacy**, not the art engine |
| 24 | Segment Zero / codedshorts.com | Channel shares "how I make these" | see `04-reference-videos.md` + notes below |
| 25 | remotion | React video framework + agent skills | covered in `02-skills-and-writing.md` |
| 26 | hyperframes | **HyperFrames** (HeyGen): HTML → deterministic MP4, agent skills | **USE** for captions/HUD/compositing layer |

## The wrong-nebula family (items 1–5)

Items 1–5 are one ecosystem from GitHub user **wrong-nebula** (https://github.com/wrong-nebula). They are meant to chain together:

```
Sculta (model) → HullYeah (clean mesh) → BoneDry (rig + animate) → Jolteon (light + render)
```

They share conventions: metres, Z-up, `--strict` checks, stdin/stdout streaming, an MCP server with 4 tools (`eval`, `inspect`, `tx`, `export`), a SKILL.md and `llms.txt` for agents. There is also a `planner` MCP that coordinates them, and a `skills` repo.

### Sculta (formerly Forma), item 4 + 5
- https://github.com/wrong-nebula/sculta · GPL-3.0-or-later · ~17k stars (self-reported; much higher than the rest of the org, so treat with caution) · updated 10 Dec 2026.
- A tiny Rust engine (~1.7 MB) where you **write** a model as a pipe: `box | bevel | shell | cut`. Watertight booleans, loft, sweep, 3D text, subdivision, LSCM UV unwrap, PBR material factors.
- Exports GLB, STEP, 3MF, STL, OBJ, and `.blend` via a local Blender bridge. Renders a 4-view clay preview PNG and a dimensioned SVG blueprint.
- Install: `npx -y sculta-3d eval --strict --out part.glb script.sculta`; MCP: `npx -y -p sculta-3d sculta-mcp`.
- **For us:** Claude can build accurate mechanical parts (gear teeth, cutter discs, pantograph arms, turbine blades with real airfoil loft) far better than Babylon primitives, then hand the GLB to Blender for materials and toon lighting. It is CAD-style, so it will not make organic things (trees, characters, terrain).
- GPL only affects the Sculta code, not the models you export.

### HullYeah ("hollyyah"), item 3
- https://github.com/wrong-nebula/hullyeah · MIT/Apache-2.0 · 56 stars · updated 9 Dec 2026. (`hollyyah` and `hollyah` URLs don't exist; this is the only match.)
- Mesh conditioner for **scans and AI-generated meshes** (Tripo, Meshy, Rodin): watertight repair, decimation, UV atlas, LOD, quad retopology, PBR map baking.
- `hullyeah eval --strict --out asset.glb --render preview.png <file>.hull`; batch mode for folders.
- **For us:** AI-generated models are usually messy (holes, millions of triangles, bad UVs). HullYeah makes them light and clean enough for fast Blender renders.

### BoneDry ("bone dry"), item 2
- https://github.com/wrong-nebula/bonedry · MIT/Apache-2.0 · 92 stars · updated 9 Dec 2026.
- Headless rigging and procedural animation: auto-rig from parts, biped walk cycles, quadruped rig, IK, cloth and hair simulation, state machines. Also **2D rigging** and exports to Spine JSON and animated SVG.
- Example: `biped_rig("hero") | animate(name="walk", duration=1.0, fps=30, loop=true) | walk_cycle()` → `.glb`.
- **For us:** a fast way to give a simple mascot character walk/point/wave clips, or to articulate machine linkages (four-bar mechanisms, pistons). Very new (17 commits), so test before relying on it. Blender + Rigify/Mixamo is the proven fallback.

### Jolteon, item 1
- https://github.com/wrong-nebula/jolteon · MIT · 194 stars · updated 10 Dec 2026.
- Headless Rust renderer: realtime raster, "EEVEE-lite", and a path tracer; OpenPBR materials, HDRI lighting, AgX/ACES tone mapping, EXR with Cryptomatte. Vulkan GPU backend on Windows.
- **For us:** it targets photoreal and has **no toon/NPR shading**. Its benchmarks are only on Apple M1. Blender (EEVEE + Cycles with OptiX on your RTX 3070) already does all of this, plus toon shading and Line Art. Not needed now.

## MifBlender, item 11
- https://github.com/mifsopo1/MifBlender · free for any use incl. commercial (no named licence on the listing) · 197 stars · listed 8 Dec 2026.
- A Blender add-on + MCP server with ~737 typed tools (`bl_*`): modeling, sculpting, rigging, animation, simulation, rendering, compositing; works with Blender 3.6–5.3 (you have **5.1**).
- Key feature for quality: **`bl_compare_to_reference`**, which renders and compares against a reference image, so Claude can check a shot against a frame from a reference channel.
- Install: `uvx mifblender-mcp setup` or in Claude Code `claude mcp add --scope user mifblender -- uvx mifblender-mcp`.
- **For us:** this is the bridge that lets Claude build, light and render real Blender scenes instead of code primitives. Alternative: the older, widely used `ahujasid/blender-mcp` (fewer tools; also has Poly Haven + Hyper3D asset fetching).

## HyperFrames, item 26
- https://github.com/heygen-com/hyperframes · Apache-2.0 · ~98k stars · HeyGen.
- HTML/CSS/JS + GSAP/Lottie/Three.js → deterministic MP4 via headless Chrome + FFmpeg. Agent skills (`npx skills add heygen-com/hyperframes`), ~450 ready blocks (captions, charts, maps, transitions). Needs Node 22.19+ (you have 22.19) and FFmpeg.
- It is essentially a polished, maintained version of what your current `render.mjs` does by hand.
- **For us:** the overlay/compositing layer: word-by-word captions, part-name pops, gauges, checklist, end CTA, laid over Blender-rendered video. The 3D art itself should come from Blender, not HTML.

## Three.js vs Babylon.js, items 12–13
- Both can render toon shading, outlines and stylised effects in a browser, deterministically.
- **Three.js** has the bigger ecosystem for stylised looks (pmndrs `postprocessing`, outline/toon examples, `three-stdlib`), and HyperFrames supports it directly.
- **Babylon.js** is what all 25 current episodes use; the real problem isn't Babylon itself but building every object from primitives in code.
- **Decision:** stop modelling in code. Make assets and final shots in **Blender** (EEVEE toon/Cycles, OptiX on GPU). Keep a browser engine only for quick previews or lightweight scenes; moving to Three.js is optional, not required.

## graphify, item 6
- Already installed for you as the `/graphify` skill (`graphifyy` on PyPI). Turns code, docs, PDFs, images and video into a knowledge graph with a `GRAPH_REPORT.md`.
- No effect on animation quality. Could be used once to map the old `Ulagam Arivom 3D` folder so the new pipeline reuses what's good. Optional.

## egoist/motionscript, item 8
- https://github.com/egoist/motionscript · `mos` Go CLI · 193 stars · 12 commits.
- Write a video in TSX (`spring`, `interpolate`, `Sequence`, `Shader`), render on GPU without Chrome or FFmpeg; live preview with hot reload; motion blur; ships an agent skill (`mos skill`).
- **For us:** neat and fast, but very young and focused on 2D motion graphics. HyperFrames or Remotion do the same job with far bigger ecosystems. Skip, revisit later.

## getupinside.com, item 7
- https://getupinside.com · **paid membership, not open source**. Sells Claude Code skills and prompts for faceless, code-built 3D Shorts: Story Shorts, Cartoon Story, Motion Graphics, Talking Head, 3D Studio, GetUpInside3D ("builds the 3D world in code and films it in one take"), **3D Explainer Inside Things**, Guided Explainer, Documentary; plus a Windows/Mac "Studio" app and a 100-film prompt library.
- Needs Claude Code on a paid plan, Node, Chrome, ffmpeg, Python (all already on your machine).
- Pricing on the page: Starter $9.99/month (1 skill), Annual $24.99/year (all skills + app), **Lifetime $35 one-time** (launch offer). 14-day money-back. Videos you make are yours; the skill files can't be resold or shared.
- **For us:** it's the closest existing product to what we're building, and the "Inside Things" explainer skill matches our cutaway format. It's still code-built 3D (same family as our Babylon approach), so it may not solve the "primitives look cheap" problem by itself. Worth buying for $35 purely to study its prompts, structure and quality bar, but it shouldn't be the core of our pipeline. **Your call; this is a purchase.**

## koensalomons/keyframes, item 23
- `github.com/koensalomons/keyframes` returns **404**. The account has 5 public repos (claude-code-guide, ai-agent-architecture, saas-from-zero, ai-security-automation, nextjs-supabase-saas-patterns), none about keyframes. Need the exact link (it may be private, renamed, or under another account).

## Scenario (scenario-labs/skills), item 9
- https://github.com/scenario-labs/skills · repo MIT · 5k stars. The skills call **Scenario's paid service** through its MCP (`claude mcp add --transport http scenario https://mcp.scenario.com/mcp`, API key or OAuth, credit-based; prices not shown).
- Useful paid skills: `scenario-3d` (text/image → 3D GLB), `scenario-video-to-motion` (motion capture from a video onto a rigged character), `scenario-consistency` + `scenario-identity-library` (keep one character identical across episodes), `scenario-quality-gate` / `scenario-refine-loop` (iterate until it matches a reference).
- **Free "expert" skills** that just drive installed apps: ~17 Blender skills (animation, rigging, export…), plus Maya, ZBrush, Unreal, Unity, Godot. These don't need the paid service.
- **For us:** borrow the free Blender expert skills and the character-consistency method. The paid API is optional; free/local options (see `03-extra-tools.md`) come first.

## codedshorts.com (Segment Zero's "how I make these"), the most important finding
Read in the browser on 10 Dec 2026 (https://codedshorts.com/segment-zero/ and /skill/). Figures are the seller's own YouTube Studio screenshots; "results not guaranteed".

**What it proves:** Segment Zero (and the look Ricks Clips uses) is **not AI video and not Blender**. "Claude builds every scene in code": **three.js** for 3D, **Remotion** for editing, ElevenLabs voice. That is the same family as our Babylon approach. So code-built 3D *can* look top-tier; our problem is *how* we build, not the fact that it's code.

**Their results (seller-reported):** first Short in this style on 24 Oct 2026; 64.6M views, +28.8k subscribers, ~$11.3k revenue in 90 days; 20 Shorts over 1M views (top 6.4M). Topics: "Why Every Train Carries Sand" (4.7M), "Why Do Trains Climb a Hill Just to Stop?" (3.9M), "The Train That Drank at 60 MPH" (2.7M), "Why Do Snow Trains Have a Giant Fan?" (1.7M). **Trains do very well**, which matches our 022 hit.

**What makes theirs look good (from their own description), the differences from ours:**
1. **A real asset library**, not primitives: trains, tanks, warships, planes, road vehicles; castles, tunnels, newsroom, lab, harbour, snowy valleys, desert, sea; **12 ready characters + 75 more, 100+ costumes, 29 actions, 76 materials, 42 skies, 8 light moods**, with a **picture catalog** so Claude picks the right piece.
2. **One continuous camera per shot with focus pulls** (depth of field), plus an automatic check that catches unwanted cuts and missing focus before render.
3. **Characters with costumes and acting** in every scene (the "Ricks Clips look", per an early tester).
4. **Staged build:** still frame → grey-block **animatic timed to the voice** → final, with a stop for human notes after each.
5. **A director's checklist**: Claude reviews every preview against the creator's list of notes *before* showing it. "My part is directing: I watch every cut, say what's off and push it until it looks right."
6. **Story with a payoff** checked before anything is built; niche finder that scores ideas.
7. Time: first Short ≈ a week incl. setup; later ones **4–8 hours** each; one 90 s film took ~3 h 46 min of Claude build time.

**Product and price:** "The Skill" €29.90 (skill + full asset library + workflow) · "Skill + Guide + Studio" €69 (adds a desktop app, video course, PDF guide, Discord) · 1:1 coaching €250. Launch prices until 12 Dec 2026. Gumroad, one-time, refund if it won't run. Needs Claude Pro/Max, Node, Chrome, ffmpeg, Python (all on your machine); Windows version of the Studio "new and not fully tested". Licence: can't share/resell the skill.

**For us:** this is the strongest evidence on the whole list. Two options:
- **Buy The Skill (€29.90) or the full pack (€69)** to get a proven three.js asset library + review checklist and adapt the style to Tamil science (we'd still need Tamil voice, our Zero-to-Build ladder, and our own characters so we don't look like a clone).
- **Build our own equivalent**: three.js/Blender + free asset libraries (see `03-extra-tools.md`) + our own character kit + the same staged review loop. Slower, but fully ours.
**Your call; this is a purchase.**
