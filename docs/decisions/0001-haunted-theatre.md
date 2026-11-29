# 0001. World: Haunted. The understudy works in a dark theatre

Date: 29 November 2026, at kickoff.

## Context

The brief released at kickoff (hax.baby/hack404/problem) asks each team to choose one world: Haunted ("The Last
Transmission"), Cute ("The Pocket Post Office") or Old computer ("Insert Disk 404"), give the visitor something to
discover, and leave a clear way home. The idea planned before kickoff was a 404 that wears a cardboard costume of
the page you asked for, with an honest explanation underneath. Planning was allowed before kickoff; code and design
were not, so everything in this repository was made after 29 Nov 2026 11:47 UTC.

## Decision

Haunted. A missing page is a theatre that has gone dark. Theatres leave one bare bulb burning on the empty stage
overnight, the ghost light, and some say it is there so the theatre's ghosts can perform. The ghost here is the
understudy: the actor who goes on when the lead doesn't show up. That gives the costume idea its own logic.

The Haunted brief maps one to one:

| Brief (Haunted) | Here |
|---|---|
| A station that went silent | A theatre that went dark |
| Build its receiver | Build its stage: three knocks start the show |
| Recover a fragment of the final broadcast | The understudy performs the page you wanted, then whispers what really went wrong |
| Find a working route home | The stage door: an EXIT sign to the closest real page |
| Bone-white lettering, red recording ink, let the silence tell the story | Bone-white type, red stage directions in a prompt book, an empty stage |

## Consequences

- Dark interface by default; every colour pair is checked for contrast (axe in the end-to-end tests).
- Theatre lore supplies the details people discover: the three knocks (*les trois coups*), the curtain call,
  "break a leg", the Scottish play superstition, Hamlet's skull, *exit, pursued by a bear*.
- The honest strip at the top stays plain and theatre-free, so nobody has to play along to get home.
