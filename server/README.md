# Stonewake LAN relay
Requires Node.js 20+ and a computer on the same trusted Wi-Fi as each player.
Run:
    npm install
    npm start
On Android select Join LAN and enter ws://YOUR_COMPUTER_LAN_IP:8787, using the same room code on each device. Up to 8 players per room. Do not port-forward this service or expose it to the public internet: rooms are unauthenticated and plain LAN ws traffic is unencrypted. A TLS relay may be started using STONEWAKE_TLS_KEY and STONEWAKE_TLS_CERT file paths and joined using wss://.
The server synchronizes a seeded world, player positions and block edits; mobs, inventories, crafting and combat are local. Room edits are held in memory and disappear when the process stops. This is experimental LAN play, not a commercial online server.
npm test runs the multi-client protocol checks.
