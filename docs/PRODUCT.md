# Product definition

## Product thesis

A private personal space where communicating is a separately chosen act. Saving, reading, drafting, and liking must never silently become publication, presence, or notification. The product promises predictable boundaries, not absolute safety or universal anonymity.

**Working name:** Enselm.

**Brand line:** Quietness within.

**Privacy promise:** The default is private. The decision is yours.

**Design:** restrained monochrome, straight sans-serif type, explicit verbs, ample spacing, visible destinations, no ambiguous social-action icons.

## Stillness-first entry (edition 0.3)

The entry screen is static near-black with a single visible Options control. No greeting, encouragement, memories, onboarding, or content appears automatically. Opening Options creates no session or identity. Choosing a task opens its controls; a stored vault stays locked until explicitly unlocked. Notes use neutral empty states. Consent questions remain only after a requested share. Returning to Quiet space does not erase data or lock an already unlocked vault; manual and idle locking remain available. Privacy disclosures remain reachable without creating a session.

## Initial audience

People who want fewer social obligations and precise control over availability. This includes people who dislike public posting, fear accidental exposure, or prefer occasional intentional communication. Do not require an “antisocial” identity or suggest a clinical diagnosis.

## Primary jobs

1. Keep a thought or photo without creating an audience.
2. Share a specific item with one known person after deliberate review.
3. Decide whether to receive or open someone else's content.
4. Understand where data lives and leave with an encrypted copy.

## Competitive learning

The naming screen found real adjacent products. Privacy, quiet interfaces, optional identity information, and local journals are already established ideas. Novelty and demand remain unproven.

Relevant public product descriptions reviewed during this conversation:

- Cord — Private Messaging: https://apps.apple.com/us/app/cord-private-messaging/id6756208297
- Enso — The Quiet Network: https://ensosocial.app/
- Quiet private messaging: https://tryquiet.org/
- Vellum private journal: https://play.google.com/store/apps/details?id=cc.vellum.app

These are marketing/listing observations, not hands-on audits. The hypothesis to test is whether understandable consent and prevention of unintended exposure produce value beyond existing privacy tools. Do not claim that competitors lack consent controls without testing them.

## Non-negotiable defaults

| Boundary | Product behavior |
|---|---|
| No automatic sharing | Save always means private save. |
| No implied audience | Recipient starts blank; one verified identity per file. |
| Specific consent | Review exact content and recipient, answer intention, acknowledge copying. |
| No silent receiving | Imports remain encrypted until accepted. |
| No implicit discovery | No phone book, searchable identity, follower graph, or recommendation engine. |
| No public content by default | Public shelf absent until explicitly enabled. |
| Honest reversibility | Delete and block describe only the control they actually provide. |
| No account wall inside app | Local notebook works without identity creation. |
| No coercive retention | No streaks, urgency badges, read receipts, autoplay, or daily engagement targets. |

## First-version decisions

**Notebook first.** The app must be useful with zero contacts. No seeded personal history, fake people, or simulated messages appear.

**Encrypted file exchange.** Chosen for a verifiable end-to-end flow without inventing a trusted delivery server. This is intentionally inconvenient and not a replacement for a mature messenger. It tests consent and identity concepts but does not establish live-chat market fit.

**Temporary by default.** There is no silent persistence. A prominent banner explains session loss. Users may choose passphrase-protected local persistence. A vault is a storage decision, not a new account.

**Mandatory short consent review.** Intention is not morally graded or analyzed by AI. It stays locally in the prepared-file history. A user-chosen delay is additional friction, not the sole safeguard.

**Working label.** Keep branding reversible until a distinctive name is screened and cleared.

## Acceptance criteria

- Saving a note creates no contact action, public object, or app-initiated network request.
- Cancelling review creates no message file and no notification.
- A changed payload or recipient cannot reuse old consent.
- Unverified or blocked recipients cannot receive newly prepared files.
- Received content is not decrypted before explicit acceptance.
- Wrong-recipient, corrupted, or replayed files fail closed.
- The public shelf is absent by default, including direct navigation while disabled.
- Persistence uses encrypted ciphertext; a wrong passphrase does not partially restore data.
- Deletion wording never implies deletion of externally saved copies.

