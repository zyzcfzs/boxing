# Ringside Boxing

A desktop, single-player 3D boxing game. Fight a six-round match or train in an endless gym session against an adjustable opponent. All five boxers, both venues, textures, and sound effects are generated locally. There are no downloads, accounts, analytics, build tools or runtime dependencies.

## Play locally

1. Extract the ZIP into one folder. Keep the `css` and `js` folders alongside `index.html`.
2. Open `index.html` in a current desktop browser with WebGL and hardware acceleration enabled. No server is required.
3. Read the short tutorial or choose **Skip tutorial**. Use the arrows beside **Difficulty** to switch between Easy and Difficult.
4. Pick **Match** or **Sparring**. Select your boxer with the arrows and choose **Start fight**. The game randomly draws one of the other four fighters. **Restart** and **Rematch** keep the pairing. Choose **Change boxer** after a fight for a fresh draw.
5. Press **W** to close the gap. Try **J**, then **K** as the first glove comes back. Hold **F** while punching to work the body.

The browser unlocks audio on the first click or keypress. The speaker and fullscreen controls are at the top right of the menu. Press **Esc** or **P** to pause a bout. If you switch windows, the game pauses automatically.

## Publish with GitHub Pages

1. Create a GitHub repository or use an existing one. Upload the **extracted contents** to the root of its `main` branch. The root should contain `index.html`, `README.md`, `css/` and `js/`.
2. Open **Settings → Pages** for the repository.
3. Under **Build and deployment**, choose **Deploy from a branch**. Select **main** and **/ (root)**, then save.
4. Once GitHub finishes deploying, open the address shown on the Pages screen. A project site usually lives at `https://USERNAME.github.io/REPOSITORY/`.

You can also use the `docs/` publishing folder by placing the same files inside it and choosing **/docs** in Pages. All game paths are relative. Preserve filename case and directory structure. No bundler or server-side rewrite is needed.

## Controls

Keyboard and mouse work together. Each punch uses a fresh press. Hold movement and guard inputs as needed.

| Action | Keyboard | Mouse |
| --- | --- | --- |
| Advance / retreat | W / S or ↑ / ↓ | |
| Circle left / right | A / D or ← / → | |
| Left jab | J or Q | Left click |
| Right cross | K or E | Right click |
| Left hook | U | Left click and drag sideways |
| Right hook | I | Right click and drag sideways |
| Uppercut | O | Click either button and drag up |
| Target body | Hold F while punching | Hold F while clicking |
| Guard | Hold Space or Shift | Hold middle, or both primary buttons together |
| Slip | C or left Ctrl with A / D or ← / → | |
| Get up | Tap keys repeatedly | Click repeatedly |
| Skip rest | Space or Enter | Select Next round |
| Pause / resume | Esc or P | Select the pause button, then Resume |
| Browse fighter selection | ← / → | Select the arrows |

Start a quick drag as you press the mouse button. Move about 30 pixels within the first 135 milliseconds of the press. Use a stationary click for a straight punch. Press both buttons together for guard. If your browser reserves a Ctrl shortcut, use C to slip.

## Training and competition

- **Sparring** has an elapsed timer and live statistics. Health regenerates after a short break in the action. Knockouts are disabled. Use **Pause → Restart** to reset or change **Difficulty** in the pause menu and resume.
- **Match** has six 2-minute rounds with 30-second recovery breaks. Skipping a break awards its remaining recovery. A fresh round resets the knockdown count for the three-knockdown rule.
- **Easy** gives you more time to react, but the bot can now block repeated jabs, throw short combinations and punish an open guard. **Difficult** presses harder when you tire, reads repeated attacks and looks for slips and counters. Vary your punch selection and use footwork to recover.
- **Health** uses the upper bar. **Stamina** uses the gold bar. Fatigue slows footwork and punches and reduces power. A depleted guard breaks. Release guard and stop throwing to recover faster.
- **Timing** matters. Hooks and uppercuts work best in close. Head strikes can stun. Body shots cost your opponent more energy. Connect successive clean strikes for a small combo bonus. Catch an impact just as you raise guard, or slip a head punch, to open a counter window.
- **Knockdown** starts a ten-count. Tap until the meter fills. Both fighters must beat the count. A failed recovery is a KO. Three knockdowns in one round or the damage limit triggers a TKO. The final blow plays again in slow motion.
- **Scoring** uses three simulated judges. They emphasize effective damage, clean punch volume and defense respectively. A round usually scores 10–9, with an additional point off for each net knockdown. Even rounds can score 10–10. The HUD shows totals for completed rounds in player–opponent order. Pause during a match for the scorecard.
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
- The ring stays loaded as the camera moves. Ropes and posts become translucent where they would obscure the fighters. Low and Medium use simpler meshes during bouts and retain detailed models in the preview.
- If the graphics context is interrupted, wait for the browser to restore it. Resume from the pause menu. If WebGL is unavailable, check hardware acceleration and restart the browser.

## Project map

| File | Responsibility |
| --- | --- |
| `index.html`, `css/style.css` | Desktop layout, overlays, menu, and local script loading |
| `js/main.js` | Boot progress, context restoration, animation loop and fixed 120 Hz accumulator |
| `js/engine.js` | Vector and matrix math, GLSL, reusable WebGL buffers and instance batches |
| `js/meshes.js`, `js/venues.js` | Parametric meshes, procedural canvas textures, ring, gym, arena and crowd |
| `js/boxer.js` | Roster, punch definitions, shared contact paths, skeleton and two-bone inverse kinematics |
| `js/renderer.js` | Camera tracking, fighter previews, projection and scene composition |
| `js/game.js` | Collision, stamina, scoring, knockdowns, replay and bout states |
| `js/ai.js` | Bot state machine and `AI_LEVELS` tuning object |
| `js/input.js`, `js/audio.js` | Input buffering, mouse gestures and procedural Web Audio |
| `js/ui.js`, `js/storage.js` | Menus, tutorial, scoreboards, settings and local saves |

The scripts use the order in `index.html` so local play works without module loading or network requests. Tune the two AI profiles at the top of `js/ai.js`. Reaction times, wind-ups, contact windows and recovery values are in seconds.
