# Judge pack

One picture for each thing the brief asks about, taken from the live site by `node scripts/judge-pack.mjs` (Chromium
at 1366 × 768, and WebKit as an iPhone 13). Every picture has the address that makes it, so you can open the real thing.
The same pack as a PDF to print or skim: [`judge-pack.pdf`](judge-pack.pdf).
The browser tests that check each behaviour are listed in the [README's judge table](../README.md#for-the-judges-every-check-and-where-it-is-proven).

## Helpful while lost (20)

| | |
|---|---|
| <img src="media/judge/01-first-screen.jpg" width="420" alt="The first screen at /tickts: what went wrong in plain words, the closest page, Home, Back and Search."> | **The first screen, before anything moves.** [`/tickts`](https://understudy.sasateguh.com/tickts): what went wrong in plain words, the page you most likely meant, and Home, Back and Search. It works without JavaScript. |
| <img src="media/judge/02-also-close.jpg" width="420" alt="At /shoe the strip names the closest page and the other one just as close, each with the word it is close to."> | **When a typo is just as near two pages, both, each with why.** [`/shoe`](https://understudy.sasateguh.com/shoe). |
| <img src="media/judge/06-breadcrumb.jpg" width="420" alt="A deep missing address, /deep/lost/page, with the way back up."> | **Deep addresses.** [`/deep/lost/page`](https://understudy.sasateguh.com/deep/lost/page): the costume and the way out work at any depth. |
| <img src="media/judge/10-search-typo.jpg" width="420" alt="Search for tickts finds Tickets."> | **Search reads typos.** [`/search?q=tickts`](https://understudy.sasateguh.com/search?q=tickts). |
| <img src="media/judge/09-programme.jpg" width="420" alt="The programme page lists the roles, with an address to try for each."> | **The programme** ([`/shows`](https://understudy.sasateguh.com/shows)): an address to try for every role, and hints at the secret ones. |

## Weird: the understudy plays the page you asked for (30)

| | |
|---|---|
| <img src="media/judge/03-the-show.jpg" width="420" alt="The understudy in a cardboard costume made from the address /our-pricing-plans."> | **Knock three times and the show starts.** [`/our-pricing-plans`](https://understudy.sasateguh.com/our-pricing-plans): the costume is cut from the words of your address. |
| <img src="media/judge/04-morse.jpg" width="420" alt="The ghost light has spelled TICKETS in Morse, decoded on a tape."> | **The ghost light spells the way out in Morse**, and a paper tape decodes it as it goes. |
| <img src="media/judge/05-teapot.jpg" width="420" alt="At /418 the understudy plays a teapot."> | **Secret roles.** [`/418`](https://understudy.sasateguh.com/418) is one of thirty-two; every common status code has its own, like [`/451`](https://understudy.sasateguh.com/451), and [`/judge`](https://understudy.sasateguh.com/judge) is another. |
| <img src="media/judge/23-status-451.jpg" width="420" alt="At /451 the understudy holds a licence refused by the Lord Chamberlain's office."> | **Every common status code has a role.** [`/451`](https://understudy.sasateguh.com/451): refused a licence by the Lord Chamberlain, who censored British theatre from 1737 to 1968; the strip still says plainly what the code means. Try `/401`, `/429`, `/503`. |
| <img src="media/judge/21-judge.jpg" width="420" alt="At /judge the understudy plays a judge holding a scorecard on a clipboard."> | **A role for whoever is judging.** [`/judge`](https://understudy.sasateguh.com/judge): a scorecard on a clipboard, scoring the visitor. |
| <img src="media/judge/08-curtain-call.jpg" width="420" alt="The curtain call after the fifth lost address in one visit."> | **The curtain call** after the fifth lost address in one visit ([`/the-final-act`](https://understudy.sasateguh.com/the-final-act)). |

## Delight: plays after the show (15)

| | |
|---|---|
| <img src="media/judge/14-the-plays.jpg" width="420" alt="Below the stage, after the show: Find the understudy, the telegraph key, Line! and the house count."> | **Plays wait in the prompt book once the show is over.** |
| <img src="media/judge/18-invitation.jpg" width="420" alt="A paper slip on the stage: the understudy offers to hide."> | **The understudy offers to hide**, a slip on the stage that leads to the game. |
| <img src="media/judge/15-find-the-understudy.jpg" width="420" alt="The house is dark and a follow-spot searches the stage."> | **Find the understudy**: the house goes dark and you look for it with a follow-spot, by pointer, finger or arrow keys. |
| <img src="media/judge/16-telegraph.jpg" width="420" alt="The telegraph key: CAST was sent and the stage door to Cast is open."> | **The telegraph key**: tap a page in Morse (or type it) and the stage door to it opens. |
| <img src="media/judge/17-line.jpg" width="420" alt="Line!: the visitor prompted /tickets and the understudy says its line."> | **Line!**: the understudy forgets its way out and you prompt it. A near miss counts. |
| <img src="media/judge/19-curtain.jpg" width="420" alt="Red velvet falling over the page as the visitor leaves for Tickets."> | **The curtain falls as you leave** by any way out, and rises on the page you arrive at. |
| <img src="media/judge/12-stage-door.jpg" width="420" alt="The Tickets page says you came through the stage door."> | **The real page says you came through the stage door.** |

## Accessible (15) and well made (20)

| | |
|---|---|
| <img src="media/judge/22-commentary.jpg" width="420" alt="Director's commentary on: six numbered labels on the stage, each saying how that part works."> | **Director's commentary**: press Commentary in the strip and numbered labels say how each part of the stage works; a screen reader gets the same notes as a list. |
| <img src="media/judge/11-pause-motion.jpg" width="420" alt="Pause motion is on: the Morse tape is printed at once and nothing moves."> | **Pause motion**: everything that moves stops, the Morse tape is printed at once, and the choice is remembered. Reduced motion is honoured on its own. |
| <img src="media/judge/07-hindi.jpg" width="420" alt="The first screen in Hindi."> | **English, Malay and Hindi**, complete, switched without a reload. |
| <img src="media/judge/13-phone-first-screen.jpg" width="220" alt="The first screen on an iPhone 13."> <img src="media/judge/20-phone-plays.jpg" width="220" alt="The plays on an iPhone 13."> | **On a phone** (WebKit as an iPhone 13): the first screen and the plays. |

The status code, the headers and the measured numbers (Lighthouse on the live 404 itself, axe, Slow 3G, page weight)
are in [`docs/MEASURED.md`](MEASURED.md).
