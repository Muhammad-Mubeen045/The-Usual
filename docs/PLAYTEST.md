# The Usual 0.2 feature audit

| Capability | Android WebView and browser | Unity C# project | Remaining work |
| --- | --- | --- | --- |
| Rooftop | 30 × 24 m, camera orbit, tilt, zoom and reset, tappable map, terrace lookout | Same floor dimensions, orbit, tilt, zoom, reset and destination list | Measure frame pacing, input lag, memory and battery on budget Android hardware. Check for camera clipping. |
| Social play | Private rooms for two to six, walking, waves, chat bubbles, blocking, reporting | Private rooms, polling, walking, waves, chat and moderation controls | Persistent friends, presence outside a room, offline messages and operator review tools |
| Kite Run | Solo time trial and private race | Both modes implemented | Play across different devices. Measure any advantage from low latency. |
| Bluff | Bots, private table, hidden hands, flick to play | Bots and private tables | Tune gestures on small screens and finish reconnect tests on physical phones |
| Local collection | Thulla, High Cut, Night Shift, carrom, Photo Challenger, Edge Shot, table tennis and Truth or Dare open separate local screens | Props for the other stations | Add separate authoritative rules and native gameplay for each. Ludo and chess have no implementation yet. |
| Identity | Six stylized looks, local pixel portrait, saved gallery photo on the wall | Six looks, decorative wall | A selfie does not generate a rigged avatar. Shared images need consent, access controls, reporting and deletion. |
| Account and release | Local server sign-in and recovery, signed test APK | Sign-in screens and client, Editor verification pending | Hosted HTTPS service, backup restore, account recovery review, device testing and signed Play distribution |

## First ten minutes

1. Walk around the central table. Rotate 180 degrees and move forward. Confirm the player follows the camera. Pinch and use reset.
2. Select Sky terrace. Confirm the route goes around the central table and up the ramp. In the WebView build, tap Watch the sky and drag across the skyline.
3. Choose Photo wall, frame a disposable picture and return to the roof. Confirm the crop appears. Check that a second device cannot see it.
4. Start Kite Run. Catch five kites, retry and compare times. Check whether the first direction cue is understandable without help.
5. Connect two devices to the same development server. Start a race, compare points after each catch, then play a hand of Bluff. Close and reopen one client to test rejoining.

The strongest reason to expand the world further would be a pair of players asking for a rematch or inventing a route to beat each other. If they spend the session looking for the next landmark, fix orientation first.
