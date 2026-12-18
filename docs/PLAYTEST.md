# The Usual 0.3 • What you can actually play

The Android playtest and the web client share one game. The Unity folder contains a separate, earlier native prototype. Both can talk to the local server. Use two copies of the web client or Android playtest for the full social feature set.

| Activity | Android playtest and browser | Unity project |
| --- | --- | --- |
| Explore | 30 × 24 m rooftop, elevated terrace, a separate 200 × 200 m district with 12 marked destinations, navigation, orbit, zoom and weather | Rooftop, terrace, district and landmark travel |
| Character | One-face landmark detection, approximate colour and shape matching, 15 editable properties and a separate jacket colour. Optional appearance sharing | Simpler Android colour suggestions and a 15-digit code. Displays shared looks. The local style stays on the Unity device |
| Rooms | Two to six players, text and bubbles, poses, optional high five near a friend, host controls, reporting and blocking | Basic rooms, walking, waves, chat and moderation |
| Friends | Requests and acceptance, presence for connected web clients, invites, mail, time capsules and ghost challenges. Check with Refresh | No inbox |
| Bluff and Kite Run | Solo practice and private rooms for two to six | Solo practice and private rooms |
| Chess, Ludo and dominoes | Live private boards and pass-and-play. Chess needs two players. Ludo and dominoes support two to four | No native boards |
| Local collection | Thulla, High Cut, Night Shift, Pass Bluff, carrom, Photo Challenger, Edge Shot, table tennis, Truth or Dare and gallery wall | No additional playable tables |
| Sports | Short solo cricket, penalty kicks, hoops, badminton, fishing and pocket pool activities. Local records | No sports activities |
| Street circuit | Bicycle, motorbike and city car, 11 gates, best run per vehicle and optional replay sharing. Replays use sampled game coordinates and client times | No driving challenge |
| Personal spaces | Apartment with movable furniture, camera album, cinema slideshow, saved time capsules and weather. These are local to this device and game origin | No editor or album |
| Release readiness | Signed test APK. Backend requires a running server. No public service | Needs an Editor build and device run |

## A ten-minute playtest

1. **Minutes 0–2.** Launch offline. Make a character in Avatar, rotate, change one feature and tap Wear this look. Relaunch. Check that the style persists and sharing is off on a fresh profile. Try a landscape photo with no face and recover using manual editing.
2. **Minutes 2–4.** Visit Market Square. Use the phone camera, open My home and move a piece of furniture. Save, leave and reopen. Check the newest picture and saved layout. Change weather. Check that a second phone cannot see your local pictures.
3. **Minutes 4–6.** Choose City → Time trial. Open Race, choose a vehicle and start. Follow all eleven gates. Repeat and look for your best run. Try turning around at a missed gate. Watch for poor camera angles and stalls.
4. **Minutes 6–8.** With two clients on the same server, add a friend by exact nickname. Send a one-minute note. Verify the recipient sees a sealed entry on refresh. Open a private roof, try a high five nearby and play the first two moves of chess. Refresh the thread after one minute.
5. **Minutes 8–10.** Race in connected play, send the ghost through Friends & mail and sign out. Ask the second player to try it alone. Leave them alone with the controls for the last minute.

## A reason to return

Try five pairs of friends on the same server. Give one player in each pair a saved drive and show only how to send it. Count how many recipients start a replay unaided, how many finish and how many send back their own attempt without prompting. If fewer than three pairs exchange a return challenge, observe whether they missed the invitation, lost the route or simply preferred another activity. Fix that problem before expanding the streets.

## Known limits

A stylized preset cannot reproduce a face exactly. Lighting, head angle, hair coverage and glasses affect suggestions. The game does not use identity matching. Album and gallery pictures never become public uploads. There is no voice, GPS, public matchmaking, competitive rating or paid economy. Solo sports are compact touch activities. The high five uses paired poses without precise hand contact. Driving replays are approximate and unranked. Phone memory, performance, Android picker behaviour, audio output, recovery after backgrounding and cross-device play require hardware tests. See [release checks](RELEASE.md) and [privacy and security](../SECURITY.md).
