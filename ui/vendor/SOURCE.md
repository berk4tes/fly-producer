# Vendored third-party sources

NeuroMechFly source repository: https://github.com/NeLy-EPFL/fly-svg-maker
Pinned commit: 152506d3471646f009480c81f34aefbaec29a6e5
The NeuroMechFly files and the original Three.js module were fetched on 2026-09-16 as raw files from that commit. The two GLB loader modules were added from the official Three.js `r169` tag and carry the import-only browser patch documented below. Every on-disk file is checked against the recorded git blob id (sha1 over `blob <size>\0<bytes>`) and sha256. `tests/vendor.test.js` recomputes both on each test run.

## Licenses

- `neuromechfly/fk.js`, `neuromechfly/ik.js`, `neuromechfly/stl.js`: MIT, fly-svg-maker application code. Text in `neuromechfly/LICENSE`.
- `neuromechfly/model.json`, `neuromechfly/meshes/*.stl`: Apache-2.0. NeuroMechFly v2 body meshes and rigging vendored by fly-svg-maker from NeLy-EPFL/flygym; see `neuromechfly/NOTICE`. Leg joint-angle limits inside model.json come from NeLy-EPFL/sequential-inverse-kinematics (Apache-2.0). Reference: Wang-Chen et al. (2024), NeuroMechFly v2, Nature Methods, https://doi.org/10.1038/s41592-024-02497-y
- `three/three.module.js`, `three/OrbitControls.js`, `three/GLTFLoader.js`, `three/BufferGeometryUtils.js`: MIT, three.js r169 (see `three/VERSION.txt` and `ATTRIBUTION.txt`). The three addon modules only change their bare `three`/upstream-relative import specifiers to same-folder browser paths; their logic is unchanged. The original downloaded sha256 values for OrbitControls, GLTFLoader and BufferGeometryUtils were `80efaadea4f8a636a65fb0bd08bfef62f3d93a0bb94e2e7500f23176c5c07f4e`, `6f1719dcc6a179d30273dfb0de07a8c898a7981f7b08e600b446387f5967371f` and `c25b7930e570e9ec56173cd3b866ec8d2e10016630db3937efb439daf1cedbf6`.
- Not taken from upstream: polygon-clipping.js, svg-export.js, viewer.js, index.html, scripts/, Python tooling.

## Notes

- These files are served read-only under `/vendor/` by `src/server.js` through `src/static-files.js`, which rejects any path that leaves `ui/vendor`.
- `three/OrbitControls.js` uses the same import-only browser patch as the other Three.js addons so the studio camera works without an inline import map.
- Model units are millimetres (`meshScale` 1000), z is up, and the fly faces +x. The scene does not simulate physics; it poses these meshes with the vendored forward kinematics.

## Files

