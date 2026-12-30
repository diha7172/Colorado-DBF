# Colorado Design Build Fly website

Source for [coloradodbf.org](https://www.coloradodbf.org), the site for Colorado Design Build Fly, a recognized student organization at the University of Colorado Boulder that competes in AIAA Design/Build/Fly.

Plain HTML, CSS and JavaScript. No build step, no framework, nothing to install. Edit a file, push, and GitHub Pages redeploys it.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: hero with the fly-off countdown, season updates, subteams, leads, sponsors |
| `about.html` | How the team works, the subteams, aircraft by season, history |
| `team.html` | Officers, subteam leads and faculty advisor with photos |
| `competition.html` | What AIAA DBF is, 2026 figures, the season timeline, track record |
| `events.html` | Meeting types, calendar links, what a season looks like |
| `resources.html` | Software, shop trainings, Teams / Overleaf / GitHub |
| `sponsorship.html` | Partnership levels, in-kind needs, where money goes, the deck, partner logos |
| `join.html` | How to join (Teams, not the old interest form, which is closed), what to expect, FAQ |
| `contact.html` | Team inbox, leadership, advisors, socials |
| `privacy.html` | Privacy Policy, Terms of Use and accessibility contact. Linked in every footer |
| `404.html` | Not-found page. Its links start with `/` so it works at any address |

Shared files live in `assets/`:

- `assets/css/style.css` is the whole stylesheet. Colours and fonts are variables at the top. Headings use Archivo (narrowed with `font-stretch`), body text uses IBM Plex Sans and small labels use IBM Plex Mono. The font files are in `assets/fonts/`, so nothing loads from Google. Add `section--paper` to any `<section>` to flip it to the light cream colour; everything inside adapts on its own. Each main page has one light section, so the page doesn't read as one long black block. The animation lives in the "motion" section near the bottom. It's kept to the hero, photos opening up as you scroll to them, the timelines and the 3D plane on the home page, and it switches off for anyone who has reduced motion turned on.
- `assets/js/main.js` handles the mobile menu, the "on this page" links, the countdown, scroll reveals and count-up numbers, the airflow lines on the home page, the photo lightbox and click-to-copy emails. The FAQ on the join page uses plain `<details>` tags, so it works without any script.
- `assets/js/home.js` is only for the home page. It brings the headline in letter by letter and draws the 3D plane next to the subteam list. On a computer that section locks in place while you scroll through the subteams, on phones the plane just turns. The `poses` list near the bottom sets what the plane does for each subteam, in the same order as the list in `index.html`. It's a generic plane, so nothing about our current design is on the site. Keep it that way.
- `assets/js/vendor/` holds [GSAP](https://gsap.com) 3.15.1 with its ScrollTrigger and SplitText plugins, which `home.js` needs. It's free to use under their standard license. Don't edit these files, replace them if you want a newer version.
- `assets/img/` holds every photo, sorted by section. Keep new photos under about 1600px wide and saved as JPEG so the site stays fast. Each photo also has smaller copies next to it (`photo-480w.jpg`, `photo-800w.jpg` and so on, or `-160w` and `-400w` for headshots) so phones don't download the full size file. After adding or replacing a photo, run `python3 tools/resize_images.py` from the repo root to make them (it needs Pillow: `pip install pillow`).
- `assets/docs/` holds the sponsorship deck PDF that the sponsorship page embeds and links.
- `assets/brand/` holds the logo as SVG: mark only, horizontal and stacked lockups, each in white (for dark backgrounds) and black (for light), plus single-colour versions for print or embroidery. Use these for shirts, the deck and social posts.

## Common edits

**Update leadership.** Open `team.html`, `contact.html`, `about.html` (the org chart) and the leads grid on `index.html`, find the person's block, and change the name, role and email. Photos go in `assets/img/leads/` as square JPEGs. The home page grid ends with a "Join the team" tile. With 11 leads that makes 12 and every row is full, so check the last row if the number changes.

**Post a season update.** The "Season updates" list on `index.html` is a plain `<ul class="news">`. Copy one `<li>`, change the date and text, and put it at the top. Keep three or four, delete the oldest.

**Bump the "Last updated" date.** It's in the footer of every page. Search for `Last updated` and change the month.

**Add a photo to a page.** Copy an `<img>` tag from the same kind of spot on any page (a hero, a gallery, a headshot) and change the file names in `src` and `srcset` and the `width` and `height` to the new photo's real size. The `sizes` value tells the browser how wide the photo shows, so keep the one from the spot you copied. A plain `<img src="...">` still works, it's just slower on phones.

**Make a photo open bigger when clicked.** Wrap the `<img>` in `<a class="zoom" href="same/image.jpg">`. The caption in the `<figcaption>` shows under it.

**Add or rename a section on About, Competition or Sponsors.** Those pages have a row of links under the header (`<nav class="jump">`). Each link points to a section's `id`, so add a link there if you add a section.

**Add a sponsor.** Put the logo in `assets/img/sponsors/` (SVG or transparent PNG, white or light logos look best on the dark background). Then add a link in the `logos` grid on both `index.html` and `sponsorship.html`. If the logo is too dark to read on black, add `class="logo--light"` to the link and it gets a white tile. Strategic partners get a full `partner` row on `sponsorship.html` with a short write-up.

**Change sponsorship levels.** The tier cards and the entitlement table are both in `sponsorship.html`. Replace the PDF in `assets/docs/` with the same filename when a new deck is ready, or update the filename in `sponsorship.html` and the footer of every page. Phones show a picture of the cover instead of the PDF, so replace `assets/docs/partnership-proposal-cover.jpg` too (a JPEG of page 1, 900px wide).

**Change the season dates.** Search for `2027` across the HTML files. The timeline lives in `competition.html`. Move the `now` class to whichever timeline step the team is on (there are timelines on `about.html`, `competition.html` and `events.html`). The notice bar at the top of the home page hides itself after the date in its `data-until`.

## Writing and CU rules

Keep the writing plain. Say what the team does in short sentences, the way other DBF teams do. No jokes, slogans or hype, and don't describe a photo as something it isn't.

We're a recognized student organization, so the [RSO agreement](https://www.colorado.edu/involvement/media/1384) applies to the site too:

- Every page says we're a student organization and don't represent the University. Leave that line in the footer.
- Don't put the University name before ours. "Design/Build/Fly at CU Boulder" is fine, "CU Boulder Design/Build/Fly" isn't.
- No interlocking CU without approval, and no Ralphie or athletics logos at all. Logos get reviewed through studentorganizations@colorado.edu.
- Only use photos we took or have permission to use, and only use a sponsor's logo if they said yes.
- Results and numbers have to match what AIAA published. The same goes for the sponsorship packet.

## Privacy: no trackers

Right now the site sets no cookies, has no analytics or ad pixels, and doesn't load anything from another company when a page opens. That's why nobody has to accept cookies, there's nothing to ask permission for.

The small privacy notice in the corner comes from `main.js`. It only tells people what the site does and links to `privacy.html`. Closing it saves `privacy-notice` in the browser's local storage so it doesn't come back on every page. That's the only thing the site saves. It is not a consent banner, so it doesn't cover you if you add a tracker.

Please keep it that way. If the team ever wants Google Analytics, a Meta or TikTok pixel, or an embedded YouTube, Instagram or map box, it can't load until the visitor clicks accept, and that means adding a real consent banner first. A banner that shows up while the tracker is already running doesn't count. Normal links to other sites are fine, since nothing loads until someone clicks.

`privacy.html` tells visitors all of this, so it has to stay true. A privacy page that says one thing while the site does another is worse than not having one. If you add a form, analytics, an embed or anything else that touches visitor data, or move off GitHub Pages, change that page and the effective date in the same commit. It's written in the usual policy style, so the "keep it plain" rule above is looser there. People can also use it to ask for a photo to come down, to have their emails deleted or to report an accessibility problem, so whoever runs dbf@colorado.edu needs to answer those.

To check, open the page in a private window, open the browser dev tools, go to the Network tab and reload. Everything in the list should come from `www.coloradodbf.org`.

## After changing the CSS or JavaScript

The pages load `style.css?v=...` and `main.js?v=...`. The code after `v=` is the first 8 characters of the file's md5. Update it on every page when a file changes, otherwise returning visitors can get the old version from their browser cache.

## Running it locally

Any static server works. From the repo folder:

```
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Hosting: GitHub Pages at www.coloradodbf.org

The site is hosted on GitHub Pages, straight from this repository, through the workflow in `.github/workflows/deploy.yml`. Every push to the default branch deploys it. It is also reachable at https://diha7172.github.io/Colorado-DBF/, which redirects to the domain once the domain is connected.

The domain `coloradodbf.org` is registered at Spaceship (spaceship.com) on the `dbf@colorado.edu` account, auto-renewing yearly. The old `coloradodbf.com` is registered elsewhere at GoDaddy and still serves the previous Google Site.

**Connecting the domain (repo owner, in this order):**

1. In Spaceship, open the domain, then Advanced DNS, and add these records (delete any parking records that are already there):

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| CNAME | `www` | `diha7172.github.io` | 30 min |
| A | `@` | `185.199.108.153` | 30 min |
| A | `@` | `185.199.109.153` | 30 min |
| A | `@` | `185.199.110.153` | 30 min |
| A | `@` | `185.199.111.153` | 30 min |

2. Wait until `nslookup www.coloradodbf.org` answers with `diha7172.github.io` (usually under an hour).
3. Only then, in the repo go to Settings, then Pages, enter `www.coloradodbf.org` under Custom domain and save. When the DNS check is green, tick Enforce HTTPS.

All of this is done. The `CNAME` file in the repo root holds the domain, so leave it in place; deleting it detaches the domain on the next deploy.

**Moving to an organisation account later.** Transfer the repository to the organisation (Settings, then Danger Zone, then Transfer). GitHub keeps the Pages site and the custom domain, and the only DNS change is the `www` CNAME target, which becomes `<organisation>.github.io`.
