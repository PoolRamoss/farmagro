# Expo compatibility report

Run it again after any dependency change with `npm run check:expo` and `npx expo-doctor`.

## Declared base versions

The project fixes base versions in `package.json`: `expo ~57.0.26`, `expo-router ~57.0.24`, `expo-linking ~57.0.11` and `expo-splash-screen ~57.0.9`.
The `~` ranges still resolve to the patch releases that `expo install --check` expects (57.0.34 / 57.0.32 / 57.0.14 / 57.0.12 in the lockfile), so both checks pass.

Device modules declared for the app: `expo-constants`, `expo-font`, `expo-status-bar`, `expo-splash-screen`, `expo-haptics`, `expo-image-picker` and `expo-notifications`.

## Latest run — 2026-11-28 (after declaring the base versions)

| Item | Value |
|---|---|
| Expo SDK | `expo ~57.0.26`, resolved 57.0.34 (CLI 57.0.35) |
| React / React Native | 19.2.3 / 0.86.3 |
| Node.js | v24.18.0 |

### `npx expo install --check`

```text

> farmagro-mobile@1.0.0 check:expo
> expo install --check

Dependencies are up to date
```

### `npx expo-doctor`

```text
Running 21 checks on your project...
21/21 checks passed. No issues detected!
```

## What was fixed to get here

The previous run (same day, before alignment) reported five packages one patch behind the SDK:

```text
expo@57.0.32 - expected version: ~57.0.33
expo-constants@57.0.23 - expected version: ~57.0.24
expo-linking@57.0.13 - expected version: ~57.0.14
expo-router@57.0.30 - expected version: ~57.0.31
expo-sharing@57.0.25 - expected version: ~57.0.26
```

They were aligned with `npx expo install --fix`, which updated `package.json` and `package-lock.json`.

On 2026-11-28 the check reported seven packages one patch behind the SDK (expo, expo-constants, expo-image-picker, expo-notifications, expo-router, expo-sharing and expo-splash-screen). They were updated with `npm update --save=false`, which keeps the declared base ranges and only moves the lockfile to the expected patch releases; `npx expo install --fix` is not used because it rewrites the declared ranges.