## Usability research before live messaging

Run moderated tasks with 5–8 willing testers using artificial data. Ask them to save a private thought, predict who can see it, prepare a share and cancel, compare fingerprints, open an imported message, and restore a backup. Record observations only with explicit research consent.

Measure:

- Correct predictions of audience and next action.
- Unintended exports and unintended recipient selection.
- Ability to cancel without fear of notification.
- Successful backup/restore and comprehension of session loss.
- Whether friction improves confidence or merely causes frustration.
- Whether users find value with no contacts.

No background analytics are implemented. Do not optimize time spent or contact count as success metrics.

## Release path

1. Complete device/accessibility QA and revise file-handling friction.
2. Test the concept against real adjacent apps and talk to potential users.
3. Select a maintained, reviewed messaging protocol and design consent-aware live transport.
4. Implement key continuity, device lifecycle, delivery reliability, abuse defenses, and recovery choices.
5. Commission independent security review before sensitive-data claims or broad release.
6. Consider sustainable paid utility or subscription only after demonstrating standalone value; avoid ads/data monetization that conflict with the product promise.

## Edition 0.3 design implementation

No visible branding or prompts on arrival. Options reveals the name and brand line, with descriptive destinations. Desktop navigation uses two columns; mobile uses a single scrollable panel. Notes have large titles, restrained metadata, and separate deliberate-sharing controls. The editor prioritizes uninterrupted writing. Instructions for file exchange are available in an expandable section. Privacy limitations and source downloads remain accessible without unlocking or creating a session. Unknown routes fail back to the empty opening. Task navigation moves keyboard focus to main content. All typography is locally available; no motion or decorative imagery is loaded.

## Edition 0.4 frontend

Three main destinations: Notes, Connections, Controls. A task navigation strip supports direct movement; quiet entry remains empty. Connections groups identity cards, preparation, unopened/received files, and prepared records. The scope question explicitly covers the recipient, exact content, and copying consequences in one required acknowledgment. A private reason is optional and never sent.

This release implements the frontend and navigation/draft/error improvements, not every proposed state-machine change. The full future lock-recovery design and first-save storage choice remain outstanding. Manual Save remains the note commit action.

## Edition 0.5 motion and typography principles

User-requested light motion applies to deliberate interactions only. Keep the quiet opening static, never animate all content on repeated renders, never delay lock/close for an exit animation, and show urgent failures immediately. Respect prefers-reduced-motion. Bundle licensed Manrope locally, retain clear fallback fonts and monospace key fingerprints, and preserve readable focus and touch targets.


## Quiet surface principle

The home offers only the name Enselm as its entry. Every action should feel optional and deliberate: open space, restrained type, fine rules, gentle response to touch. Avoid numbered menu choices, heavy cards, and bright filled buttons. Keep legibility and explicit save/lock/consent states; quietness must not obscure a consequence.


## Edition 0.6: deliberate server delivery

The earlier file-only scope is extended by an optional encrypted relay. A saved encrypted vault and local identity are required. Mailbox enrollment and per-person receiving permission are explicit, independent decisions. File download remains default; server queueing requires a deliberate transport choice and exact-content consent. Incoming retrieval happens only when Check messages is chosen and never opens content automatically.

The backend persists only public routing/permission metadata and encrypted envelopes. Queueing is not delivery/read confirmation. Network ambiguity is visible and retry reuses a persisted envelope ID. Existing still home and quiet surfaces remain the product baseline. This release remains owner-private; public access, push, live presence, device synchronization, audited protocol replacement and native mobile remain outside this release.

## Edition 0.7: Maison visual language

