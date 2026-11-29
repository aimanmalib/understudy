# 0001. World: Haunted. The understudy works in a dark theatre

Date: 29 November 2026, at kickoff.

## Context

The brief released at kickoff (hax.baby/hack404/problem) asks each team to choose one world: Haunted ("The Last
Transmission"), Cute ("The Pocket Post Office") or Old computer ("Insert Disk 404"), give the visitor something to
discover, and leave a clear way home. The idea planned before kickoff was a 404 that wears a cardboard costume of
the page you asked for, with an honest explanation underneath. Planning was allowed before kickoff; code and design
were not, so everything in this repository was made after 29 Nov 2026 11:47 UTC.

## Decision

Haunted. A missing page is a theatre that has gone dark. This theatre broadcast its plays live on the radio, until
the night it went dark, which makes the brief's "station that went silent" a place of our own rather than a copy of
the sample. Theatres leave one bare bulb burning on the empty stage overnight, the ghost light, and some say it is
there so the theatre's ghosts can perform. The ghost here is the understudy: the actor who goes on when the lead
doesn't show up. That gives the costume idea its own logic.

The Haunted brief maps one to one:

| Brief (Haunted, "The Last Transmission") | Here |
|---|---|
| A station that went silent | A theatre that broadcast its plays live, until the night it went dark |
| Build its receiver | Build its stage: three knocks tune in, and the ON AIR lamp comes on |
| Recover a fragment of the final broadcast | The understudy performs the page you wanted, then whispers what really went wrong |
| One signal that still remembers the way back | The EXIT sign over the stage door: the closest real page |
| Bone-white lettering, red recording ink, tuning phosphor; let the silence tell the story | The brief's own palette (#12090c, #f1e6d6, #ff5c61, #9dff7a), red stage directions in a prompt book, an empty stage |

The revised brief (updated after kickoff) adds "invent your own original place inside it" and "don't copy the Lunar,
Clover Lane, or Side B samples verbatim"; this entry takes the station's logic into a theatre instead of building a
radio receiver.

## Consequences

- Dark interface by default; every colour pair is checked for contrast (axe in the end-to-end tests).
- Theatre lore supplies the details people discover: the three knocks (*les trois coups*), the curtain call,
  "break a leg", the Scottish play superstition, Hamlet's skull, *exit, pursued by a bear*.
- The honest strip at the top stays plain and theatre-free, so nobody has to play along to get home.
