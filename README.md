# Ringside Boxing

A single-player 3D boxing game for desktop browsers. Use the mouse or keyboard for menus and the keyboard for all boxing actions. Fight three 3-minute rounds or train in an endless gym session against an adjustable opponent. All five boxers, both venues, textures, and sound effects are generated locally. There are no downloads, accounts, analytics, build tools or runtime dependencies.

## Play locally

1. Extract the ZIP into one folder. Keep the `css` and `js` folders alongside `index.html`.
2. Open `index.html` in a current desktop browser with WebGL and hardware acceleration enabled. No server is required.
3. Click **Next** or **Skip tutorial**, or use **Enter** and **Esc**. Use **↑ / ↓** or **Tab / Shift+Tab** to move the highlight. Press **Enter** to choose an item. **Esc** goes back.
4. Select **Match** or **Sparring**. Click the arrows or use **← / →** to browse boxers, then choose **Start fight**. To switch between Easy and Difficult, highlight **Difficulty** and press **Enter**. A new fight draws one of the other four boxers at random. Restart and Rematch keep the same pairing.
5. Hold **W** to get in range, then tap **J** and **K** in sequence. Try **Z** or **C** as the other boxer winds up. Follow a successful slip with a quick counter.

The first button click or keypress unlocks audio. Use the sound and fullscreen buttons at the top right. Click the pause button or press **Esc** or **P** to pause a bout. Switching windows pauses the game automatically.

## Publish with GitHub Pages

1. Create a GitHub repository or use an existing one. Upload the **extracted contents** to the root of its `main` branch. The root should contain `index.html`, `README.md`, `css/` and `js/`.
2. Open **Settings → Pages** for the repository.
3. Under **Build and deployment**, choose **Deploy from a branch**. Select **main** and **/ (root)**, then save.
4. Once GitHub finishes deploying, open the address shown on the Pages screen. A project site usually lives at `https://USERNAME.github.io/REPOSITORY/`.

You can also use the `docs/` publishing folder by placing the same files inside it and choosing **/docs** in Pages. All game paths are relative. Preserve filename case and directory structure. No bundler or server-side rewrite is needed.

## Controls

Click the on-screen buttons or use the keyboard to navigate, pause, resume and skip breaks. Movement, punches, guard, slips and getting up after a knockdown are keyboard-only. Use a fresh keypress for each punch or slip. Hold movement and guard keys as needed.

| Action | Keys |
| --- | --- |
| Advance / retreat | W / S or ↑ / ↓ |
| Circle left / right | A / D or ← / → |
| Left jab | J or Q |
| Right cross | K or E |
| Left hook / right hook | U / I |
| Uppercut | O |
| Target body | Hold F while punching |
| Guard | Hold Space or Shift |
| Slip left | Z |
| Slip right | C |
| Get up | Tap keys repeatedly, such as alternating J and K |
| Skip rest | Space or Enter |
| Pause / resume | Esc or P |
| Move through menus | ↑ / ↓ or Tab / Shift+Tab |
| Confirm / go back | Enter / Esc |
| Browse boxers or tutorial pages | ← / → |
| Adjust a highlighted setting | ← / → |
| Scroll long screens | Page Up / Page Down |

Slips work from a standstill and in motion. Each costs 8 stamina and requires at least 9 stamina to start. A slip lasts 0.43 seconds, with 0.68 seconds between starts. A tap up to 0.12 seconds before recovery finishes can be buffered. Body shots can still land.

## Training and competition

