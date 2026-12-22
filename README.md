# Stonewake
An independently built, original first-person voxel survival game for Android. No proprietary game assets or code are used.

## Install
Open the repository's Releases page and download `Stonewake.apk` from a successful Android build. The Android APK is debug-signed for testing; Android may ask for permission to install it. Keep the same signing key for future upgrades; a new CI runner may produce a different debug signing key.

If there is no release, open Actions → Android APK → Run workflow, then wait for a successful build.

## Play in a browser
Open `app/src/main/assets/index.html` in a WebGL-capable browser. No network access or libraries required. Desktop: click to capture mouse, WASD, Space, left hold to mine, right click to build, E for pack, 1–9 belt slots. Mobile: left stick, swipe world to look, Mine/Build/Jump/Pack buttons.

## Current version
Seeded 128×128×48 world with caves, ores, forests, lakes, mining and placing blocks, recipes, a creative mode, survival vitality and energy, day/night, hostile night stalkers, basic water propagation, local saves, chunk meshing and fog. Original generated textures.

## Build locally
JDK 17, Android SDK 35, Gradle 8.9. Run `gradle :app:assembleDebug` from root. Output: `app/build/outputs/apk/debug/app-debug.apk`.

## Scope
This is a first playable independent prototype, not a complete commercial game. It does not support Minecraft saves, Java mods, servers, redstone systems, infinite terrain or multiplayer. Android physical-device testing remains necessary.
