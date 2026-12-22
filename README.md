# Stonewake 0.2 — Wildlands
Original first-person voxel survival for Android. Independently designed code, textures, items, creatures and interface.

## Download
[Latest successful Android releases](https://github.com/fatmanlibra-debug/-Minecraft-bedrock-/releases)

[Build progress](https://github.com/fatmanlibra-debug/-Minecraft-bedrock-/actions)

Download Stonewake.apk from the latest successful release. Debug-signed for testing. The workflow caches its debug signing key for upgrades, but a cache eviction can change the key. Back up worlds before uninstalling a test build.

## What's new
- Continuous deterministic chunk generation (2 million-block-wide coordinate range, not literally infinite), 96-block height, five biomes, trees, caves, coal, copper, iron and azurite.
- Progressive chunk meshing and distant chunk eviction; low view distance on phones.
- Original texture atlas, directional cave shading, local lantern lighting, visible held item and swing.
- Crafting with actual pattern matching: 2x2 field grid, 3x3 near a placed field bench; pattern assistance.
- Pick and axe progression, durability, iron/copper processing, time-based stone kilns, tool-based mining.
- Water pails, bounded water propagation, flow heights.
- Tilling soil, planting and harvesting grain, cooking, wild berries, passive creatures and hostile night stalkers.
- Sprint, crouch, creative flight, jump, three independent save slots.
- Version 0.2 makes new worlds in separate storage keys. Version 0.1 worlds remain stored separately, but **cannot be loaded in this version** because the world generation and save format changed.

## How to play
Gather timber, convert it into boards, craft a field bench and place it. Aim at the bench and press Build/interact to open the 3x3 grid. Craft sticks and a pick; mine stone, coal and ore. Craft and place a kiln, aim and interact, add ore or meat and coal, then wait in the world and interact again to collect. Use a hand spade on earth to till it; plant wild sprout seeds and return later to harvest. Use berries, bread or roast through the pack. Aiming at an empty space beside a block allows building with the equipped resource.

Desktop: click to capture mouse, WASD, Space, left hold to mine/attack, right click to build/interact, E pack, Shift run, Ctrl crouch, G creative flight and F eat, 1–9 belt slots. Mobile: left stick, swipe world, Mine/Build/Jump/Pack, Run and Crouch/Fly buttons.

## Browser and Android
Open app/src/main/assets/index.html in a WebGL-capable browser. Runs offline with no third-party game assets or libraries. Android packages the same game in an immersive hardware-accelerated WebView.

Local Android build: JDK 17, Android SDK 35 and build-tools 35.0.0. Run `bash scripts/build-apk.sh` from the repository root; this compiles, packages, aligns, signs, and verifies the APK with SDK tools, avoiding Maven dependencies. Gradle remains an optional build route. APK output: app/build/outputs/apk/debug/app-debug.apk.
Logic smoke check: node tests/smoke.cjs.

## Limitations
Independent playable prototype. No proprietary game source/assets, Java save format or Java mods, multiplayer, complex circuitry, armor/enchantments, procedural villages, or polished native rendering. Fluid simulation is simplified and terrain still has a coordinate limit. Mocked DOM/WebGL logic tests do not establish actual GPU or physical-device performance.

## 0.3.1 — Frontiers & recovery
- Rebuilt Android startup with a local asset origin, safe graphics mode, renderer crash recovery and copyable diagnostics. Earlier file-origin saves may not be visible after this update; Android does not migrate browser-origin storage automatically.
- New worlds generate original surface settlements, ruins and underground chambers, supply caches, a new sky shader with moving sun/moon and clouds, and additional building materials. Old browser saves retain generation 2.
- Iron armor, shields, improved melee, hostile variants, projectile bows, and a basic wire/switch gate system.
- Recipe packs: choose Packs and paste the JSON from examples/recipe-pack.json. No arbitrary scripts or external game mods are executed.
- LAN play: see server/README.md. Shared positions and block edits; no account or public relay provided.
- Android releases require Android emulator launch and world-entry test to succeed. Desktop/mobile WebGL rendering and LAN protocol checks run separately.
