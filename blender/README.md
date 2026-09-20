# Blender workspace

This folder is the local production workspace for the Fly Producer Reel scene.

- `assets/`: reusable, license-checked Blender assets and asset-library files.
- `projects/`: editable `.blend` scene files.
- `renders/`: generated frames and movies; ignored by Git.
- `cache/`: simulations and temporary caches; ignored by Git.

Use relative paths inside `.blend` files. Keep source/license notes beside every third-party asset. The live web application remains the control and timing verifier; Blender replays the same recorded performance events for the final character animation.

## Visual environment milestone

`scripts/blender/build_visual_environment.py` reproducibly builds the static
hero scene from `fly_studio_master.blend`. The v05 composition keeps the fly,
physical synth and two speakers dominant, while a rectangular rug, baseboards,
one dark window and broad acoustic panels make the background read as a room.
The back wall is behind the fly, the right wall is on its right, and the front
remains open for the recording camera.

The generated files are:

- `projects/fly_studio_environment_v05.blend`
- `renders/environment_hero_v05.png` (1600 × 900 preview)

Run from the repository root:

```bash
/Applications/Blender.app/Contents/MacOS/Blender \
  -b blender/projects/fly_studio_master.blend \
  --python scripts/blender/build_visual_environment.py
```

This milestone is environment and composition only. Character rigging, natural
motion and event/data binding are deliberately separate later stages.

## Piano animation proof

The first motion-only proof is deliberately independent of music and neural
data. `export_animation_pose.mjs` uses the same tested six-leg IK controller as
the browser, pins four support feet, and moves the two forelegs through
minimum-jerk approach/contact/release paths. `build_animation_preview.py` binds
those poses to the real 69-part Blender hierarchy, presses the matching key
objects, and adds restrained head, antenna, abdomen, wing and body movement.
Each played key receives the same pale ice-blue tint only while pressed. The
blend is limited to 30% with very low emission so contact reads in close shots
without turning the instrument into an arcade-style light show.

The current v02 proof is 12.5 seconds / 376 frames. Three phrases are separated
by visible listening pauses. Support feet remain planted; foreleg transfers,
body weight, head attention, asymmetric antenna motion, abdomen breathing and
phrase-boundary wing flicks use separate timing instead of a mirrored loop.

Generated review files:

- `projects/fly_studio_animation_v02.blend`
- `renders/piano_animation_v02.gif` (12.5 seconds, 30 fps, silent review)
- `renders/piano_animation_v02_poster.png`

The measured maximum IK target error in the exported preview is approximately
0.018 mm. This proves contact and motion plumbing only; neural events are not
bound at this milestone.

## Neural take animation v01

`export_neural_take_pose.mjs` reads one validated
`takes/neural-composition-*.json` file and samples its notes and six motor
outputs at 30 FPS. Reach-based leg assignment, key contact, body balance and
restrained secondary motion are saved to `cache/neural_take_animation.json`.
`build_neural_take_preview.py` binds that cache to the v05 studio and produces:

- `projects/fly_studio_neural_take_v01.blend`
- `renders/neural_take_v01_poster.png`

The current browser acceptance take is Circuit / Scored / seed 1337: 24
seconds and 721 animation samples. The visible 25-key performer range keeps
harmony and the main melody: 70 of 90 visible note events receive a reachable
leg, including 11 multi-note chord moments. Low bass and the highest backing
notes remain audible in Ableton but are not falsely shown on the compact
keyboard. Non-playing middle and hind legs add a movement-dependent alternating
support gait; head, antenna and abdomen motion keep the character alive between
contacts. The data source is saved simulation output; every movement mapping
remains human-designed cinematic visualization, not reconstructed biological
motion.

Run from the repository root:

```bash
node scripts/blender/export_neural_take_pose.mjs takes/neural-composition-1789718887056.json
/Applications/Blender.app/Contents/MacOS/Blender \
  -b blender/projects/fly_studio_environment_v05.blend \
  --python scripts/blender/build_neural_take_preview.py
```

### Recording cameras

The animation file contains four independently selectable cameras:

- `CAM_HERO_WIDE`: the whole fly, synth and both monitors.
- `CAM_KEYS_CLOSE`: a macro view for visible foot-to-key contact.
- `CAM_FLY_FRONT`: a performer-facing view that makes the two playing legs clear.
- `CAM_TOP_SCIENCE`: an overhead view that reads like an experiment camera.

The default timeline uses only `CAM_HERO_WIDE`; there are no automatic cuts.
The other three cameras remain available for manual framing or separate renders.
Changing a camera does not alter the authoritative character animation.
In the browser, drag the studio to orbit, use the wheel/trackpad to zoom and
press `Reset camera` to return to the authored hero framing.

## Reel interface integration

Blender remains the offline character renderer; the `.blend` file is not run
inside the browser. The Reel interface places the Blender render in the wide
left main stage and keeps the neural/motor-circuit canvas in the fixed right
panel. The Blender render is generated from one selected saved take, not from an
unrelated animation. That same take contains the note events and sampled neural
frames. The current neural-bound GIF and right panel use one 24-second replay
clock; a later MP4 can use `video.currentTime` for pause and precise seeking.
Audio from that take supplies the sound.
Changing to a different neural recording requires a new Blender render; live,
unscripted takes continue to use Three.js. This preserves Blender image quality
and makes pause, seek and screen recording deterministic.

The current Three.js scene remains the live mode for unscripted Neural Free Run.
A later GLB export can make the improved character fully interactive, but that
is not required for the first Reel and would not reproduce all Blender lighting
and rendering features.

## Review in Blender

Open `projects/fly_studio_animation_v02.blend`, enter the active camera through
`View > Cameras > Active Camera`, return the playhead to frame 1 and press Space.
The viewport is the quick motion check; use Material Preview or Rendered shading
to see the animated key tint. For an accurate review choose
`Render > Render Animation`, then `Render > View Animation` after all 376 frames
finish. Frames are written under `cache/piano_animation_v02_frames/`.
