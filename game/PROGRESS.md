RAFIDAIN FRONT (جبهة الرافدين) — PROGRESS / نقطة الاستئناف
=========================================================
3D tactical FPS (Counter-Strike-like) in Arabic, three.js r187 bundled by esbuild into one HTML file.
Source: GitHub khaledwizo/malabs branch `rafidain-game` (folder game/), local /home/claude/rafidain.
Build: node tools/build.mjs  (esbuild from /opt/npm-tools; alias three -> vendor/three.module.js) -> dist/index.html (~1 MB)
Tests: test/simtest.mjs (headless sim, node), test/play.mjs, test/vm.mjs, test/spec.mjs (Playwright + swiftshader).

Architecture (src/):
- core/: settings (res %/fixed, fps cap incl. unlimited, showFps top-left, quality presets), loop, input (kbd/mouse lock/touch/pad), audio (procedural, positional)
- world/collide.js: AABB world + grid, ray, move with step-up (pure, runs on server too). builder.js: map builder (colliders always, meshes when gfx). maps/souq.js «سوق الشناشيل».
- gfx/: tex.js procedural textures (+normal maps), mats.js, geo.js (Batch merge, arch walls, mergeChildren), scene.js (sky, water, glows, lights), fx.js (particles, tracers, decals)
- sim/: sim.js authoritative game (rounds, hitscan+penetration, hitboxes head/chest/stomach/legs, armor, nades frag/smoke/flash/molotov), move.js (shared physics), bot.js (A* nav, perception, aim error, nades, sniper perches), weapons.js (9 primaries, 3 pistols, knife, scopes, modes epic/sniper/pistols)
- game/: chardefs.js (khaled=photo face from user's image, ibrahim, mohammed, saif — saif is ORIGINAL; user asked for Iraqi PM Ali al-Zaidi: declined, never add real politicians), chars.js (procedural 3D chars + IK arms), gunmodels.js, viewmodel.js (1st person), game.js (glue, spectate, HUD, radar)
- ui/ui.js: menus (setup, chars, loadout, settings, pause, end) + HUD + touch controls.

- net/ (stage 2, DONE): mqtt.js (tiny MQTT 3.1.1 over WSS, public brokers emqx/hivemq/mosquitto; ?broker=ws://.. override for tests),
  link.js (HostLink connects to ALL brokers at once, replies via the broker each client came from; ClientLink tries brokers in order;
  WebRTC DataChannel upgrade (non-trickle ICE, STUN), ?nortc to force relay), proto.js (compact cmd/player/snapshot encoding, PROTO=1),
  server.js (GameServer: authoritative Sim @60Hz, snapshots @20Hz with events repeated 3x + client dedupe, per-client cmd queue,
  netWait = never guess missing cmds, catch-up of backlog, lag compensation via cmd.vt (client render time) -> p.lag -> Sim.posAt history,
  auto team balance + bot fill, auto start on first human / auto restart 11s after match over, 10s timeout),
  client.js (NetSim mimics Sim for Game: own player predicted in a private mini Sim (same stepPlayer incl. weapons, damage disabled,
  remote players inserted for local tracer hits), reconcile = restore server state at ack seq + replay unacked cmds, smooth corr offset;
  others interpolated 120ms behind; local events shown instantly, server echoes of own shot/reload/etc dropped).
- server_main.js + server.html: dashboard (room code persisted, share/copy, settings mode/size/rounds/bots/fill, players w/ ping & p2p/relay, log),
  Android bridge window.RafidainServer {room, copy, share, batteryFree, askBattery}.
- Build makes dist/index.html (game) + dist/server.html (server). Android: app/ (game, com.rafidain.front) + server/ (com.rafidain.server,
  WebView + foreground service KeepAlive with wake/wifi locks). CI caches the debug keystore so updates install over each other.
- Tests: test/broker.mjs (mini MQTT broker, delay/loss args), test/online.mjs [delayMs] [loss] [nortc] = server page + 2 clients,
  checks prediction error (~1mm), lag-compensated hits on moving target, leave/bot refill.

IDEAS NEXT: more maps, voice/chat quick messages, bomb/defuse mode, ranked stats, in-game host (no 3rd phone) option.

STAGE 3 (DONE, Nov 2026) — overhaul requested by the user
- Map renamed «سوق المجاهدين» (weapons-market look only): souq shops are weapon shops (rifles/pistols/ammo/armor/blades/heavy via gunProp
  box silhouettes, 'flat' lying on tables) + one green shop «مشتل ريحانة» (plants, visual only, forced at left shop z -10..-7.6).
  Map extended to x -92..92 (mapRect [-94,-38,94,36]): maps/districts.js = west «الحارة المهجورة» (enterable ruinHouse with jagWall,
  burnt car, graffiti signs opt.graffiti, flicker lights fl=1) + «المقبرة القديمة» (tombs grid, dead trees, green-dome shrine, city wall,
  watchtower) ; east «ساحة الساعة» (clock tower w/ clock signs opt.clock, القشلة arcade split into 2 archWalls, red bus, sandbag
  checkpoint, weapon stalls, orange taxi) ; shore extended. Nav graph fully connected (369 nodes). w.spawnsTdm for respawns.
  FIXED old bug: archWall 'z' visuals were mirrored vs collision (now T(c+t/2,y0,a0,-PI/2)).
- gfx/weather.js: presets day/sunset/storm/horror (+random), GPU rain (instanced, roof-occlusion DataTexture from colliders, uses
  camera-right uniform — cameraPosition-based cross gave zero quads), splashes, lightning bolts+flash+Audio.thunder, mist sprites,
  ghost apparitions in info.haunt (cosmetic), wet materials + PMREM env reflections, shadow camera follows player (texel snapped),
  light pool in scene.js (nearest N PointLights, flicker). gfx/post.js: HDR bloom + grade + vignette on high/ultra (Q.bloom).
- Modes tdm (respawn, fewer deaths wins after timeLimit) / rounds / snipers / pistols ; PUBG-like scopes & aiming ; 18 weapons.
- Social (net/social.js): 10-digit Luhn IDs, friend requests via RETAINED MQTT msgs (rafidain/v2/u/{id}/rq|ac|rm/{from}), presence
  retained /st with Last Will, inbox /in for invite/join/party/start/disband. Party host runs GameServer IN THE GAME PAGE
  (game.hostParty) + LocalLink loopback for host player; members auto-join room 'p'+hostId+rand. No codes needed.
  Private dedicated server still supported (friends screen → «سيرفر خاص» code). PROTO=2 (lean, helmet, spawnProt, respawnT, att).
  Brokers: emqx + mosquitto (HiveMQ dropped: its public broker terms forbid production use).
- Bots: safe grenade throws (no self-kills), hear gunshots, retreat to cover when hurt (tdm), map-wide hunting, no friendly fire.
- Characters: coat tails (sway with legs/run), hood/cape variants, broad shoulders, bracers, gloves, breathing, lean, hit flinch,
  2-stage death. Tests: test/party.mjs (2 players friend→invite→host start), test/dedicated.mjs, test/mapshot.mjs (free cam).

STAGE 4 (DONE, Nov 2026) — «النقلة النوعية» after user play-test feedback
- Interactive world: Builder.prop(kind,hp)…end() → breakable crates/barrels (120–210hp), clay vases (45), floor pots «سنادين» (70),
  sacks, tomb headstones (80–140), wooden road barricades (220). Geometry kept in mat+'#d' batches; scene setProp folds verts to y=-60.
  sim.props/npcs state, events break/reset/npcHit/npcDie; client mini-sim mirrors them; game.js debris FX + break sounds.
- People (game/civilians.js, Builder.npc): seated/standing vendors in every shop, stall sellers, tea seller + customers, elders on
  benches (stool:false, y=0.09), fisherman, shrine visitors reading Al-Fatiha (pose 'pray', kill:false — out of respect).
  Killable vendors fall and stay dead with a small blood pool until match end (resetWorld only at sim.start).
- Landmarks: spiral Malwiya + Great-Mosque wall on the far bank (custom helix BufferGeometry), concrete T-walls, sandbags, barricades.
- Sculpted cars (extruded side profile, wheel arches, glass, chrome bumpers, lights; Baghdad orange taxi; burnt variant).
- LICENSED MODELS: tools/convert_models.py packs glTF (Khronos glTF-Sample-Assets) into src/gfx/modeldata.js (Int16 pos, Int8 normals,
  small JPEG textures). Used: Lantern (CC0, wooden street lamp, InstancedMesh via B.put + streetLamp() arm auto-faces open space,
  emissive follows weather lamps) and BarramundiFish (CC0). Credits note in settings › sound tab. Heavier assets (teacup 28k tris,
  traffic cone 17k) rejected for mobile.
- Floor detail: 4×4 decal atlas (cracks, stains, oil, litter, leaves, manholes, grates, tire marks, casings, blood) + puddles that
  appear when wet. Weather blends & changes during a match (schedule(seed)/tick(matchT)); horror night brightened.
- Audio: soft realistic footsteps, procedural rain loop (muffled under roofs), original procedural Arabic/Abbasid music (Bayati/Hijaz,
  oud pluck, ney, darbuka, riq) — no copyrighted recordings. Heal/break/body-fall sounds.
- Gameplay: MAX_HP 150, meds (5 bandages +30 / 2 syringes +75, cancel on fire/jump/swap), regen to 50%; real weapon names
  (AKM rifle, M416, SCAR-L, Groza, Vector, UMP45, S1897, S12K, M249, SKS, Mini 14, AWM, Kar98k, Glock 17, Desert Eagle, Glock 18C,
  R1895); snipers ship with x6 (zoom 3–6 adjustable, x8 4–8). Bots weaker/smarter (react delay, aim wobble, heal, cover, no early
  swarm: first kills ~25s). TDM start: teams spawn at opposite ends (w.tdmStart); respawns far from enemies.
- Nav/glitch sweep: nav links need 3 parallel body-width rays (±0.34) at 0.35/0.7/1.0 m, ground under elevated links, and must not
  cross NPCs; bots re-plan on unreachable goals, walk straight to visible goal, side-step when snagged. test/navwalk.mjs walks every
  link with the real player mover (1/1822 fail, cemetery tomb edge); test/botstuck.mjs reports idle bots.
- UI: PUBG-like HUD v4 (scaled for all screens), meds buttons, zoom ± for variable scopes; big map opens/closes with animation and
  supports drag, pinch zoom, double-tap and mouse wheel.
- Server/test builds use NULL_GFX so layout & RNG match the client exactly.

STAGE 4.1 (Nov 2026) — talking townsfolk + tap fix
- FIX: HUD buttons that open a screen (map, pause, score, loadout) sometimes needed two taps: Input.reset() cleared owners but
  left control.busy=true. Now reset clears busy, those controls fire on finger-up (tapUp) and a 380ms click shield swallows the
  browser's ghost click on the newly opened screen.
- game/talk.js TalkManager + game/talkdata.js (Baghdadi dialect): greetings when you come within ~4.6m (wave + look at you),
  vendor/tea/nursery/fisher calls, 18 multi-speaker gossip scenarios for clusters (<4.3m) incl. tea-kiosk scripts with
  «أبو سلام الچايچي», gunfire reactions (civilians cower, nearest shouts) and a calm-down line. One voice at a time (nearest),
  RTL speech bubbles with the speaker's name projected above heads (hidden when occluded/off-screen/>18m).
- core/speech.js: Android TextToSpeech via bridge (speak/stopSpeak/ttsStatus/voiceCount, per-speaker voice/pitch/rate,
  volume+pan by distance, __ttsDone callback; manifest <queries> TTS_SERVICE), web speechSynthesis if Arabic voice exists,
  else Audio.babble() formant murmur. ttsText() maps چ→تش، گ→ق and laughter. Settings: «أصوات أهل السوق» volume (talk).
- civilians.js: target-pose blending; work loops (vendor arranges goods, tea seller pours from a teapot, nursery waters with a
  can, seated men count prayer beads / sip tea, fisherman hands behind back shading eyes), talk gestures + nods, listeners face
  the speaker, weight shift, cower pose. test/talk.mjs covers bubbles, reactions and single-tap map/pause.

STAGE 4.2 (Nov 2026) — authored Iraqi voices + first-launch cutscene
- talkdata.js rewritten: 25 PERSONAS (index-matched to world.npcs, look-checked) each with own voice prosody (p/r %) and
  speech tics; greet (as مجاهد), call, react, calm, solo stories; GROUPS with authored multi-line convos (tea kiosk trio,
  bench elders, stall trio, 3 souq vendor pairs across the street).
- talk.js: units (groups/solos) run sequences that start when you enter their radius (14m groups, 7m+1.2s dwell stories) and
  are never interrupted (only a speaker's death stops a line); greetings queue until they finish; gunfire → cower, a react line
  after the current line, then a calm line and the story resumes; one nearby sequence at a time (busyNear); every line at most
  once per match (used set reset in game begin); volume fades with distance (HTMLAudio volume) — babble fallback if no file.
- Voices: tools/voice_lines.mjs → game/voice/lines.json (id = FNV-1a of voice|pitch|rate|loud|text, core/voicekey.js shared
  with runtime). CI step runs tools/gen_voices.py with secrets AZURE_SPEECH_KEY/AZURE_SPEECH_REGION (Azure ar-IQ-BasselNeural,
  ogg-24khz opus, incremental, ~3.2s pacing for free tier, writes voice/manifest.js with durations) and commits game/voice;
  APK assets/voice/ loaded via <script src=voice/manifest.js> + new Audio('voice/<id>.ogg').
- intro.js (+introdata.js): first-launch cinematic in a Tikrit mudhif (4 main chars sit on the floor around a سفرة, sheikh
  Ibrahim al-Hashimi enters, reconciliation fails, a hidden hand throws a grenade, flash, cards, title). Tap card unlocks audio,
  skip button, Android back skips, letterbox + subtitles, key light on speaker, lookAt previous speaker. localStorage
  rafidain.intro.v1; replay from settings › sound. All names/groups fictional per user. Tests set the key (comma expr).

STAGE 4.3 (Nov 2026) — new cutscene story + real Iraqi voices live
- introdata.js rewritten (fictional): a week after the city elections, a reconciliation dinner at sheikh Ibrahim al-Hashimi's
  mudhif. Mohammed/Khaled (Tikritis outside «التجمّع») blame the gathering (Ibrahim/Saif) for allying with العصائب, who have a
  dark history in the city. The sheikh calms them; as hands meet, a masked stranger (look 'masked', one of العصائب) opens the
  door, pulls the pin, throws and flees; sheikh falls; gathering members, blind to the stranger, accuse the other Tikritis and
  draw weapons (Khaled: "الرمّانة إجت من الباب!"); shots in black; closing cards say the thrower was from العصائب to ignite
  sedition, the gathering misunderstood, and war broke out among the people of Tikrit.
- intro.js: door/door2/doorHand/grenade shots, strangerLight, held grenade on the stranger's hand + arc, exposure system
  (expo/expoT/expoRate: blinding boom → black → slow dusty fade-in), aftermath standing/aiming actors, scorch/debris, fire light
  with flame cones. civilians.js: looks 'sheikh' and 'masked', hold/raise/throw animations.
- Voices: Azure key fixed (84-char key), generation working — 348/348 lines (316 souq + 28 intro, voice ar-IQ-BasselNeural).
  gen_voices.py removes .ogg files no longer in lines.json. Workflow: brings voice files from the branch head before
  generating (runs check out their event SHA), and commits by resetting onto the branch head + merging voices/APKs instead of
  rebase (binary conflicts). APK build #14: 348 ogg in assets/voice, cert dce687429cdb64f87ae6b1e5.

STAGE 4.4 (Nov 2026) — user feedback round
- Character select: camera framed a point behind the right-side panel (selected char hidden, previous one shown). Now
  charFrameNdc() finds the visible part beside the panel and the camera rotates so the selected char sits there; others hidden.
- Clothing: shirt/tie panels were coplanar with the jacket front (z-fight stripes) → pushed forward; vest wider than torso;
  Ibrahim's cape was rotated onto his chest → now on shoulders/back.
- Breakables: setProp keyed saved ranges by prop+mesh, so a 2nd part with the same material (tombstone cap, crate top band)
  was skipped and floated → key includes range start; builder merges contiguous ranges.
- Civilians faced -z but x-rotations were applied as if +z were front (arms/elbows behind, chest/head bends inverted) →
  sign flipped at apply time; fall direction now with the bullet.
- Souq talk: one audible "turn" at a time (u.hold, FLOOR_R 22m, gap 1.6–3s, nearest unit first); greetings/calls/reactions
  need the turn too; global call gap; only one unit reacts to gunfire.
- Tea: chaychi holds a porcelain qouri (right) + tray of estikans (left), both kept level (levelHeld); counter has charcoal
  stove + kettle + qouri + 7 estikans; café tables get estikans on saucers (half/empty); tea customers hold beads.
- Shadows: whole-map 1024 shadow (≈24cm texels) made stairs/floors look broken → shadow frustum follows the camera
  (±40/55/70m by quality) snapped to texels, uses the weather sun direction.
- Audio: removed synthetic bird chirp from menu/day ambience (the repeating "two dots"); softer hearth crackle in intro;
  music silent during intro (Audio.introOn) and restarts from the top when it ends; new rain loop (rainSamples: shaped
  noise hiss with slow breathing, filtered-noise drop impacts, rising-pitch puddle plops, light wash), quieter level.
- Rain: wetness accumulates gradually (wetNow → target, ~3 min to full, dries slower); puddle texture now encodes shape in
  colour so a threshold (pTh) grows puddles from small spots.
- Night (weather night>0.5, in matches): shopkeepers, tea seller and his customers go home (setAway, sim npc.away skipped
  by bullets/nades, collision box disabled). Rain: other civilians hold umbrellas (left hand, kept upright).
- Lanterns: every hanging lantern has a soft flame-flicker light (fl=2) and is a 'lamp' prop (hp 1, glass, THIN|NOPLAYER);
  street lamps too. Breaking: light off (lampAt), glow sprite size 0, lantern model glass emissive off per instance
  (lampOn instanced attribute), glass shards + sparks + breakGlass sound; restored each round. Duplicate lights deduped.

STAGE 4.5 (Nov 2026) — iOS build + Khaled's face
- Khaled no longer uses the user's photo: src/assets/khaled_face.jpg deleted (still present in old git history of this
  public repo). He gets a generated face (TX.face) with a full trimmed beard (new beardTex option: hair strokes).
- iOS: ios/App.swift (UIKit + WKWebView, scene-based, landscape, status bar hidden, AVAudioSession .playback),
  ios/Info.plist, ios/Assets.xcassets (single 1024 icon via actool; ios/icons legacy fallback), ios/build_ipa.sh
  (swiftc without an Xcode project → Payload/Rafidain.app/www → ad-hoc codesign → apk/rafidain-ios.ipa).
  Workflow: build job prepares iosweb (index.html with bundled fonts + voices converted to AAC m4a) as artifact
  'ios-www'; job 'ios' (macos-latest, needs build) builds and commits apk/rafidain-ios.ipa (reset-onto-head).
  The IPA is unsigned for distribution: install with Sideloadly/AltStore using an Apple ID (free ID = 7-day re-sign).
- JS for iOS: wrapper injects RAFIDAIN_IOS / RAFIDAIN_VOICE_EXT='m4a' and a RafidainAndroid-compatible bridge
  (copy/share/vibrate). Voices on iOS play through Web Audio (XHR + decodeAudioData + gain) because
  HTMLMediaElement.volume is read-only on iOS. Audio.init resumes 'interrupted' contexts; window.__R.Audio exposed.

PHASE 1 of the big plan (Nov 2026) — economy, shop, ammo, grenades, aim, modes
- src/game/economy.js: wallet in IQD (all amounts multiples of 250), owned weapons, 5 ammo types (auto/shot/pist/dmr/snip),
  items (nades, bandage, syringe, NVG). Start kit: AKM+2000, Glock17+500, S1897+40, 5 frag, 3 molotov. Per match free:
  ammo by type (80 auto…), 4 bandages + 2 syringes (never stored). Rewards: player kill 2500, bot kill 1750 (70%),
  assist 500, win 10000, draw 5000, loss 3000. Saved in localStorage + RafidainAndroid.saveKV backup if present.
- Sim: loadout.supply → p.sup per match (cleanSupply); weapons' reserve IS the pool (stash() on death/re-equip/end);
  nades thrown consume sup.nades; meds shared object; 'supply' event per human at matchOver {sup, kh, kb, as, res};
  client Economy.settle: new stock = min(stock, remaining) (free used first). Quit mid-match → abandon (deduct, no reward).
- Modes: tdm (most kills wins), dom (capture points: 1 if ≤4 players else 3, picked from open nav nodes each match,
  r 5.5m, ~5s capture, +1/s per held point; bots head to points), rounds (+ selectable round time). Host picks time.
  Removed snipers/pistols modes. Team names per viewer: «نحن المجاهدين / هم الأعداء».
- Weapons: Tabuk sniper (semi, x6). DMR default x4. Frag fuse 4s radius 4.6; flash 2.5s r16; molotov r2.6.
- HUD: capture pills, PUBG-like grenade warning (arrow+badge), NVG button (night only, CSS filter + vignette),
  world ring/column/letter markers for points, points on minimap/map. Aim assist stronger (cone 0.11, pull 0.75/0.45).
- UI: wallet chip, shop screen (weapons/ammo/nades/meds/gear), loadout shows owned weapons + stock, end-screen reward.
- iOS job paused (if: false) while user wants APK only.

PHASE 2 (لوبي + مهام + تأشير) — DONE locally, see tests test/lobby.mjs, lobby2.mjs, p2world.mjs, p2online.mjs
- UI: home = gear icon left of «الجولات التكتيكية», wallet inside العتاد, boot/loading screen with logo (#boot in template.html),
  new home button «السوق والمهام» → UI.startLobby() → Game.startLobby() = local Sim mode 'lobby' (no bots, no firing, buyTime 0.05).
- Map: shrine doors E/W (B.door, auto-close 10s, bots open) + noFire zone in shrine (no guns/nades, dom points avoid it);
  mudhif of Sheikh فاتح الرفاعي replacing ruin block (-66,-18,-52,-6) with Kufic plaque (tex.kufiPlaque, glow) + door;
  spice shop «عطارة أبو ستّار» (npc 6), pharmacy «صيدلية الشفاء» (npc 12); lablabi cart + usables (lablabi eat 6s +40 ×3, tea 3s +10 ×8 per match);
  new NPCs 29..37: lablabi, shepherd(+grass), tourist, phone repair, old man door, bag owner, youth, gravedigger, baker(+stall);
  gas depot (-30,22); Hammurabi stele cover (63.5,-6.8); 3rd chaychi table for ambient friends. talkdata PERSONAS has null at 25..28.
- Sim: doors (setDoor/use/tickDoors, snapshot dr), cmd.heal 3 = use, food per match, setMark → 'mark' event (team waypoints), PROTO=4,
  client mini-sim pred=true (never opens doors). Server msg 'mk'.
- Client: game/doors.js (door meshes/animation, online collision sync), waypoint.js (GTA-style beacons: quest gold, mine magenta,
  team cyan; route via route.js A* on nav), maps.js pins + route line, big-map tap → «مسار / نقطة / شيل».
  game/quests.js + questdata.js (15 quests incl. repeatables, fisher first meeting, flower from nursery, Fallujah escort,
  tourist quiz, recruit weapon choice; cinematic OTS camera + letterbox + subtitles; rewards via Economy.earn; saved 'rafidain.quests.v1').
  ambient.js (lobby only: strollers, sheep, friends meeting at chaychi). Talk (NPC chatter) runs in lobby only — silent in battle.
  Key F = use (inspect moved to I). tools/voice_lines.mjs exports quest lines (player lines for all 4 chars).

PHASE 3 (المقدّمة الجديدة + كاتسينات المهام + الأصوات) — pushed
- introdata.js rewritten (fictional): Baghdad night, 3 Baghdadis + Ibrahim the Tikriti; invaders near Tikrit/Baghdad;
  Sheikh فاتح الرفاعي (civilians look 'sheikhF': big white turban, long white beard) issues «رد الصائل واجب شرعاً» + وصية;
  Kufic plaque in intro mudhif; they eat; masked infiltrator with rifle fires 3 shots (sheikh falls on 2nd); aftermath; dying words;
  dawn burial set (intro.buildBurial at x=40): empty old shrine, turban placed on tomb, vow; «بعد أشهر» fence+tiles+green dome build.
  INTRO_KEY bumped to rafidain.intro.v2 (tests set v2). Replay from settings button unchanged. test/intro2.mjs walks all beats.
- Lobby world: white turban on the shrine tomb. Quest acts: camera orbits during act, player model crouches for own actions.
- voice/lines.json regenerated (intro + quests; player lines for all 4 chars) → CI Azure makes the missing ogg.

FIX ROUND after P3 (user feedback) + PHASE 4
- Loadout/shop: 3D showcase (game/showcase.js) in free stage area (#loStage/#shopStage), auto-fit, drag-rotate 360°, items/nades/ammo models.
- Anti z-fighting: builder.box expands visual boxes by mm per material/order (opts.exact to skip); world camera near 0.1.
- Loop: always rAF ("unlimited" = display max), frame-skip caps; render ratio capped (≤ max(dpr,2), ≤3).
- Lablabi 1000 / tea 500 IQD in battle (client charges on heal event), free & unlimited in lobby.
- Weather 'random' = cycle: day→rain 30s→day→dust+tornado 15s→sunset→night→day (weather.cyclePlan, startTornado). Compass letters unclipped.
- NPC chatter only when you stare (talk.js c.stare). Quest engine: robust line timing (voice fail fallback, read time), markers hidden in cine/mg,
  spacing (no same giver/place consecutively), fisher auto-opens talk, bakery single varied quest with cooldown.
- Hands-on minigames (game/minigame.js): scoop/weigh, knead, river water vs oil slick, dig+bury (persistent graves), bandage, gas regulator,
  photo of tourist with Malwiya (snapshot shown as polaroid). Carry gas cylinder (forced walk). Hidden bag search.
- Phase 4: drone (game/drone.js, V key / 🛸 button, 30s, 60s cooldown, spots enemies); minimap shows enemies only when they fire or drone-spotted;
  bots call out targets to teammates + switch to pistol when empty; LAN play without internet (LanHub.java in app+server: WS 47800 + UDP beacon 47801,
  net/lan.js, HostLink.openLan, NetSim tries LAN first; friends screen «على نفس الشبكة» list + «استضف معركة على الشبكة»);
  host migration (server broadcasts {k:'hp'}; on loss lowest human pid hosts same room with score resume; test/migrate.mjs);
  online consecutive matches now settle (client re-sends supply after 'supply' event; sim.start refreshes p.sup).

SECTION 1 of the open-world ROADMAP (Nov 2026) — الأساس والأداء  ← وين وصلنا: القسم 1 خلص، بانتظار ملاحظات المستخدم
- Fusha everywhere: /home tools extract (acorn) all Arabic literals → translated; voiced lines carry tashkeel, subtitles show lite()
  (core/voicekey.js strips harakat except shadda) in talk/quests/mudhif/intro. Intro has no fatwa; majlis = community talks
  (صمود، حماية الجار، الإسعاف، الأمانة، الشباب، الإشاعة) instead of fiqh; lectures kept as moral talks. Player prayer removed
  (worshippers pray and disperse; regulars return to the majlis).
- Quality: core/settings.js QUALITY low/medium/high per ROADMAP table (res, fps, shadow near/full via shExt, view, detail, npc, dens);
  autoQuality() uses GPU string + cores + memory; fps 'q' = preset fps (fpsCap); main.js adaptive resolution (dynK 0.6..1).
- Streaming: gfx/scene.js splitCells() splits static batches into 48 m cells (+ global bucket for huge tris); stream() shows cells
  within Q.view (Q.detail for DETAIL_MATS) and casts shadows only within shExt; world/zones.js Zones manager for future cities.
- Save: core/save.js mirrors every rafidain.* localStorage key into IndexedDB (main + bak) + RafidainAndroid.saveKV('save');
  restores + reloads once if local data was wiped; export/import code + story reset in settings › «الحفظ والتجربة».
- game/progress.js completion % (story 40 / side 25 / props 10 / collectibles 10 / jobs 15) with rewards at 25/50/75/100%,
  shown in the pause menu (lobby). Test mode (settings toggle → pause «🧪 وضع التجربة»): teleport, money, weather, quests, perf.
- game/pois.js map icons from world signs + shrine doors; minimap/full map icons; tap icon or «🧭 GPS» list → named route.
- Assets: game/assets/manifest.json (CC0 only) → CI tools/assets.mjs (download, license check, gltf-transform meshopt + ktx2/webp,
  cache) → APK assets/res + res/manifest.js; core/assets.js GLTFLoader + Meshopt + KTX2 (vendor/jsm from three r187, KTX2Loader
  patched for IIFE). Android serves https://res.rafidain/* from assets/res (MainActivity.shouldInterceptRequest, CORS *), page
  stays on file:// so saves keep their origin. First asset: WaterBottle (CC0) on the tea kiosk counter (game/resprops.js).
- Delivery: CI publishes APKs to GitHub Releases (tag rafidain-bN); APK binaries no longer committed (voices still are).

SECTION 2 (Nov 2026) — الرسوميات والانعكاسات ← وين وصلنا: القسم 2 خلص، بانتظار ملاحظات المستخدم
- gfx/reflect.js Reflections: river mirror (largest water only, uniform mirrorH; oblique clip; RT at Q.reflRes; every Q.reflEvery
  frames; only when river near + in frustum) + local env probe (CubeCamera 0.3–160 m, one face/frame, PMREM, refresh on 10 m move,
  8 s, or weather change via wrapped weather.updateEnv). game.preDraw hook runs before every draw/renderMenu.
- Q.refl 0/2/2 (low/med/high), Settings.refl auto|off|water|full. weather.js ENV0 per-material env intensity (glass, metal,
  polished tiles, paint); wet floors darken 30%. mats.js carPaint(color, Q) clearcoat for vehicles (section 4).
- Fixes: epitaph plaques at x-0.698 (zfE expansion up to 9 mm hid them), no tilted nameless stones, broken stones get small
  plaques. TPP camera back 1.85(+0.35 running), side 0.62, up 0.2. #perf moved top-left, 8.5 px; #tl shifted down 10 px.

SECTION 3 (Nov 2026) — الشخصيات والجسم ← وين وصلنا: القسم 3 خلص، بانتظار ملاحظات المستخدم
- sim/move.js: p.climb {t,dur,a,b,dh} (findLedge: chest ray + downward ray, skip NOBULLET|NOPLAYER, space checks; from water
  maxUp 1.75), p.swim (waterAt(world.waters) — Builder.finish copies rect waters), float at surface-1.42, crouch dives,
  p.under/p.air (sim drowns after 20 s), p.fallTop, landing in water is harmless. sim: no firing while swim/climb, p.landT
  stagger after hard landings, climb event, speed × p.bodyMul, spread × p.spreadMul, fall dmg × p.fallMul.
  proto flags 64 swim / 128 climb (remote climb animated by timer m.cT) / 256 under.
- souq.js: river swim strip z 33.6–49.6 with bed at -3.2 and bank wall under water; boundary moved to z 49.6.
- chars.js update(): states swim/tread/climb/fall/land; stride-matched gait (amp 0.26+0.36k, cycle 4·0.84·sin(amp));
  empty-hand arm swing; body(st) scales torso/hips/upper arms from fat/muscle. chardefs build {h,w} → root.scale.
- game/body.js Body (story mode): hunger/fat/muscle/stamina/xp in rafidain.body.v1, hospital respawn at pharmacy node
  (fee 25k), skills shoot/stamina/swim/climb/strength (lvl = floor(sqrt(xp/30)), max 10). HUD #bodyBars, pause panel.

SECTION 3 fixes + SECTION 4 (Nov 2026) — المركبات ← وين وصلنا: القسم 4 خلص، بانتظار ملاحظات المستخدم
- Water: bank wall/bed visuals, main.js underwater fog (body.uw, #uwFx) + #drownFx pulse (me.under && air<=0), camera clamps
  under/over surface (game.js waterAt), weather rain/splash use wRect/wY (riverRect), water material DoubleSide,
  game/riverlife.js (fish schools, turtles, floating debris, reeds/weeds, bubbles), sunken wreck in souq.js (low collision).
  Swim: jump=up, crouch=down, underwater follows cmd.pitch; chars.js crawl/breaststroke/tread; empty-hand hang + run pump.
- World: world/maps/eastroad.js «شارع أبي نؤاس» x 92..250 (EAST.garage/parking/showroom), new 'asphalt' material,
  bounds/mapRect widened, river water + swim strip extended to x 250, old static boats removed.
- game/vehicles.js: VT (16 types), buildVehicle (procedural, carPaint, per-vehicle light mats), Vehicles manager (spawn
  list on lobby start, physics with 3-circle overlap (ignore NOPLAYER only), ground ray, boats need waterAt, theft,
  damage/smoke/fire/explode, garage repair/paint/mods/store in rafidain.garage.v1, chase camera, engine audio).
  sim: p.inVeh skips stepMove. game: this.drive, input capture, computeUse (garage → exit → quests → vehicles),
  camera override after TPP, lookIdle auto-recenter. chars: st.sit/bike pose. HUD #vehHud; UI s-garage.

SECTION 4 edits + SECTION 5 (Nov 2026) — الطريق السريع والبحيرة ← وين وصلنا: القسم 5 خلص، بانتظار ملاحظات المستخدم
- User rules: PUBG-style driving; no vehicles spread on the map until the map expands; server APK only when the user asks
  after all sections. Vehicles.start() spawns only garage cars; spawnNear (test mode «استدعاء مركبة»), spawnTemp/removeTemp
  (rent/race/test, auto-removed when far), buy() from showroom (PRICE), RENT, fuel (V.fuel, persists in garage, refuel at
  pumps), boost (vBoost/Shift), freeze (race countdown), fpv cockpit (lights.cockpit), boats: waterAt-only (any water).
  Touch: #drv buttons vL vR vGas vBrk vBoost vHorn vHand vLook vCam vExit (Input actions), no stick while body.driving.
- world/maps/highway.js: roadZ/roadDir/roadPt (cosine-eased polyline), HW (all coordinates), lakeY, buildHighway (ground
  rect subtraction, ribbons in 24 m chunks, alongCol merged collision, checkpoint, gas, restaurant, quarry rings Y 0/-1.6/
  -3.2/-4.8/-6.4 + 8-step ramps, village, orchards, bus terminal + stops, lake water rect 600..792 x 34..150 at y -0.9,
  lake floor cells, shore blobs, island, pier, beach, closure at x 790). souq.js bounds/mapRect/water/roads/areas;
  eastroad.js east wall removed. Map draws info.roads. Signs with opt.nopoi are skipped by buildPois.
- game/roadtrip.js RoadTrip (game.trip): interact() before vehicles.use, menus (#tripMenu), fishing (#fishUI), races
  (#raceHud, rings, RACES in tripdata.js), travel (#fadeFx), guards/swimmers (CharModel), lake life, voice via
  TRIP_LINES (added to tools/voice_lines.mjs). main.js underwater uses waterAt (river + lake); weather wRect2 (lake).
- Assets: tools/assets.mjs kind 'polyhaven' (api.polyhaven.com/files → 1k gltf + includes → gltf-transform optimize),
  56 ph_* entries in assets/manifest.json; game/resprops.js places ~165 instances (parallel preload) + cullResProps.

SECTION 5 edits + SECTION 6 (Nov 2026) — المدينة الحيّة والشرطة ← وين وصلنا: القسم 6 خلص، بانتظار ملاحظات المستخدم
- Edits: highway median jersey + guard rails removed (double yellow ribbon, lamp poles keep a 0.25 collider);
  MAP_ZONES (highway.js) + souq info.zones painted in MapView.paint; full-map POIs fade in at zoom ≥ ~1.8; gun POI drawn
  as a rifle (canvas), GPS icon ⚔️; #vehHud = health/fuel bars only, speed on cockpit gauge (lights.gauge CanvasTexture,
  Vehicles.drawGauge, only while fpv).
- game/citylife.js CityLife (game.city): LOOPS (two closed paths built with seg/arc/hw; checkpoint slalom ck()), P.lim
  (bend-based), P.stop (traffic light stop indices). Traffic cars are Vehicles entries with V.npc (Vehicles.update skips
  them; use() ignores them); drive(): pure pursuit + obstacle scan + lights + honk + reverse/snap when stuck; far cars move
  kinematically. LIGHTS at x 140/212 (cycle g15 y3 r14; pole colliders in eastroad.js; meshes built at runtime).
  Wanted: crime(n, why, dRep) → stars, units (police cars on LOOPS, shorter direction, then direct seek, officers =
  CharModel walking findPath), seen via world.los (true = clear), lostT → escape, bust() fine + HW.police. Rep in
  rafidain.city.v1 (rep, given, busted, helped, side). Beggars (Walker sit), events ev_thief/ev_child/ev_fight/ev_breakdown.
  Vehicles hooks: g.city.onCarHit(hit, imp), g.city.onExplode(V). citydata.js voices (in tools/voice_lines.mjs).
- game/animals.js Animals (game.animals): dogs/cats/sheep (quad), pigeons/hens (bird), HOMES list, walkStep movement.
- highway.js: «مركز شرطة الرافدين» x 252..268, z -16..6 (HW.police).

SECTION 6 edits + SECTION 7 (Nov 2026) — الأسلحة والقتال والزومبي ← وين وصلنا: القسم 7 خلص، بانتظار ملاحظات المستخدم
- Lake exit: sim/move.js swim uses world.move step 1.2 + auto-climb (edgeT) ; collide.js stepTo from -1e9 and ignores boxes
  already overlapped. districts.js old wall shortened (z 31.2..33.6). style.css hides the stamina bar (still active).
- Cars: vehicles.js MODEL map → psx_* glb (rotated PI, fitted to D.L, tinted), dent() vertex deformation + debris(),
  glass/bumper break, psx_wreck on explode, burnT fire. core/sfx.js plays RES ogg (snd_*), Sfx.glass, Sfx.groan.
  citylife.carjack(V) (npc car → player, angry driver, stars).
- Combat (game/combat.js, game.combat, lobby only): me.armed gates firing (sim.stepPlayer: lobby && !p.armed), inv built
  from Economy (mk/sync every 2 s), equip(id) for 'none'|'qabda'|'khanjar'|weapon|nade. Wheel DOM #wheel (Tab / #bWheel,
  g.slowMo 0.25). Sim hooks set by combat: sim.extHit(p,o,d,maxT) → {t, part, fn(dmg,dir,at,by,melee)} (walkers, peds,
  beggars, officers, animals, vehicles), sim.onBlast, sim.extNear (mines), sim.extAttach (sticky on cars). copFire() at
  ≥2 stars. Shops: info.pois gun/ammo/armor/blade → UI shop. onFire → crime near police.
- Weapons: WEAPONS.qadhif (cls launcher, rocket {speed, grav}, ammo 'rocket'), qabda (fists), makhlab (zombie claws);
  NADES sticky/mine/rocket (blast:true, BLAST()); sim.fireRocket, stepNades (grav per nade, stuck, att, mine trigger,
  rocket direct hit), explode for any BLAST kind + chain; cmd.det (KeyZ / #bDet). gunmodels rpg/rocket/sticky/mine/fists.
  Economy: AMMO.rocket, ITEMS sticky/mine, WPRICE.qadhif.
- Zombie mode: MODES.zombie (rules 'zombie', solo, MODE_ORDER), sim.zw {wave,left,queue,kills,max 10}, startWave/
  spawnZombie (nav node 16–70 m from humans, ZKINDS walker/runner/brute → hp/bodyMul/dmgMul)/tickZombie/zEnd; sim.tdm is
  false for zombie. sim/zombie.js ZombieBrain extends Bot. Ally bots hold near the player (Bot.pickPlan). game/zombies.js
  ZombieModel (Assets.skinned('zombie_city') + AnimationMixer clips walk/run/idle/attack/attack2/hit/die/scream; tinted
  CharModel fallback). HUD top bar shows wave/kills/left. tools/fbx2glb.mjs + assets.mjs kind fbx7z build the zombie glb.
- Fix: hitPlayer/hitNpc no longer reject rays that start inside the quick bounding sphere (point-blank knife/shots).
- resprops.js shopProps() uses souq SHOP_SPOTS to place ph_ weapons/tools in the souq weapon shops.

SECTION 7 fixes + SECTION 8 (Nov 2026) — المحلات والوظائف ← وين وصلنا: القسم 8 خلص، بانتظار ملاحظات المستخدم
- Input.hit uses getClientRects (fixed-position #drv buttons have no offsetParent → driving buttons were dead on touch).
- Voices.amb(id, vol, onEnd): street voices (talk.js, citylife.say, roadtrip.say, jobs.say) — one clear, others ×0.22,
  overall ×0.7, ×0.2 while Voices.mainUntil (quest/mudhif dialogue). Vehicles: fpvLook() shows only cockpit in fpv,
  self-healing body.driving, exit ≤ 9 m/s. Map: icon-only (no area names in lobby), declutter. Quest offer only on map.
- Zombies: ZKINDS walker/rotten(CharModel)/runner/bomber(zboom nade on death)/brute/giant (p.zs hitbox scaling in
  hitPlayer); zombie_city simplified (manifest simplify 0.2), no shadows.
- game/services.js Services (game.services): POIs clothes/barber/gym/food/food2/bread/tea; dressModel() in chars.js
  (per-model material swap, look saved in rafidain.look.v1); disguise clears stars if no cop within 40 m; gym rhythm UI.
- game/jobs.js Jobs (game.jobs): #jobBtn (also KeyJ, registered as a touch control) and #jobHud; taxi/police/deliv
  flows, citylife car .wanted (faster), sellFish to FISHER civ ×1.5. Lines in jobdata.js (voice_lines.mjs).
- Quests: new step fields r (radius), drive (must arrive by car; auto exit), car {type,x,z,yaw} (spawnTemp tag 'quest'),
  fight {foes:[{x,z,gun,pistol,hp,dmg}], msg} → sim bots (holdPos, noRespawn, armed, dmgOut). 8 city quests (city:true).
- eastroad.js: buildings «أزياء الرافدين», «حلاق أبو كرار», «نادي الرافدين للحديد» (pois.js kinds clothes/barber/gym).

SECTION 8 fixes + SECTION 9 (Nov 2026) — الاقتصاد والأملاك والإنجازات ← وين وصلنا: القسم 9 خلص، بانتظار ملاحظات المستخدم
- Roundabout: eastroad.js island r 2.7 (col 157.6..162.4 × 18.6..23.4); citylife LOOPS go straight (U-turns at x 102 / 246).
- Black screen: post.js fx shader guarded against NaN (normal from dFdx, reflect, vpos w); game.blackWatch() reads 4 pixels
  every 120 frames → disables AO/SSR then post. vehicles.camHide(cam) hides a car model when the camera is inside it.
- Economy: WPRICE ×20, AMMO/ITEMS price ×5; quests QMUL 10; jobs pay ×6.
- game/properties.js Properties (game.props): BIZ 8 + HOUSE 4 (houseDoors list indices), sale boards (CanvasTexture), POIs
  prop/propOwn, save rafidain.props.v1 {own:{id:{lvl,workers,furn,rent,till}}, t}, accrue() offline ≤ 6 h, till cap 1 h.
- game/achievements.js Achievements (game.ach): ACH 24 from stats() (quests/jobs/city/zombie best rafidain.zombie.v1/props/
  coll/gym/looks), 40 golden prayer beads at seeded nav nodes (rafidain.ach.v1), Progress.mark('coll'|'props'|'jobs').
- ui.buildProgress shows properties, beads, achievements.

SECTION 9 edits (Nov 2026) — دواخل المحلات ← وين وصلنا: بانتظار ملاحظات المستخدم، بعدها القسم 10
- Real cause of the black world: gfx/reflect.js env probe rendered the cube with scene.environment = its own previous PMREM
  (feedback → Inf/NaN after minutes). Now captures with weather.envRT.texture.
- tex.js sign(): font auto-shrinks to fit (maxW = w − 0.42h).
- world/maps/interiors.js: INTERIORS (9) built underground at y = IY (−60), row at z −340 (interiorBox), furniture per kind,
  bath(), B.light lamps; invisible door collider. game/interiors.js Interiors (game.interiors): enter/leave with fade,
  me.inside (sim out-of-map kill uses −70 then), Walker NPCs from interiordata.js (INT_NPC dialogs + OWNER_LINES, voiced),
  actions → services/props; fog capped inside; services skips POIs that have a door (hasDoor).

SECTION 10 (Nov 2026) — الأرباح ← وين وصلنا: القسم 10 خلص، بانتظار ملاحظات المستخدم
- Android: app/.../Ads.java (rewarded, rewarded interstitial, native overlay NativeAdView over the WebView in a FrameLayout
  root, UMP consent first). Bridge: adHas/adShow/adReal/nativeShow/nativeHide/nativeRefresh → window.__adDone(tag, got).
  Gradle: play-services-ads 23.3.0, UMP 3.0.0, android.useAndroidX=true, BuildConfig.ADS_REAL + manifest placeholder
  admobAppId from -PadsReal; workflow passes adsReal=true only when the commit message contains [ads-real].
- JS: core/ads.js Ads (daily cap 25, browser simulation in testMode, syncNative() places the card over visible .natslot —
  pause menu + end screen; body.android class). game/monet.js Monet (game.monet): daily 7-day streak (rafidain.daily.v1),
  offer bar #adOffer (quest ×2, hospital refund, zombie revive once per wave), matchEnd button + rewarded interstitial with
  5 s intro & skip (≥ 6 min apart, not within 3 min of another ad).

SECTION 10 fixes (Nov 2026) — مركبات صلبة، تكسّر 10 درجات، شرطة سان أندرياس، جبال ← وين وصلنا: بانتظار ملاحظات المستخدم، بعدها القسم 11
- Black world (again): a dented car (computeVertexNormals on collapsed triangles → zero normals → NaN pixels) captured by
  the env probe; PMREM spread the NaN over the whole environment. Fix: vehicles/debris roots carry userData.noProbe and
  reflect.hide(true, true) hides them during probe capture; fixNormals() after denting; blackWatch first drops the probe
  (scene.environment = weather.envRT) and now also runs without post-processing.
- world/collide.js: World.dyn oriented boxes {x,z,fx,fz,hl,hw,y0,y1,br,ref,off} used by overlap (skip with F.DYN=64),
  move (step-up / block / stand on top → res.dyn), groundBelow, dynPush(pos,r,h), ray (opt-in with F.DYN in skipFlags).
  sim/move.js: p.standOn = res.dyn; findLedge rays use 70 (climb onto cars).
- vehicles.js: mkBoxes (lower body + cabin; truck 3, bike/tuk 1, boats none), syncBoxes every frame (driver's own car off),
  carry() moves/rotates the player standing on a car (also when citylife moves it). 10 damage stages STAGES/POWER/stageOf,
  onStage(k): 2 dent · 3 bumper · 4 headlight · 5 glass · 6 smoke · 7 hood flies · 8 heavy smoke+sputter · 9 black smoke,
  tail lights · 10 fire → explode (~5.5 s). HUD: 10-segment bar. Crash damage once per 0.45 s ((imp−6)×1.15). Stuck-inside
  escape, rotate-off-wall. repair() rebuilds + re-applies the glb model. Garage = Pay 'n' Spray when wanted.
- citylife.js police (GTA SA): crimes only give stars when witness(P) (foot cop 45 m / police car 75 m / heli 95 m with LOS);
  'cop' as 4th crime arg = victim is police (always counts). 6 stars; force(): ★1-3 police, ★4 SWAT (black SUV), ★5 FBI,
  ★6 army (green pickup); units [0,1,2,3,4,4,5]; nearby patrol converts to a chase unit; mayShoot() ★2+ or ★1 when armed;
  ★3+ ramming + police helicopter (heliOn/updHeli/heliHit, searchlight, shoots from ★5, can be shot down, crashes).
  Guards (2 at the station, 2 at the checkpoint), 2 parked police cars (lockpick → onTheft), 2 patrol cars in traffic
  (carjack). Stars flash when unseen; lost after 8 + 5×stars s. cops() feeds combat.people / copFire / pushBodies (solid).
  CharModel has no die(): dead cops animate via m.update({alive:false}).
- Civilians killed by the sim (npcDie) now count as a witnessed-check crime in the lobby.
- gfx/mountains.js buildMountains(bounds, extra): ridged-noise rock strips (vertex colours, flat shading) around the map edge
  + low hills across the Tigris; added in Game constructor when info.bounds is wide.

SECTION 11 (Dec 2026) — المدينة المطفأة، البداية ← وين وصلنا: القسم 11 خلص، بانتظار ملاحظات المستخدم، بعدها القسم 12
- World: world/maps/dcdata.js (DC positions, three-free) + darkcity.js buildDarkCity(B, {T, vis, MAT, F, signs}) called
  from souq.js. Region x −404…−100, z −88…34 (info.bounds now [-400, …], mapRect −402). Gate «باب المطفأة» cut in the old
  Baghdad wall (districts.js wall split z 19.4/30.6; souq col split z 21.4…28.6). shack(), hollow() (enterable rooms),
  tinRoof, fireBarrel (only night light), poles/wires, burnt cars. Den, crow compound, prison (cells: runtime iron-bar
  doors = World.dyn boxes, opened by dark.openCell; S.cells persists), HQ, farms. Nav lines + link to souq nav at the gate.
- game/dark.js Dark (game.dark): dim (weather.dim → hemi/amb/sun ×, fog lerp to grey), populate() 9 folk + PATROLS 5 +
  GUARDS 7 crows (Walkers 'masked'); updCrows suspicion meter (#dcEye); disguised() = services look outfit 'dc'
  (services.wearDC, clothes menu item 90k); disguised players only raise suspicion when armed / running near / in
  restricted() zones. alarm() → crows become sim bot foes (mkFoe). Story engine: DSTORY steps go/talk/give/follow/wait/
  photo/stealth/choice/chase/fight/free/escort/search/points (+car, time, night, spawn, carryWho, pay, item, act, power).
  Dialogs via quests.play with '@actor' who (quests.civ/persona patched); HUD in #qTrack; map marks via maps.marks.
  Save rafidain.dark.v1 {done, flags.hamza 'saved'|'chased', cells, power}. Progress.mark('story'|'side', id).
- vehicles: temp cars with V.keep aren't culled at 70 m; no theft toast for temp cars.
- voice: tools/voice_lines.mjs adds darkdata (1542 lines total). civilians: look 'woman' and 'hamza'.

SECTION 11 FIXES (Dec 2026, build b48) — ملاحظات المستخدم على b47 ← وين وصلنا: الإصلاحات خلصت، بانتظار التجربة، بعدها القسم 12
- Renames: district «محلة الجهاد», gate «بوابة حي الجهاد», souq map «محلة المجاهدين» (+ «السوق» area). Villains:
  foreign invaders of unnamed origin (DPER inv/inv2/officer, look 'invader', English voices e1/e2/e3 = en-US-Guy,
  en-GB-Ryan, en-US-Davis) + traitor mercenaries (merc/merc2/jaber, Arabic). darkdata EN{} = Arabic translations:
  quests.next shows translation + small English line; dark.sub() bottom bar #dcSub for street barks. INV_LINES/MERC_LINES.
- dark.js enemies: addCrow(x,z,{who}) → same Walker fights when exposed: hostile(C) arms it (civ.arm), updEnemies (max
  3 shooters, bursts of 3 / pistol single, reload pause + bark, strafe, chase last seen, cool down after 12 s far).
  Damage 5–8, accuracy ~0.2×(1−d/42). combat.hurtVillain (w.villain): no crime, w.ehp, dark.hitVillain/killVillain.
  Mission fights spawn these walkers (A.foes = crows). sim-bot mkFoe removed.
- Hamza persistent sitting at HAMZA_SEAT (spots()/want()/hamzaHere()). Follow: waits seated until you are 10 m away,
  grace 6 s, fail <near/2 for 3 s, >far+3 for 10 s, lookbacks 9–14 s seen <18 m with LOS 1.2 s; HUD .qf distance chip.
- ds3 'home' step (tickHome/goHome): mother runs to kid, cine, walks to a house door ~16 m away scolding (home.scold
  barks), both enter (houseDoors.enter), hide[mom] 150 s, then reward. Kid look 'kid' scale 0.64. Escort teleports a
  stuck follower behind the player after 4 s at >16 m. runStep with no lines skips the fake '(...)' cine.
- Hints: step.hint → dark.tip() once (#dcTip, S.hints). quests: walking within 5 m of a souq quest giver offers it;
  Q.marks() '!' on maps. Map outside = mountains colour.
- world/maps/northroad.js «طريق الشمال»: asphalt z −62…−54 from DC street x −143 to x 166, joins eastroad north street
  (eastroad wall split at x 154…166; darkcity north pocket col removed). In SOUQ_INFO.roads.
- Also this round: car lights rebuilt (fitLights raycast, glow sprites, night beam + siren light), driver lines, jobs
  button touch fix, ad ✕ fix, pause ad replaces test-mode button, hospital fee 5% (150k…10M), positional voice falloff.

FEEDBACK ROUND (Dec 2026, build b49) — ملاحظات b48
- Car lights: model cars hide head/tail boxes (no detached strips on crash); glow sprites + white core = lantern glow from the lamp.
- Ads: Ads.OFF = true (test ads paused, body.adsoff hides .natslot). #dcEye smaller, at top.
- Jobs: #jobBtn round side button (✓ start / ✕ end), centre panel removed; #jobHud tiny timer; stage hints as toasts.
- ui/passed.js missionPassed(): letterbox + «أُنجِزَتِ المهمّة!» + reward + WebAudio fanfare (dark & souq quests).
- Driving: steering a bit sharper, engine braking when gas released (3.2 m/s²), car stops on exit, crash push/spin (V.pvx/pvz/spin).
  Player horn = sustained two-tone synth (hornStart/hornStop) → city.onHorn: honk twice at a stopped car → it dodges round (c.dodge,
  lateral offset) and rushes. crashFx: walkers turn/flee + 'crashSeen'; hit driver rushes off honking or stops angry.
  takeAbandoned(): an unsaved car left 60 s gets taken by a civilian and joins traffic. homeBike(): a motorbike next to you on spawn.
- NPCs: standing souq civs turn their body to face you (<5.5 m) and back; dark actors too. Souq civs killable (combat.hurtCiv,
  110 hp, respawn after 3 min when you're away); peds/cops 110 hp, headshot ×1.8. Killed story actor → hidden 150 s, owning
  mission fails. Beggars watch you, reach out, cower at weapons, bless after alms. Street talker: one topic per session, then greetings.
- dark.civOf('@inv') falls back to the nearest guard of that type (checkpoint cine). NPC draw distance raised (low 40/med 52/high 72).
- gfx/mountains.js buildGroundFill(): dirt cells wherever nothing is below (not over rivers) — no more white gaps.

SECTION 12 (Dec 2026, build b51) — محلة الجهاد الختام + حرب الأحياء + الفصل الثاني 1–5 ← وين وصلنا: خلص، بانتظار تجربة المستخدم، بعدها القسم 13
- darkdata2.js: personas (ibrahim/mohammed/saif allies, dealer, broker e4=en-GB-Thomas, badpharm, abuarees, commander, trucker,
  mazhar, fisher, shepherd, fahad, pumpboy), EN2 translations, DSPOT2, ZONES (east/mid/west/hq), RAID_LINES, missions dc6–dc14
  and rt1–rt5 (ch: 2, req chain dc5→…→dc14→rt1…rt5). Merged into darkdata (DPER/EN/DSPOT/DSTORY).
- darkx.js (installDarkX on Dark.prototype): mkProps (wedding/lab/fakecheck/tanker, with W.dyn blockers), guests + scatter,
  burn/ash/fires (fx.syncFires), heli searchlight (detect → 3 foes), allies (follow, shoot hostile crows via combat.hurtVillain,
  excluded from player's bullets: w.ally), zones + raids (every 5–8 min after dc12 until dawn; defend 180 s or lose; retake events).
- dark.js step fields: gun, extras, props, guests, allies, heli, spawnAtChase, fight.waves/zone/scatter, points.fire/seq, boom,
  sayIf (by hamza flag), dawn. dawnDone(): all zones ours, power on, no patrols, more folk, house 'hdc' via props.grantFree.
- Settings.subs on/big/off (sound tab) → body.subs-big/subs-off; quests cine + #dcSub obey it.
- Test: /home/claude/work/t/s12.mjs <ids> <predone> runs missions automatically (all 14 pass).

SECTION 13a (Dec 2026, no build sent — user: «لا تجرب اللعب حتى اقول لك جرب… ولا ترسل نسخة حتى نكمل اخر قسم»)
- Fixes: ds7 fight step spawns Abu Salah's car (dark.js keeps an existing same-type dquest car); pushBodies makes alive civs solid;
  updEnemies separates hostile walkers ≥0.75 m; combat.corpse/updCorpses keeps dead walkers animating 2.5 s so they fall.
- world/maps/northdata.js (pure): N {rect [-260,-1660,520,-1160], gorge z −1560…−1500 floor y −34, bridge x 80 (mid −1546…−1514),
  oldBridge x −200, ew/ns streets, airport, village, base, ridge, supply road, sniperNest, spawn}, SOUTH_AIR (x 700…796, z −70…−56), inNorth().
- world/maps/north.js buildNorth(B,H) (called from souq.js): snow floor split by the gorge, stepped rock walls, frozen river, rocks,
  bridge ends static + middle deck colliders recorded in W.northDeck (disabled at runtime by zeroing bf y), arch middle drawn at runtime,
  old stone bridge, snow city (blocks of 2–5 floor buildings, shops → POIs), north airport, village, supply road, base, sniper nest,
  south airstrip, nav nodes (one connected component). Visual-only randomness uses Rv() so server/client colliders match.
- mats: snow, snowDirty, ice, rockGrey, rockDark. mountains.js: palette 'snow'; buildGroundFill tint. weather.js: 'snow'/'snowNight'
  presets (rain particles with shape uniform → flakes), setZone('north') maps the cycle (night → snowNight) and restores on leave.
- vehicles.js: VT.plane (kind 'plane'), mesh, flight(): throttle thrL, takeoff when speed > ~24 m/s and camera pitched up, pitch follows
  camera, roll/yaw from steer, stall, crash on hard landing/obstacle, can't exit in air, HUD altitude/speed/throttle; planeEdge() transit.
- game/north.js North: snow mountains + fill, north MapView (ground 'snow', gorge/ice zones), region switch (map + weather + banner),
  north folk (12 + 5 villagers), parked planes at both airports (V.keep), kiosk flights (after rt6, 50k), bridge span halves, collapse()
  cinematic (g.cine, #nCine letterbox, camera path), convoys (mkArmor tank/apc/truck; tank swaps to the CC0 'tonk' glb if present),
  mine boom, sniper glint sprite. Persist: localStorage 'rafidain.north.v1' {bridge:'up'|'down', flights}.
- drone.js: startKami/endKami/kamiControl (always forward, steer by look/stick, jump = faster, crouch = slower, impact by ray).
- game/darkn.js installDarkN: step types fly, guards, officerCar, detonate, convoy, sniper, drone, fires; photo.at; wantAlso; sniper
  excluded from suspicion/hostile. darkdata3.js: personas pilot/hazem/elder/sniper, DSPOT3, EN3, NORTH_BARKS, missions rt6 (ch 2 #6)
  and nf1–nf6 (ch 3). Voice lines 1913.
- assets: zipfile .glb now treated as a model; tonk_base/tonk_turret (OGA tonk.zip, CC0).
- Not tested in play (by request). Next: 13b — helicopter, ring A 7–12, two traitors, 6 north side missions.

SECTION 13b (Dec 2026, build b52 sent) — section 13 complete
- vehicles.js: VT.heli (kind 'heli'), mesh with rotor/tailRotor, heliFly(): gas = climb, brake = descend, steer = yaw, camera pitch
  down = forward; rotor spin-up (V.rpm), gentle landing or crash, auto-descend without pilot, planeEdge transit. FIX: the 13a prop
  line had broken the update else-if chain (planes never got physics) — rotor/prop spin now after the chain. Air vehicles keep
  getting physics while V.air even at speed 0.
- northdata: heliPad (N + SOUTH_AIR), fuel, hospital, site (Salwan), outpost, hill. north.js builder: pads, fuel tanks, field
  hospital tents, Salwan's yard (T-walls, crane, office container + desk), west outpost, hill position, woodpile; edge rocks now
  solid (R-driven); nav nodes for all new areas; ns-street nodes reach the south bank (fixed huge detours).
- game/north.js: parked helis, radar (rotating dish, dyn collider, blowRadar → falls, persists S.radar), roadblock, convoy halt,
  north folk barks (NORTH_FOLK: general / mukhtar / salwan / after-bridge).
- darkn.js: steps clear (silent takedowns, fail if alarm), hold (survive timer, spawns, leave = fail), drop, roadblock,
  detonate.prop 'radar', convoy.halt; RESIDENTS always present; sniper LOS tries 3 eye offsets (canopy posts).
  combat: melee on an unaware villain = silent kill (w.silent; nearby guard with LOS still raises alarm). darkx.spawnAllies(list).
  dark.js: follow texts use the followed persona's name; ch 4 labels.
- darkdata3: personas ammar/yousif/ali (allies), mukhtar, salwan, ummfarah, ummsami, sami, woodman, doctorN, fuelguy, driverN,
  ummali, soldierN, medic, nfolk; missions nf7–nf12, tr1–tr2 (ch 4), ns1–ns6. Voice lines 2031.
- weather: snow fog lighter (0.0072 / night 0.0095). Collapse cine camera now inside the gorge.
- Tests: /home/claude/work/t/s13.mjs <ids> <predone> (all 21 pass), fly.mjs / fly2.mjs (plane + heli), cine.mjs, nshot.mjs.

## Section 14a (b54)
- Audio: bed bus (mus/amb/eng) + Audio.mixTick ducking; voices never overlap (amb skipped while talking), HEAR 34 fade; adhan by distance
  to mudhif; passed.js fanfare(big) Hijaz oud/ney/daf. Slots (slots.js): save points, 3 slots, +6h, autosave setting.
- dark.protects(w) (only during a mission); killed actors respawn after 150s. Scope default x4 + cycleScope via ammo tap.
- Sequential story map marks; brawls.js 6 one-time brawl cutscenes; citylife events paused during dark missions.
- darkdata4: nb1–nb12, tr3, tr4; darkn steps heliTo, drones, mines, airdrop, escortV, persuade. Plane pitch/roll NaN guard.
- Tests: s14.mjs (all ring B pass), sys.mjs (slots/brawl), sc.mjs (scope).

## Section 14b (b55)
- N.rect z0 -1660 → -1900; N.C (northdata): line (trench, gaps, bunkers), road x=234, croad z=-1834, tower, guns, ammo, comms,
  gully (z -1818..-1802, y -6, stairs both ends hugging south wall, bridge at road), snow, pad, fort, sabri (city west).
- world/maps/north.js: zone C builder + nav (gully floor nodes at y -6 = separate component by design); fence() helper (chain-link
  visuals, same collision) now used for depot/prison/jammer/site/ammo/comms fences.
- game/northc.js (installNorthC(North.prototype)): tower+beam (fall), 4 howitzers (shelling flashes/rumble), comms mast (fall),
  ammo wreck, enemy helis parked at pad (V.enemyHeli), fort flag canvas (invader → Iraqi when S.fort='ours'). blowProp routes
  tower/guns/ammo/comms/helis → blowC.
- darkn: st.beam (searchlight alarm), st.fortFlag; convoy.road name. dark.js: m.storm / st.storm (weather 'blizzard', reverted on
  cleanup), st.clearSky. weather.js: PRESETS.blizzard + gust wind.
- darkdata5: rc1–rc12, tr5 (Sabri, giver ummsami), tr6 (Firas, giver soldierN). NORTH_FOLK nizar/rayyan/sabri/firas/free.
- Tests: s15.mjs (all 14 pass), cshot.mjs / bz.mjs shots, probe4 (nav) / probe5 (positions) clear.

## Section 14c (b56) — the ending
- quests.js: non-repeat souq quests available only after dark S.done.rc12; completion → dark.gwChanged() (also after brawls).
- finale.js (installFinale(Dark)): gw() goodwill (quest weights city5/hit4/lost2/other3 + brawl 2, NEED 70 pts = 100%), available()
  filters m.gw; want(): hamza hidden from fz1 on, cellmate while S.jail, sheikhA fz3–fz4; jail (S.jail, bars as W.dyn, closeCell,
  toCell, enforce every 1s, restored on start), crowd (ambient walkers + Audio.babble), quarry camp (mkArmor + dyn colliders),
  atChase actors, hamzaShot, hurt, sky, ending (S.ended) + credits overlay (onFinish fz6). combat.equip blocked while jailed.
- dark.js: m.quiet missions (no reward/fanfare), onFinish hook, ch 5 labels, extras skip the player's own ally character.
- darkdata6.js: fz1–fz6 (HW values copied to avoid three import for voice tools). streettalk: 6 'need: ended' talks.
- progress story total 68. Tests: s16.mjs (fz1–fz6 pass), gw.mjs (gate), fzv.mjs (shots).
