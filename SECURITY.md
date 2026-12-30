# Security and privacy in the playtest

## Threat model

The server assumes every player controls the code on their own device. It checks authenticated room membership, role, round ID, turn, sequence number and ownership of the submitted card before committing a move. A client receives only its hand, card counts, the public pile size and claims. A challenge reveals the last played card. The server operator can see room data. The network protocol does not provide end-to-end encryption between players.

## Authentication

- Player names are public within a private room. A passphrase needs 15–128 characters. No email, phone number, GPS or live microphone is required.
- Scrypt uses N=131072, r=8, p=1 and a random salt. Two expensive password operations can run concurrently. Budget memory for the hash operations, the runtime and the database.
- Each login issues a 256-bit opaque session value. The database stores its hash. The browser cookie is HttpOnly and SameSite Strict, with a Secure host-only prefix on HTTPS. Sessions expire in seven days. The current design allows one session per account. A new login revokes the old session.
- A single-use random recovery code is displayed to the player. Only its digest is stored. Successful recovery replaces the password, code and session and removes the player from an active room. There is no email support fallback.
- JSON actions require the configured Origin and Host. No wildcard CORS. A proxy must preserve Host and overwrite X-Real-IP when proxy trust is enabled. Request sizes, invite attempts, messages, password attempts and movement have separate limits. Request limits and rooms are local to one process.

## Data handling

The server keeps private/rooftop.sqlite outside the public asset list. It contains profiles, session digests, blocks, recovery digests, friend requests, accepted connections, mail and reported text. Protect the host volume and its backups. Room membership, chat history, hands and invite codes are in memory. Chat is capped at 30 messages. A departing player's messages leave the room history. Loss of connectivity allows roughly 60 seconds before cleanup. Departing during play aborts the round. Invites last 30 minutes. A host can rotate them.

A deliberate report saves a copy of the selected text and the two player IDs, for at most 30 days plus the cleanup interval while the server runs. Reports have no automated reviewer in this build. Assign an operator before inviting outside testers. Blocking removes the person who blocks from the room, and prevents both accounts sharing future rooms. Account deletion requires the passphrase and removes active account records, sessions, blocks and linked reports. Backups require a separate retention and deletion policy before public use.

The friend inbox requires accepted connections for message reads and writes. Friend requests reveal whether a particular nickname is reachable. Only accepted friends see browser stream presence. Timed mail is readable by the server operator. The server withholds text until the scheduled time. Up to twelve sealed notes can be pending per pair. On writes the latest sixty opened messages are retained. Mail expires thirty days after its scheduled opening. Unfriending, blocking and account deletion cascade to the shared thread. Reports are independent until expiry or account deletion. Replays are user-generated paths and times, suitable only for unranked play.

The APK creator estimates style locally and discards the selfie and landmark coordinates. Room sharing sends fifteen bounded style values if enabled. Clothing colour and the nickname are visible in a room. Unity reads an optional Android photo to suggest style locally. Local appearance, notes, game-camera photos, furniture, records and preferences can be seen by other people using the same profile on that device. Clear local data before sharing a device. Personal notes use the device clock. Players can capture a scene with other avatars in it.

The browser collection processes photos locally. The wall, saved challenges and portrait can retain separate copies on that device until cleared. Never store secrets in player preferences, screenshots, crash reports, tests or issue descriptions. For a security issue, contact the repository owner privately with the affected version and a redacted reproduction.

## Prior to release

Require a trusted TLS endpoint. Set NODE_ENV=production and PUBLIC_ORIGIN to the exact HTTPS origin with no trailing slash. Keep port 8787 on loopback. Only enable TRUST_LOCAL_PROXY=1 when your single local reverse proxy overwrites X-Real-IP. Disable response buffering for /api/events. Deny arbitrary upstream access. Keep the database on persistent private storage. Test restore, password recovery, report handling, moderation, account deletion, network changes and bandwidth under load before onboarding the public.

This is a limited test. A dedicated security review, production secrets management, abuse response process and published privacy and account deletion pages are outstanding.

## Rooftop movement and Kite Run

The server checks finite coordinates, bounds positions and separates characters from furniture. Free exploration is social movement without competitive rewards. During a race the server limits distance along a navigable path using elapsed server time, caps accumulated movement credit at six metres and sets every target. Only the first accepted position within 1.25 m scores. User-supplied scores are ignored. This limits teleporting but cannot prevent automated inputs or compensate for all network latency. Keep this mode unranked. Scores are transient and the solo best stays on device.

The bundled renderer is installed from the lockfile and carries its license in the generated scripts. It uses no third-party asset host. Gallery edits and stored portraits stay in the local origin. A practice profile and a laptop-connected profile use separate origins.


## Journeys and private mail

- Presence visibility and inbound request preferences persist per account. These affect the friends list and new requests. Room members can see each other. Room mute is a local display option for the current visit. Blocking deletes the link and conversation. Unblocking only removes the caller’s own block.
- The SQLite upgrade adds sharing preferences and landmark references with cascading deletes. Take a private backup of the database and its WAL before upgrading a real test server. The letter lookup verifies an accepted relationship, recipient, message ID, delivery window and the character's server position. This is a fictional game puzzle. A modified client could spoof ordinary free-roam movement. Never rely on it to protect secrets. No physical location is used.
- Room music has fixed-size eight-step tracks, three per destination. The server checks room membership, distance, allowed notes, revision numbers and show timing. Notes can survive the contributor leaving, without credit. Saved mixes and music postcards can outlast a room. Daily scores and trails are device-only. No ranked or monetary rewards depend on them.
- Prediction answers are server-side. Before reveal only readiness, your own answer and earlier points are visible. Leaving cancels the prediction round. Pass-and-play offers visual privacy only.
- Avatar style sharing requires a signed-in choice. Sign-out clears the sharing preference. On a shared device, clear the local profile before another player uses the app. Files, private mail and game data are not end-to-end encrypted.

## Music and Android media in 0.7

The server checks room membership and the active jam session on each note batch. A session nonce separates visits. It does not replace account authentication. A monotonic sequence number drops stale submissions. Note numbers, note count, pattern size and tempo are bounded. Only the host can change tempo. A participant heartbeat expires abandoned loops after roughly 45–55 seconds. Network messages carry note events, loop edits and recording indicators. Any participant can copy the music.

The Android wrapper hands a message port to an allowed top-level game origin at its root. The app uses system document intents for one chosen image or output file. It bounds decoded image dimensions and checks mono PCM16 WAV headers, lengths and duration before export. Stage video uses a separate length limit of 8 MiB, a WebM header check and a user-selected output document. This is a format sanity check only. The recorder reads the stage canvas and instrument bus. It sends no clip to the room server. No general filesystem bridge, broad media read permission or microphone is used. The local playtest trusts the laptop server reached over USB. Connect only to a laptop you control. WebView app storage is shared across local users of the same origin. Sign-out and account deletion do not clear device saves. Clear local data and remove exports separately on a shared phone.

### Concert roles

Spectators share the six existing private room places with musicians. Both roles can hear and record the mix. The server checks the selected role, rejects spectator hits and loops and clears the shared loop on a switch to spectator. Only the local client holds a paused copy. The host remains responsible for tempo. The server accepts fixed dance and reaction choices, applies a reaction cooldown and supplies the timestamp. No camera or motion stream is sent from a phone. Each client builds the animated pose from the permitted style, instrument, dance choice, shared tempo and notes.