- **Sparring** has an elapsed timer and live statistics. Health regenerates after a short break in the action. Knockouts are disabled. Use **Pause → Restart** to reset or change **Difficulty** in the pause menu and resume.
- **Match** has three 3-minute rounds with 30-second breaks. Both boxers start every round with 100 HP and zero knockdowns for that round. Skipping a break gives the same stamina recovery. Fight totals and the judges’ scores carry over.
- **Easy** gives you more time to react, but the bot can now block repeated jabs, throw short combinations and punish an open guard. **Difficult** presses harder when you tire, reads repeated attacks and looks for slips and counters. Vary your punch selection and use footwork to recover.
- **Health** uses the upper bar. **Stamina** uses the gold bar. Fatigue slows footwork and punches and reduces power. A depleted guard breaks. Release guard and stop throwing to recover faster.
- **Timing** matters. Hooks and uppercuts work best in close. Head strikes can stun. Body shots cost your opponent more energy. Connect successive clean strikes for a small combo bonus. Catch an impact just as you raise guard, or slip a head punch, to open a counter window.
- **Knockdown** occurs at zero HP. Fill the recovery meter before the referee finishes the ten-count. Holding a key counts once. A missed count is a KO. The CPU gets up from ordinary knockdowns. The fight clock stops during the count and recovery.
- **TKO** occurs when the same boxer goes down a fifth time in one round. Total damage does not trigger a separate stoppage.
- **Direct KO** is rare. Each unblocked hook or uppercut to the head that reduces HP to zero has a 1 in 200 chance of ending the fight immediately. This applies to both boxers. The fifth knockdown always takes priority as a TKO. The finishing blow plays again in slow motion.
- **Scoring** uses three simulated judges. They emphasize effective damage, clean punch volume and defense respectively. A round usually scores 10–9, with a point deducted for each net knockdown and a minimum score of 7. Even rounds can score 10–10. The HUD shows totals for completed rounds in player–opponent order. Pause during a match for the scorecard.
- **Decision** is unanimous when all three judges agree, split when two favor one fighter and the third favors the other, or majority when the third scores a draw. If neither fighter wins two cards, the match is a draw.

| Boxer | Specialty | Suggested approach |
| --- | --- | --- |
| Marcus Reed | All-rounder | Mix jabs and crosses with short counters. |
| Diego Vega | Swarmer | Step inside and link hooks. |
| Ren Sato | Out-boxer | Circle at the edge of jab range. |
| Leon Okafor | Slugger | Wait for an opening before using a power punch. |
| Luca Moretti | Counter-puncher | Time a block, then answer with a cross. |

## Saves and troubleshooting

- Settings, tutorial preference, boxer, difficulty, career records and the last 20 match scorecards stay in this browser. Career stats count completed matches. KOs include technical knockouts. Sparring never changes career stats.
- Saves use the versioned `ringside.boxing` localStorage entry. Browser profiles, local files and hosted origins can have separate saves. Some browsers restrict storage on local files. When storage is blocked, progress lasts for the current page session. An incompatible save version resets to defaults.
- **Settings → Reset all data** asks for confirmation before removing this game's records and preferences.
- For slower graphics, choose **Low** in Settings and close other GPU-heavy tabs. The renderer scales resolution to device pixel ratio and sustained frame load. WebGL 2 is preferred. WebGL 1 runs with or without the instancing extension.
- The ring stays loaded as the camera moves. Ropes and posts become translucent where they would obscure the fighters. The renderer skips offscreen spectators and uses smaller meshes at fight distance under load. Motion is interpolated between 120 Hz simulation steps. The preview retains detailed models.
- If the graphics context is interrupted, wait for the browser to restore it. Resume from the pause menu. If WebGL is unavailable, check hardware acceleration and restart the browser.

## Project map

| File | Responsibility |
| --- | --- |
| `index.html`, `css/style.css` | Desktop layout, overlays, menu, and local script loading |
| `js/main.js` | Boot progress, context restoration, animation loop and fixed 120 Hz accumulator |
| `js/engine.js` | Vector and matrix math, GLSL, reusable WebGL buffers and instance batches |
| `js/meshes.js`, `js/venues.js` | Parametric meshes, procedural canvas textures, ring, gym, arena and crowd |
| `js/boxer.js` | Roster, punch definitions, shared contact paths, skeleton and two-bone inverse kinematics |
| `js/renderer.js` | Pose interpolation, camera tracking, fighter previews, projection and scene composition |
| `js/game.js` | Collision, stamina, scoring, knockdowns, replay and bout states |
| `js/ai.js` | Bot state machine and `AI_LEVELS` tuning object |
| `js/input.js`, `js/audio.js` | Keyboard boxing controls, command buffering and procedural Web Audio |
| `js/ui.js`, `js/storage.js` | Menus, tutorial, scoreboards, settings and local saves |

The scripts use the order in `index.html` so local play works without module loading or network requests. Tune the two AI profiles at the top of `js/ai.js`. Reaction times, wind-ups, contact windows and recovery values are in seconds.


## Optional tests

With Node.js 18 or newer, run `node --test tests/bout.test.cjs` from the project folder to check match timing, round resets, knockdown recovery, KO and TKO outcomes, sparring and animation interpolation. Playing the game only requires a desktop browser.
