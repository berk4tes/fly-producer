# Fly Studio web scene

`fly-studio-neural-take-v01.glb` is generated from
`blender/projects/fly_studio_neural_take_v01.blend`. It contains the authored
room, synthesizer, speakers, named cameras, the segmented fly hierarchy and the
single saved-take animation used for browser acceptance testing.

Regenerate it from the repository root:

```bash
/Applications/Blender.app/Contents/MacOS/Blender \
  -b blender/projects/fly_studio_neural_take_v01.blend \
  --python scripts/blender/export_web_scene.py
```

The fly geometry derives from the already vendored NeuroMechFly assets. Their
source and licensing information remain in `ui/vendor/neuromechfly/`.
