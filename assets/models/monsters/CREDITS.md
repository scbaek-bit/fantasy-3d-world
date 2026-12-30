# Quaternius — Ultimate Monsters (CC0 1.0)

- **Pack**: Ultimate Monsters — 50 fully animated monsters (Big / Blob / Flying), October 2022
- **Author**: Quaternius — https://quaternius.com
- **License**: CC0 1.0 Universal (Public Domain Dedication) — https://creativecommons.org/publicdomain/zero/1.0/
  - Free for personal and commercial use, no attribution required.
  - Verified: https://quaternius.com/packs/ultimatemonsters.html (CC0 1.0 link + "free to use in personal and commercial projects"),
    https://poly.pizza/bundle/Ultimate-Monsters-Bundle-5oyGWAmOB6 ("Licence: Public Domain (CC0)").
- **Original files**: official Google Drive folder https://drive.google.com/drive/folders/18m4KpzpEzhC9wl7jzr6dUc0N8Jozr79C
  was rate-limited ("Quota exceeded") on 2026-12-30, so the original animated glTF files
  (Khronos glTF Blender I/O v1.7.33, embedded buffer + Atlas_Monsters.png) were taken from the
  public GitHub mirror `mlflabs/brain` → `assets/Ultimate Monsters/{Big,Blob,Flying}/glTF/*.gltf`
  (identical byte sizes confirmed against `mPhpMaster/wavebreak-godot-game` and `Curio2560/cozy-space-game`).
- **Changes**: glTF → self-contained GLB with gltf-transform v4.5.1 (lossless prune/resample/dedup);
  `*_lite.glb` variants keep only the core clips and use KHR_mesh_quantization.
  See `manifest.json` (schema `fantasy3d.monster-pack/v1`) and `docs/MONSTERS-CATALOG.md`.
