# 0004. The call board: notes for the next lost visitor, made of phrases

Date: 29 November 2026.

## Context

One of the brief's side quests is a guestbook of the lost: let visitors leave a note for the next person who gets
lost. A guestbook shows strangers' writing to strangers, and to the judges, during judging, with nobody awake to
moderate it. The brief also asks for content that is safe and kind. Until now the theatre had no backend at all.

## Decision

- A note is two phrase ids from `content/callboard.json`: a template ("Try {word}.", "Beware of {word}.") and a word
  ("the exit", "the trapdoor"). Nothing else is accepted, so a note can't be unkind, can't carry a link, and can't
  be anything but a line from the theatre.
- Because only ids are stored, a note reads in whoever opens the board's language: pinned in Malay, read in Hindi.
- One tiny service, `api/server.mjs` (Node, no dependencies), in its own read-only container behind the site's
  nginx at `/api/notes`. The store (`api/callboard.mjs`) keeps the last 200 notes in one JSON file on the host,
  allows one note per visitor every 20 seconds and 30 a minute in all, and refuses an exact repeat of the newest
  note. No IP address or anything else about the visitor is written down; the rate limit lives in memory.
- `POST` must be `application/json`, so another site can't post notes from a visitor's browser without a CORS
  preflight, which the API doesn't answer.
- The board is an extra. If the API is down or the visitor is offline, the page says the board is backstage and
  shows the three notes the cast pinned before opening night. nginx resolves the API per request, so the theatre
  starts and serves without it.
- `server.js` runs the same store in memory, so `npm start` and the tests have a working board.

## Consequences

- The theatre is no longer purely static. Everything else still works from plain files, and the 404 status, the
  strip and the show don't depend on the API.
- Notes are anonymous and short-lived (the last 200), and need no moderation.
- Rolling back is removing the `location = /api/notes` block and the `api` service; the page falls back to the
  cast's notes by itself.
