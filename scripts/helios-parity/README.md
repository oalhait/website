# Helios parity benchmark

This benchmark compares the public `@plant-genesis/core` organ model with a supplied patched native Helios export for two fixed, nonbranching shoots: ordinary scale leaves and awl leaves. The checked-in command sequence uses a fresh native result from the pinned runner and keeps the older proof fixture outside the parity output. The generated report labels its input `supplied-native-export`; the evidence report records whether that input came from a fresh runner invocation.

Run the native source build once, writing only parity-owned artifacts:

```sh
python3 scripts/helios-proof/run.py --cache /tmp/dienda-plant-goal/helios-native-proof --output output/helios-parity/native-baseline
```

Build the public package before running the comparator:

```sh
npm run package:build
```

Generate the normalized comparison:

```sh
node scripts/helios-parity/benchmark.mjs --native output/helios-parity/native-baseline/patched.json --output output/helios-parity/comparison.json
```

Run the focused contract checks:

```sh
node --test scripts/helios-parity/benchmark.test.mjs
```

The report covers days 0, 2, 4, 8, 16, and 32 in millimeters, unit fractions, model days, and degrees. It records exact shared inputs, native revision and SHA-256, node age arrays, per-node and total centerline length, and cyclic leaf attachment angles. The TypeScript public API currently starts its base node at 0.05 fraction and each later node at 0.05; native starts at 0.10 and later nodes at 0.01. The comparison measures this difference and does not change the model to hide it.
