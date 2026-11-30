# Submission: The Understudy

Text for the haX.baby submission form (30 Nov 2026, 05:17–17:17 IST). Fields as listed in the brief.

## Live site

https://understudy.sasateguh.com

## One broken URL on the same site

https://understudy.sasateguh.com/tickts

## Repository

https://github.com/aimanmalib/understudy

## Story: theme, idea, how it was built

### Short (about 75 words)

Haunted, "The Last Transmission". A missing page is a theatre that broadcast its plays live until the night it went
dark. The understudy, a ghost who goes on when the lead doesn't show up, reads your broken address, tells you plainly
what went wrong and where to go, then goes on air as the page you wanted, in cardboard. After the show, four games
in the wings. Real 404s, three languages, keyboard, reduced motion and offline.

### Medium (about 230 words, if the form's field is short)

Haunted, "The Last Transmission". My lost destination is a theatre that broadcast its plays live on the radio until
the night it went dark. Its ghost is the understudy, the actor who goes on when the lead doesn't show up.

The first screen says in plain words what went wrong (a missing letter, a stray bracket from a chat, wrong capitals,
a status code) and puts the closest real page next to Home, Back and Search.
If a typo could mean two pages, both are offered, each with why. Nobody has to play along to get home.

If you want the show, knock three times: the curtain rises, the ON AIR lamp comes on, and the understudy performs the
page you asked for, in cardboard, built from your address. Then it drops the act, and the ghost light flickers the
way out in Morse, the way the station signed off. Forty-nine roles (thirty-two
secret, every common status code among them), a lighting desk, and four games in the wings: find the understudy in the
dark with a follow-spot, tap a page on a telegraph key, prompt its forgotten line, see today's house. Leave and a
curtain falls. Three languages.

Plain HTML, CSS and SVG with small ES modules, served by nginx with a real 404 for every missing route; 59 unit tests
and 99 browser tests in two engines, zero axe violations.

### Full (about 525 words)

World: Haunted, "The Last Transmission". The lost destination is a theatre that broadcast its plays live on the radio,
until the night it went dark. Theatres leave one bare bulb burning on the empty stage overnight, the ghost light, so
the theatre's ghosts can perform. My ghost is the understudy, the actor who goes on when the lead doesn't show up. A
missing page is the role nobody rehearsed; the understudy plays it anyway.

The first screen tells you in plain words what went wrong and how to get out: a missing letter, swapped letters, a
stray bracket from a chat message, wrong capitals, a `.php` ending, a robot looking for WordPress, a status code, a
path three folders deep. The closest real page waits as a glowing green exit sign, next to Home, Back and Search;
if a typo could mean two pages, both are offered, each with why. Nobody has to play along to get home.

If you want the show, the understudy has already slipped a note through the curtain ("Psst. /tickts? I know that
one."). Knock three times: the curtain rises, the ON AIR lamp comes on, and the understudy performs the page you
asked for, in cardboard, built from the words in your address. Then it drops the act, says what really happened,
and points at the stage door. A moment later the ghost light starts to flicker in Morse, the way the station signed
off, and a strip of telegraph tape spells out the way home. /418 is a cardboard teapot, /null plays nothing at all, /deep/lost/page is a
breadcrumb trail with the missing door crossed out, an emoji is a hand-made costume: forty-nine roles, thirty-two of
them secret. Come back and it remembers you, until the fifth visit's curtain call. There's a lighting desk with real
faders, a call board where you pin a note for the next lost visitor (phrases only, so it stays kind, and it reads in
their language, and from your second visit a note drifts onto the stage), a ticket stub to keep, lines spoken in your
browser's own voice when sound is on, a Pause motion switch, and a ghost in the console for whoever checks the status
code (type understudy.help() and the stage takes cues). After the show, four games wait in the wings: the house goes
dark and you find the understudy with a follow-spot; you tap a page on a telegraph key and its stage door opens; the
understudy forgets its way out and you prompt it; and the house manager counts today's lost visitors, your number
printed on your ticket. Leave by any way out and a red curtain falls, then rises on the page you arrive at.

How I built it: plain HTML, CSS and SVG with small ES modules, no framework, served by nginx with a real 404 for
every missing route, including /404 itself. Every word lives in JSON, in English, Malay and Hindi. 59 unit tests,
99 browser tests in Chromium and iPhone WebKit, zero axe violations, Lighthouse 87–100 for performance and 100 for
accessibility on the live 404 itself, about 74 KB for the 404.

## AI tools used, and what each helped with

- Claude (Anthropic): before kickoff, helped me plan: a shortlist of ideas, the rules for reading an address, the
  scope and the checks. I picked this idea.
- Claude Code (Anthropic's coding agent, model Claude Opus 5.5; one early CI-config commit, `41e5d2b`, by Claude Fable 5.1): during the event, fitted the idea to the Haunted
  brief and wrote the code, tests, page copy, the Malay and Hindi translations and the SVG drawings, in commits
  spread across the event. On the last day it also read other entries' public repositories and the participant
  chat to find what mine lacked, and ran several Claude Code sub-agents in parallel to build the games in the wings,
the curtain at the stage door, the reasons beside each suggestion and the last afternoon's upgrades, and to red-team
the result.
- ElevenLabs: the narration of the 60-second screen recording is my own cloned voice (AI), and its speech-to-text
  (Scribe) checked that the narration matches the script. The recording itself is the live site in a real browser.
- No AI runs on the live site; everything the understudy says comes from files in the repository. With sound on,
  the browser's own built-in text-to-speech voice reads those lines.

## Credits

nginx, esbuild, Playwright and axe-core (tools); IM Fell English (SIL Open Font License) and Permanent Marker by Font
Diner (Apache License 2.0), subsets in the repository; knock sounds in the screen recording: Kenney impact sounds (CC0).

## Screen recording (optional, 60 seconds)

https://youtu.be/5XtNRbFUaHs (unlisted). A 33-second cut for sharing: https://youtu.be/n8YsnHY-oFk

58 seconds, the live site in a real browser, narrated in my cloned voice (labelled as AI above): the first screen and
its keyboard flow, the show, the ghost light spelling the way out in Morse, finding the understudy in the dark with
the follow-spot, tapping CAST on the telegraph key until the stage door to Cast opens, a keyboard mash in three
languages, the document request answered 404 in the browser's Network panel, and `curl -I` returning 404 for a shallow
and a nested missing address.