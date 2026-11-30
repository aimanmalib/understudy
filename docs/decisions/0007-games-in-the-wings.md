# 0007. Games in the wings, and the curtain at the stage door

Date: 30 November 2026.

## Context

Decision 0006 left out hide and seek and other games as "a second idea, not this one". Reading the other entries again
the same morning changed that: the strongest of them let you play, not only watch, and judges are told to poke at
every entry. Most of what this page offered after the show was watching. The question became whether a game could be
the theatre's own idea, with nothing borrowed from another genre.

## Decision

After the show, four short plays open in the prompt book, under "Games in the wings". Each one uses something a
theatre already has, and each works by keyboard, pointer and touch, in three languages, under reduced motion and Pause
motion:

- **Find the understudy** (`src/hunt.js`): the house goes dark, the understudy hides somewhere on the set (behind the
  easel, the moon, the trees, the EXIT sign, among the seats), and you look for it with the follow-spot. The prompt
  book says warmer or colder in words, so the game can be played without seeing the stage.
- **The telegraph key** (`src/telegraph.js`): tap a page's name in Morse (or type it), the ghost light taps it back,
  and the stage door to that page opens. It is the ghost light's signal (decision 0005) turned around.
- **Line!** (`src/prompter.js`): the understudy forgets its way out mid-line and you prompt it from the prompt corner.
  A near miss counts, a wrong answer gets a hint, and "Tell me" gives the line.
- **Today's house** (`src/house.js`, `api/house.mjs`): the house manager counts the shows started today, counting
  yours, and the number goes on your ticket stub. It stores one number per day and nothing about the visitor.

A slip through the curtain invites you to the first game, so a judge who never scrolls still finds it
(`src/invite.js`). Leaving by any way out drops a red curtain that rises on the page you arrive at
(`src/curtain-exit.js`, a cross-document view transition where the browser has one). "Also close" now says why each
other page is close ("“shop”, one letter off").

Still left out: platformers, pixel hunts, anything with a score to beat, and anything that needs the show to be watched
before the way out is offered. The first screen is unchanged.

## Consequences

- The 404 grew from about 54 KB to 63.1 KB compressed; the budget in `scripts/size.mjs` is 64 KB and says why.
- Four browser specs cover the new parts (`hunt`, `telegraph`, `house`, `curtain`), in Chromium and iPhone 13 WebKit.
- Each game is one module wired in `src/plays.js`; removing a game is removing its line there and its markup.
- The view transition opts the whole site in (`@view-transition` in `curtain.css`); ordinary page changes run no
  animation. Rolling the curtain back is removing that rule and `src/curtain-exit.js`.