A luxury redesign of the same product. Grounds are warm Onyx (default) and an optional Porcelain finish chosen in Controls; the preference is kept in browser storage outside the vault so it applies before unlock. The note editor is always a light sheet. Brass is the single accent and marks only active place, verified keys, and sealing. Note titles use Bodoni Moda, interface text keeps Manrope, and fingerprints use IBM Plex Mono; all are bundled locally. Desktop uses a left rail with the vault state at its foot; phones use a top bar and a floating bottom capsule. Notes are an editorial index rather than cards. The quiet arrival stays still: a static guilloché seal is drawn once behind the Enselm entry, with no animation. Sharing review becomes Seal and send: a pointer must press and hold the seal button for one second, while keyboard activation seals directly after the same required consent. Consent, vault, relay, and storage behavior are unchanged.

Enselm can be added to a phone home screen: the app ships a web app manifest and icons (the guilloché seal with a Bodoni E) and opens standalone. (Edition 0.8 adds a service worker for offline use; see below.)

## Edition 0.8: a notebook you can trust

The notebook is the product; sharing is a deliberate secondary act. This edition removes the reasons a person could lose writing or lose patience.

- **Saved by default.** The first time a task is opened, the space is saved automatically in IndexedDB, encrypted with AES-256-GCM under a non-extractable key that the browser generates and keeps. The still arrival still creates nothing. The temporary, lost-on-reload session remains only as a fallback when the browser refuses storage, and it says so.
- **Passphrase is an optional lock, not a precondition.** Controls → Add a passphrase converts the space to the existing PBKDF2 vault (idle lock, manual lock, unlock screen) and deletes the device key. Existing passphrase vaults are moved from localStorage into IndexedDB on first load, unchanged.
- **Autosave.** The editor saves about 0.7 seconds after typing stops, on leaving, when the tab is hidden, and on photo changes. "Done" returns to Notes. Empty new notes are discarded rather than saved. The unfinished-draft banner remains only for drafts saved by earlier editions.
- **Offline.** A service worker caches only the app's own files, network first, so the app opens without a connection. Notes never pass through it and API requests are never cached.
- **Readable export.** Controls → Export Markdown (and Export as Markdown on a single note) downloads plain Markdown with photos embedded, after a warning that the file is not encrypted.
- **Removed:** the public reading shelf, the countdown pause before sharing, the optional private reason recorded with each share, and the separate Prepared records tab. Connections now has three sections: People, Write, and Messages (received and sent together). Review, exact-content consent and hold-to-seal are unchanged.

Device-key storage protects data at rest from casual inspection of browser files and from scripts reading the key out; it does not protect against someone using the same unlocked browser profile. The passphrase lock is the answer to that, and the copy says so.

Deferred to the Letters edition: invitations by link or QR, merging mailbox enrollment and per-sender permission into accepting an invitation, and making server delivery the default with file exchange as the fallback.

## Edition 0.9: Letters

Sharing becomes **Letters**: a small number of people you chose, and sealed letters between you.

- **Invitation links and QR codes.** My invitation shows a link and a QR code. The link carries the chosen name and public keys in the URL fragment (`#invite=1.<name>.<RSA n>.<P-256 x>.<P-256 y>`), which browsers never send to a server. Invitation files remain available as a fallback.
- **Safety codes.** People compare a 30-digit code (six groups of five, from the first 104 bits of the fingerprint) aloud instead of 64 hex characters. The full fingerprint stays one tap away.
- **Accepting is the permission.** Opening a link asks you to compare the code, then Accept, Compare later or Decline. Accepting marks the person checked and, on the relay edition, allows them on the server, opening your mailbox first if needed with the consequence stated on the same card. Enabling a mailbox allows everyone you already accepted. Manual allow and revoke remain under Details.
- **Server delivery by default** once your mailbox is open; downloading an encrypted file is the fallback. The Pages edition remains file-only.
- **Words.** Connections is Letters (People, Write, Inbox). Check messages is Check for letters.

Nothing about consent, hold-to-seal, opening only by choice, or the absence of notifications and read receipts changed. The protocol is still the prototype protocol; replacing it is the next step before any public launch.
