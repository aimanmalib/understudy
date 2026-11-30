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

### Medium (about 210 words, if the form's field is short)

Haunted, "The Last Transmission". My lost destination is a theatre that broadcast its plays live on the radio until
the night it went dark. Its ghost is the understudy, the actor who goes on when the lead doesn't show up.

The first screen says in plain words what went wrong (a missing letter, a stray bracket from a chat message, wrong
capitals, a robot looking for WordPress, a status code) and puts the closest real page next to Home, Back and Search.
If a typo could mean two pages, both are offered. Nobody has to play along to get home.

If you want the show, knock three times: the curtain rises, the ON AIR lamp comes on, and the understudy performs the
page you asked for, in cardboard, built from your address. Then it drops the act and points to the stage door, and
the ghost light starts flickering the way out in Morse, the way the station signed off. Thirty-five roles (eighteen
secret), a lighting desk, a call board for the next lost visitor, a ticket stub to keep, three languages.

Plain HTML, CSS and SVG with small ES modules, served by nginx with a real 404 for every missing route; 40 unit tests
and 34 browser tests, zero axe violations.

### Full (about 450 words)

World: Haunted, "The Last Transmission". The lost destination is a theatre that broadcast its plays live on the radio,
until the night it went dark. Theatres leave one bare bulb burning on the empty stage overnight, the ghost light, so
the theatre's ghosts can perform. My ghost is the understudy, the actor who goes on when the lead doesn't show up. A
missing page is the role nobody rehearsed; the understudy plays it anyway.

The first screen tells you in plain words what went wrong and how to get out: a missing letter, swapped letters, a
stray bracket from a chat message, wrong capitals, a `.php` ending, a robot looking for WordPress, a status code, a
path three folders deep. The closest real page waits as a glowing green exit sign, next to Home, Back and Search;
if a typo could mean two pages, both are offered. Nobody has to play along to get home.

If you want the show, the understudy has already slipped a note through the curtain ("Psst. /tickts? I know that
one."). Knock three times: the curtain rises, the ON AIR lamp comes on, and the understudy performs the page you
asked for, in cardboard, built from the words in your address. Then it drops the act, says what really happened,
and points at the stage door. A moment later the ghost light starts to flicker in Morse, the way the station signed
off, and a strip of telegraph tape spells out the way home. /418 is a cardboard teapot, /null plays nothing at all, /deep/lost/page is a
breadcrumb trail with the missing door crossed out, an emoji is a hand-made costume: thirty-five roles, eighteen of
them secret. Come back and it remembers you, until the fifth visit's curtain call. There's a lighting desk with real
faders, a call board where you pin a note for the next lost visitor (phrases only, so it stays kind, and it reads in
their language, and from your second visit a note drifts onto the stage), a ticket stub to keep, lines spoken in your
browser's own voice when sound is on, a Pause motion switch, and a ghost in the console for whoever checks the status
code (type understudy.help() and the stage takes cues).

How I built it: plain HTML, CSS and SVG with small ES modules, no framework, served by nginx with a real 404 for
every missing route, including /404 itself. Every word lives in JSON, in English, Malay and Hindi. 40 unit tests,
34 browser tests in Chromium and iPhone WebKit, zero axe violations, Lighthouse 100 for performance and accessibility on the live 404 itself, about 53 KB
for the 404.

## AI tools used, and what each helped with

- Claude (Anthropic): before kickoff, helped me plan: a shortlist of ideas, the rules for reading an address, the
  scope and the checks. I picked this idea.
- Claude Code (Anthropic's coding agent, model Claude Opus 5.5): during the event, fitted the idea to the Haunted
  brief and wrote the code, tests, page copy, the Malay and Hindi translations and the SVG drawings, in commits
  spread across the event. On the last morning it also read other entries' public repositories and the participant
  chat to find what mine lacked, and ran several Claude Code sub-agents in parallel to build the games in the wings.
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