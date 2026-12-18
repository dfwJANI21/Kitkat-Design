# KitKat Design

A scroll-driven KitKat concept site. Ten products lead into a Formula 1 pit stop, a collection of vintage wrappers, and a Break Room where the lettering responds to your pointer. A rolling chocolate drink can carries the footer navigation.

![KitKat chocolate breaking apart](assets/kitkat-snap-small.webp)

## Run locally

Open [index.html](index.html) in a browser. The site includes its scripts, fonts, and media, so no build or package installation is required.

To test over HTTP with Python 3, run this from the repository root.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/). Scroll down to advance the scenes and up to rewind them.

## Explore the site

| Section | What to try |
| --- | --- |
| Products | Use the arrow buttons to browse the curved gallery. Select the centered pack to open its product page. |
| KitKat × F1 | Scroll through the film. At 15 seconds, the car pulls away and the archive rises into view. |
| Our Story | Select 1935, 1942, or 1958 to jump to a particular wrapper or print ad. |
| The Break Room | Move the pointer across **Snap it**, **Drink it**, and **Share it** to lift individual letters. |
| Footer | Scroll to the bottom to roll the can into place. Click the printed menu on the can once it stops rolling. Larger section links are also available below it. |

Enable reduced motion in your operating system to read the sections in a vertical layout with manual video controls.

## Development

| File | Responsibility |
| --- | --- |
| [index.html](index.html) | Page structure, product links, archive content, and media |
| [style.css](style.css) and [hero.js](hero.js) | Hero, preloader, navigation, and pointer movement |
| [chocolate.js](chocolate.js) and [splash-cursor.js](splash-cursor.js) | Liquid effects and cursor rendering |
| [chapters.css](chapters.css) | Layout, typography, responsive scenes, and footer cutout |
| [chapters.js](chapters.js) | Lenis scrolling, GSAP ScrollTrigger timelines, video scrubbing, and navigation |

The gallery is custom JavaScript. The optional React Bits registries in [components.json](components.json) are separate from the running site. Keep any registry key in an untracked local environment file.

### Refresh the Motion bundle

Only run these commands when regenerating the checked-in browser bundle from the locked npm dependency.

```sh
npm ci
npm run vendor:motion
```

After changing scroll timing, test forward and reverse scrolling, year links, the F1 transition, and footer navigation on desktop and mobile. Check reduced motion separately.

## Credits

This is an independent design concept. KitKat, Nestlé, Formula 1, and their respective brand assets belong to their owners.

- [KitKat UK product range](https://www.kitkat.co.uk/products) and [KitKat history](https://www.kitkat.com/kitkat-history)
- [Break Room image sources](assets/room-sources.md) and [Sweet Tape](https://sweet-tape.com/) for the scrolling reference
- Project-supplied footage for the F1 sequence and rolling footer can
- [Bundled libraries, fonts, and license files](vendor/) including GSAP, ScrollTrigger, Lenis, Motion, Anton, Fraunces, DM Sans, and Barlow Condensed