| Vendored path (ui/vendor/) | Upstream path | Bytes | Git blob | sha256 | License |
|---|---|---|---|---|---|
| ATTRIBUTION.txt | vendor/ATTRIBUTION.txt | 747 | 2f711ab7b44b9f3a4009f9050af4903b49d02fbc | 6f3483f6de0351fb58451b0771d67b06c9429bced4e4f18ee2b56df151611a8f | notice |
| neuromechfly/fk.js | fk.js | 5916 | 22e51bb13e3cf90271058f45eb88fe0c6eaac48d | 5fa5dd3c83de272f5a84088138853f988b8a101fe70663eec4ad2fd61ffa3f87 | MIT |
| neuromechfly/ik.js | ik.js | 4719 | 00c17beebe3f232a6502f3aa2ec5690223df174f | dcf86fde637467c7c0c12d5ec935d3783ce708e44e2addd0469d6fafa622e723 | MIT |
| neuromechfly/LICENSE | LICENSE | 1055 | 5b765c90e0bc6fa718ee6390e49dc3f6ca521f0b | 28d0000d8857280206c926237c256ae8fe190e121415f1f17991586b7fb7d9e7 | MIT |
| neuromechfly/meshes/c_abdomen12.stl | assets/meshes/c_abdomen12.stl | 100084 | a16a3c07054d35dde979e6e7d58e9f9ab3709cfe | 656b60100c06b0a8eb2dfbd201b12cac5eb31ffec6bf9c6c4ff3f97d14376371 | Apache-2.0 |
| neuromechfly/meshes/c_abdomen3.stl | assets/meshes/c_abdomen3.stl | 100084 | eef046fc47ca8f5086f3aace946f5ccd9ade69b2 | 264af5ede95bfcb11720219b31c76141a0921394f7c46e7fb7fb6b7066880f3b | Apache-2.0 |
| neuromechfly/meshes/c_abdomen4.stl | assets/meshes/c_abdomen4.stl | 99984 | 02709142afef0c1c6c9369b67212771d09e52403 | 662bbc3af32a987511af04e437d02c40e99840960809f5020abe9ec91b226ca4 | Apache-2.0 |
| neuromechfly/meshes/c_abdomen5.stl | assets/meshes/c_abdomen5.stl | 99984 | a914fe962890d1d002044a5657d14af820146d51 | 87d1de98ad39ba52c096e0fd3b4860ae3a0aadeb4be46cac824e9b2501be6c48 | Apache-2.0 |
| neuromechfly/meshes/c_abdomen6.stl | assets/meshes/c_abdomen6.stl | 99984 | b0ffe8927eba325814f1c8e120acbf6ebc012e07 | 748dda76a46554fd1743113eaafdf0dc2d10546095f5420406745e0eb47f87fb | Apache-2.0 |
| neuromechfly/meshes/c_haustellum.stl | assets/meshes/c_haustellum.stl | 99984 | 5760d2b021b45574c62c995b1b374e2826f2a8e0 | babceb7a6adf0c88e8de6ce9810c32b397d3d1cdd073c0b1bea1df9d8c6ac4e9 | Apache-2.0 |
| neuromechfly/meshes/c_head.stl | assets/meshes/c_head.stl | 99984 | 3dedbeb8e40a6c7541519b7ad80d63ffe1f8e51e | 39c51acbdf5957af95e294fa485cd7602103ca83bf451e95e29d251bd43765b6 | Apache-2.0 |
| neuromechfly/meshes/c_rostrum.stl | assets/meshes/c_rostrum.stl | 100084 | a3130611d2820821b94e3ba50070f5ded04326ac | 4ed0fa33c5867013482011e2ff656b71189f2b29dfb0bda2b0797961d95d12e4 | Apache-2.0 |
| neuromechfly/meshes/c_thorax.stl | assets/meshes/c_thorax.stl | 100084 | bdd7934d06544c7baf01ce60257c05b0bce21def | b7fac1a3bcbad2100d063bae2ae6e81217e808f3c32564763ee7e43ec3904969 | Apache-2.0 |
| neuromechfly/meshes/l_arista.stl | assets/meshes/l_arista.stl | 100084 | d7f886e29caf204f88e5b4adaedb5d1953502df4 | 6201af1cbe213ee6e259a6d89df65080f9cb9d806e6526cbcc7c5f1ae793f97c | Apache-2.0 |
| neuromechfly/meshes/l_eye.stl | assets/meshes/l_eye.stl | 100084 | 82d56fadb0cfafa8aa625577d0e93ede6dbae754 | 08ce40c3264c9ab87703b6c013eae39d1bc48fa3e4cf02aec06d529c94e70daf | Apache-2.0 |
| neuromechfly/meshes/l_funiculus.stl | assets/meshes/l_funiculus.stl | 26584 | 375cb105a9d7cc0ae0e0b2fb66f533c758a602ff | d2a6d35751922fb8b1ce07b269bc432f33d7f8f6d243b2dd1801e021b91d8156 | Apache-2.0 |
| neuromechfly/meshes/l_haltere.stl | assets/meshes/l_haltere.stl | 41284 | 5156a9cf450f48272caf6291bfad6dccb9583ef5 | 13d77fcca66fca90db5cf00b33a7369ae80366fe39974df3667e709882e64ed6 | Apache-2.0 |
| neuromechfly/meshes/l_pedicel.stl | assets/meshes/l_pedicel.stl | 100084 | 25e240099adc2e8e3271e6dd3afd88a2ae90f4f6 | 6de0f06e57c78f8738f67c0c52b85e74cb105789497a4183944e90211d3a4bf4 | Apache-2.0 |
| neuromechfly/meshes/l_wing.stl | assets/meshes/l_wing.stl | 100034 | f8f9253b1f135190787ad85dfe0b6339e3ddb1bd | 142f77f15008fd75e1490b546bb859cf98c056121f1abd65acea2052c4e7764c | Apache-2.0 |
| neuromechfly/meshes/lf_coxa.stl | assets/meshes/lf_coxa.stl | 100084 | 00e7d4827f5ad1723c73236d3576dfac9fa41b6e | bff053bfee772796dae2b396aa0e3be12919b7fb1ee33b5fde369bec00944b64 | Apache-2.0 |
| neuromechfly/meshes/lf_tarsus1.stl | assets/meshes/lf_tarsus1.stl | 89584 | 0c7073a8c2cdbdded5e636844fb47dfa54fa8f6e | 29085dda732699c4a3110458303adf2eec667f7db6e42166d408c260ae6acf5e | Apache-2.0 |
| neuromechfly/meshes/lf_tarsus2.stl | assets/meshes/lf_tarsus2.stl | 89884 | 813018b7eb9631c38c03e66201f9288705383c14 | 996735c15a7e8e0c022babf5500224fa6e23de0e277305279d4b6787d56335d8 | Apache-2.0 |
| neuromechfly/meshes/lf_tarsus3.stl | assets/meshes/lf_tarsus3.stl | 100084 | ed475df5bf528a3689ddb862a58c1f2fbb347f06 | 166044083a5a4a0e8b7db91cdd71ef0ea0e3feb18f1630955156de14931d9495 | Apache-2.0 |
| neuromechfly/meshes/lf_tarsus4.stl | assets/meshes/lf_tarsus4.stl | 100034 | 532b5c6e9e7a50c5a2b89c8f8199509748d3441d | c90d8c6ebd0e2384a45524944e4fb2e02ba413be26ee04bc5030b2afb5876943 | Apache-2.0 |
| neuromechfly/meshes/lf_tarsus5.stl | assets/meshes/lf_tarsus5.stl | 100084 | 7fb9e5d00acdec2e0c5c35bc043793803c409156 | 93b048052461fa756a767608418ec90e537435a1ff282f2a393faa45ba60ae73 | Apache-2.0 |
| neuromechfly/meshes/lf_tibia.stl | assets/meshes/lf_tibia.stl | 85534 | 1ff6d9e1a606df65f90970361a4d11da985acaec | 8138fe5f1fc52588dca6677bb338d39451813ac96159f78d6cf677eba73f3862 | Apache-2.0 |
| neuromechfly/meshes/lf_trochanterfemur.stl | assets/meshes/lf_trochanterfemur.stl | 80984 | c801dca70c3c82edde0a66f7755cdc372904233b | 50e4e7baf2852a369f0dda2a2c9708a68c45893b3019a79dd74799e8e2ea64c9 | Apache-2.0 |
| neuromechfly/meshes/lh_coxa.stl | assets/meshes/lh_coxa.stl | 100084 | 93ef4c54ca9164af6adcd4e6552c4a46a823ec60 | ad3a10789b8bd5e0f3db2667a1fe373ffdb83cfc876b34d60508e9e34a51366d | Apache-2.0 |
| neuromechfly/meshes/lh_tarsus1.stl | assets/meshes/lh_tarsus1.stl | 38934 | 211cc3b30d26cdb0bcd1cab3623a2813e19ee7d2 | 61af16259215525e092d61426b874c7855485a9c7cfa91eecfc2fe99281a2dc6 | Apache-2.0 |
| neuromechfly/meshes/lh_tarsus2.stl | assets/meshes/lh_tarsus2.stl | 98684 | aea81aa4748d5bfef73fbd8a452249e195a7f589 | da796bc3ad5d355b9e941aeeb6ad96c7fb00dee7421995605dcc81cd6fd7af12 | Apache-2.0 |
| neuromechfly/meshes/lh_tarsus3.stl | assets/meshes/lh_tarsus3.stl | 100084 | 966825869751f9e4f14250d3886c73ccec5d2bde | 08280c942abf91279e86414d064f39cae2b46ba9f62845252a9763d0839fabe5 | Apache-2.0 |
| neuromechfly/meshes/lh_tarsus4.stl | assets/meshes/lh_tarsus4.stl | 99984 | c908f41d185a6d4730f91f35c89e5c7e2c4892f9 | 623f9059236af1327770f6f8e5e4fb8dc87930c49f5559c36d3d4245f51f7678 | Apache-2.0 |
| neuromechfly/meshes/lh_tarsus5.stl | assets/meshes/lh_tarsus5.stl | 100084 | fd228eda351167e8d56372f98181ceabcaac2567 | 1b86c811928d0a6e04c693b9a213f06c0f7a037584252fc8f35d408be1bf87e8 | Apache-2.0 |
| neuromechfly/meshes/lh_tibia.stl | assets/meshes/lh_tibia.stl | 37484 | 424a347c0aec393b782873492e426f7acfd0a300 | 2853873ade9abeb35da5f1a6c822d223bbe19a50d8ed77921bb77743b4782a60 | Apache-2.0 |
| neuromechfly/meshes/lh_trochanterfemur.stl | assets/meshes/lh_trochanterfemur.stl | 100084 | 1826ae6a147dcf781d75b3cbc7b1494798309556 | 8e6b7ee8c4f6c388b64250086acc952c10abd469ac7bf0fb7015c2837e53d423 | Apache-2.0 |
| neuromechfly/meshes/lm_coxa.stl | assets/meshes/lm_coxa.stl | 100084 | 6922a511219a94d8c9f6c53f73a3cdac9d270d9f | 01a6f4f4147b7cd308f0a1db79786694632c9fe5a3425b5e3454a7fa7624897b | Apache-2.0 |
| neuromechfly/meshes/lm_tarsus1.stl | assets/meshes/lm_tarsus1.stl | 46284 | 0151a57a3bb1113838882d4af13545d1f0f1f668 | b7f50bfe1e75dfa65110a4f80e0216858a7a75712115b04605f344c8e837b1ae | Apache-2.0 |
| neuromechfly/meshes/lm_tarsus2.stl | assets/meshes/lm_tarsus2.stl | 77884 | 71078a5197a9afce741e3639000f1b1adafb7c6f | 2dbb000ae11ef58de0023ccbdbfc8f1c5ff7b7517824a58d3e204f3ee00770c4 | Apache-2.0 |
| neuromechfly/meshes/lm_tarsus3.stl | assets/meshes/lm_tarsus3.stl | 92884 | 7f7e1a4828f7982f98a76b541f44c0972fe82cd4 | 8f1814f0054382e037279f04d0bb998e36ccaabd57ec418d35dd6f7e47bd51bb | Apache-2.0 |
| neuromechfly/meshes/lm_tarsus4.stl | assets/meshes/lm_tarsus4.stl | 100084 | e0fd11b58e889cbb8ca35e54a50c238750b8e431 | 3f2881bd6f1fdb445bf01c00cac53c9a1b30388cd3fdc1b327704c60f138bf03 | Apache-2.0 |
| neuromechfly/meshes/lm_tarsus5.stl | assets/meshes/lm_tarsus5.stl | 49384 | a1e05e4870a87021e05b6417c53f390f749638bb | 3e9a76e4c0c4e829705271846f93a3aa056a0e87bc99996519722eeb841c1b70 | Apache-2.0 |
| neuromechfly/meshes/lm_tibia.stl | assets/meshes/lm_tibia.stl | 33884 | 52502f1fc827a7ca5a944ca501730ffecf7a6721 | dc1ad6da6db91ba703150e6150f59a498f9dbd311b1ec0678da3f896c421dab5 | Apache-2.0 |
| neuromechfly/meshes/lm_trochanterfemur.stl | assets/meshes/lm_trochanterfemur.stl | 41384 | 777b8c1f9286fd7844af2db1599ffa740b1a8247 | 9619105028e5006d891b12dfced77aafa3c41a599edbf49d14691907ce2eb502 | Apache-2.0 |
| neuromechfly/model.json | assets/model.json | 89884 | a8e814ea9b0096b5342efce90fcdcb1ee3df8e95 | 6ad88360fdd0264a8a71b5a077b0c72293eaf66c2ae68aa5fc29ffd323e28cc2 | Apache-2.0 |
| neuromechfly/NOTICE | assets/NOTICE | 597 | ec45748a75eeab5ba83c604c8a3463c37592fe37 | 6f54dbdf48fc7c95ea9b61276471184c822209ed283ff435fcb4d93e347e2bdb | Apache-2.0 |
| neuromechfly/stl.js | stl.js | 1402 | 06eb1209eeaace0216f3757ac7562264da45f71e | 845580837ebd0c55baa629bcb404f2af872ecd114a0cbdff1dc6f333a991d95d | MIT |
| three/OrbitControls.js | vendor/three/OrbitControls.js | 32146 | 03c09254ebe102a6845d9d8b32240f7b47a2594f | 6f3052dd8860a60fe6999260d50558ff54609523724c6e374326228e5590cf55 | MIT |
| three/GLTFLoader.js | examples/jsm/loaders/GLTFLoader.js | 110034 | b795c7c88d3a61b6fedd6b986b9a71a723f98a47 | 608636721ceef7908da50bc3941d861ea7543e87fa459f70785c226e6e008136 | MIT |
| three/BufferGeometryUtils.js | examples/jsm/utils/BufferGeometryUtils.js | 31780 | de61dca30c744c085040bfe1107a9560e695a7df | 3de832095679e56578beddf70f3e90846a47ec8a886fa8eb21c973cdaef88922 | MIT |
| three/three.module.js | vendor/three/three.module.js | 1304820 | f0f4a90230d0fdf77cde7da1a17ca79411bc7b94 | 0a3368c165eea773490aec7b77c22de70e3eac288503409256fdbf4d12578416 | MIT |
| three/VERSION.txt | vendor/three/VERSION.txt | 14 | e7d9cf9d909ec90f1e70fd1acc8c14a679dda765 | c207b006338a29f96143df0c74b9d18b4cc5d023222e0c177687bfd6f1943765 | MIT |
