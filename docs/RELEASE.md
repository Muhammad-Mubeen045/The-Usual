# Development ladder

| Step | Deliverable | Decision before advancing |
| --- | --- | --- |
| 1. Local play | Unity C# rooftop and a separate installable Android practice version | Verify the Unity scene loads in 6.3 LTS. Check one full round on a real phone. |
| 2. Private session | One host, one to five guests, server-owned Bluff and Kite Run, smaller board games and private mail in the web client | Use separate accounts. Verify hand secrecy, calls, rejoining and removal on physical devices. |
| 3. Closed Android prototype | One HTTPS server, a persistent database, a named operator and a fixed application ID | Choose a hosting budget and test restore. Link the Unity scene to the server. Verify the production build rejects HTTP. |
| 4. More reasons to return | Choose the production client after comparing startup, frame time and battery on two phones. Port missing activities only after testing the core experience | Require consent, private media access, file limits, moderation and deletion before sharing player images. |
| 5. Store preparation | Signed Android App Bundle, original store art, privacy and deletion pages, data declarations and content rating | Confirm Play Console requirements, policy review and testing eligibility in the developer’s account before submission. |
| 6. Live operations | Staged release, privacy-conscious crash diagnostics and rollback procedure | Define spending limits, review reports daily, track errors and support affected users. |

## First real-device session

1. Record phone model, Android version, build identifier and graphics preference. Start from a clean install. Open practice without a network.
2. Check the bottom controls, camera cutouts, landscape, screen lock and keyboard. Walk round both sides of the table, tap it, wave, drag a card upward and cancel another drag. Verify every rank and suit remains readable.
3. Deal to six seats. Test a long hand, the last card, ties and a rematch. Try a rapid double tap. Only one play should be registered.
4. Separately connect the laptop and two phones. Play and send text. Disconnect briefly and return. Verify a different account cannot access the hand. Remove a guest and check the old code fails.
5. Use a test recovery code. Confirm the previous password and recovery code no longer work. Delete the test account and clear local data.
6. Play continuously for 20 minutes in high quality and battery saver modes. Check heat, frame time, memory growth, battery and mobile data. Aim for a stable 60 fps on a midrange phone and 30 fps on the lower preset. These are goals awaiting measurements.
7. Ask six friends to start a second round without guidance. Record hesitation, accidental plays and voluntary rematches before adding more games.

## Hosting configuration

Start with one supervised Node process on a host that supports a persistent private disk. Configure an HTTPS proxy on the same machine with /api/events streaming enabled. For example, with a domain you control and Caddy, configure a site like the following and replace the example hostname.

```caddyfile
game.example.org {
    reverse_proxy 127.0.0.1:8787 {
        header_up X-Real-IP {remote_host}
        flush_interval -1
    }
}
```

Run the process as an unprivileged user from the app directory. Set NODE_ENV=production, PUBLIC_ORIGIN=https://game.example.org and TRUST_LOCAL_PROXY=1 in the service configuration. Replace the domain with your actual origin. Never forward a user-provided address header unchanged. Configure the same origin on the Unity scene’s Rooftop component, save the scene and build again. The development Android wrapper also supports an optional manifest application metadata value named pk.theusual.game.ONLINE_HOST with only the trusted hostname. Keep test signing separate from Play App Signing.

A process restart drops active rooms. Current Unity networking polls for room updates and the browser uses an event stream. A production trial needs realistic traffic and reconnect measurements before choosing capacity or moving to multiple processes.


## Before inviting strangers

The APK is a signed private test. Do not upload the test key or use its application ID as the final store identity. Choose the production client, control the upload key and produce a release AAB. Review model and asset redistribution rights, licence notices, audience and age settings, privacy disclosures, on-device processing and data safety declarations. Provide a public support and account deletion route. Review rules acceptance across both clients, reporting, blocking, moderation staffing, evidence retention and escalation. Test large images, low memory, connection changes, interrupted purchases if added, accessibility and rollback. Keep real photo sharing disabled until consent, review, storage expiry and removal work end to end. The development server is single-process and has no public availability guarantee.
