# Submission: The Understudy

Text for the haX.baby submission form (30 Nov 2026, 05:17–17:17 IST). Fields as listed in the brief.

## Live site

https://understudy.sasateguh.com

## One broken URL on the same site

https://understudy.sasateguh.com/tickts

## Repository

https://github.com/aimanmalib/understudy

## Story: theme, idea, how it was built

### Short (about 60 words)

Haunted, "The Last Transmission". A missing page is a theatre that broadcast its plays live until the night it went
dark. The understudy, a ghost who goes on when the lead doesn't show up, reads your broken address, tells you plainly
what went wrong and where to go, then goes on air as the page you wanted, in cardboard. Real 404s, three languages,
keyboard, reduced motion and offline.

### Full (about 280 words)

World: Haunted, "The Last Transmission". The lost destination is a theatre that broadcast its plays live on the radio,
until the night it went dark. Theatres leave one bare bulb burning on the empty stage overnight, the ghost light, and
the old story says it's there so the theatre's ghosts can perform. My ghost is the understudy: the actor who goes on
when the lead doesn't show up. A missing page is the role nobody rehearsed; the understudy plays it anyway. The stage
is the receiver, the performance is the fragment of the last broadcast, and the EXIT sign over the stage door is the
one signal that still remembers the way back.

When you land on a missing address, the first screen tells you in plain words what went wrong and how to get out:
a missing letter, two swapped letters, a stray bracket copied from a chat message, wrong capitals, a `.php` ending,
a robot looking for WordPress, a status code. The closest real page sits right there as a glowing green exit sign,
next to Home, Back and Search. If a link on another site sent you, it says so: that link is out of date, not you.
Nobody has to play along to get home.

If you do want the show: the understudy has already slipped a note through the curtain ("Psst. /tickts? I know
that one."). Knock three times, the curtain rises, the ON AIR lamp comes on, and the understudy performs
the page you asked for, in cardboard, built from the words in your address. Then it drops the act, whispers what
really happened, and points at the stage door. Pull the costume off and there was never a page behind it. Come back
and it remembers you: the cardboard tears, it hands you a marker, and on the fifth visit it takes a curtain call with
every page you lost standing on stage. There's a lighting desk with real faders: bring the house lights up and every
seat is empty except one. Mash the keyboard and the understudy wears the keys you pressed; type /418 and it's a
cardboard teapot, /null and it plays nothing at all, an emoji and it wears that. Turn the sound on and it speaks its
lines on air in your browser's own voice. Leave the tab and come back, and you catch it rehearsing someone else's
page. Open the browser tools and there's a ghost in the console. Thirty-three roles to collect, seventeen of them
secret. And on the call board you can pin a note for the next lost visitor: phrases only, so it stays kind, and it
reads in their language, not yours.

How I built it: plain HTML, CSS and SVG with small ES modules, no framework and no runtime dependencies, served by
nginx with a real 404 for every missing route, including /404 itself. The diagnosis checks 26 kinds of mistake and
finds the closest page by edit distance. Every word on stage lives in JSON, in English, Malay and Hindi. 35 unit
tests and 22 browser tests (Chromium and iPhone WebKit), zero axe violations, about 44 KB compressed plus two small
font subsets.

## AI tools used, and what each helped with

- Claude (Anthropic): before kickoff, helped me plan: a shortlist of ideas, the rules for reading an address, the
  scope and the checks. I picked this idea.
- Claude Code (Anthropic's coding agent, model Claude Opus 5.5): during the event, fitted the idea to the Haunted
  brief and wrote the code, tests, page copy, the Malay and Hindi translations and the SVG drawings, in commits
  spread across the event.
- ElevenLabs: the narration of the 60-second screen recording is my own cloned voice (AI). The recording itself is
  the live site in a real browser.
- No AI runs on the live site; everything the understudy says comes from files in the repository. With sound on,
  the browser's own built-in text-to-speech voice reads those lines.

## Credits

nginx, esbuild, Playwright and axe-core (tools); IM Fell English (SIL Open Font License) and Permanent Marker by Font
Diner (Apache License 2.0), subsets in the repository; knock sounds in the screen recording: Kenney impact sounds (CC0).

## Screen recording (optional, 60 seconds)

53 seconds, the live site in a real browser, narrated in my cloned voice (labelled as AI above): the first screen, the
show, a keyboard mash played as a cardboard keyboard, the lighting desk driven from the keyboard, three languages, a
secret role, the curtain call, and `curl -I` returning 404 for a shallow and a nested missing address.