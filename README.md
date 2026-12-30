# Connie Kang's website

Live at **https://cvnnix.github.io**

There is nothing to install or build. Edit a file, commit it, and the site updates in a minute or two.

## Where things are

| I want to change... | Open |
|---|---|
| Any text, link, date or project | `index.html` |
| The Chinese or French version | `js/translations.js` |
| Colors, fonts or spacing | `css/style.css` (colors and fonts are at the top) |
| My resume | Replace `Connie-Kang-Resume.pdf`, keeping the same name |
| My photo | Upload a square `photo.jpg` next to `index.html`. It replaces the outline by itself |
| The books or tunes | `js/misc.js` (lists are at the top) |
| The headlines in the stock figure | `js/figures.js` (list is at the top) |

The other files rarely need changes:

- `js/language.js` switches languages
- `js/art.js` runs the sketch pad
- `js/listen.js` reads the About section aloud
- `js/main.js` runs the timeline, tabs, topic picker and dark mode
- `fonts/` holds the two typefaces, Source Serif and Source Sans
- `robots.txt` and `sitemap.xml` help Google find the site
- `.nojekyll` tells GitHub to publish the files as they are

## Editing on GitHub

1. Open the file and click the pencil icon.
2. Make the change.
3. Click **Commit changes**.

**If you edit a CSS or JS file,** also raise its number in `index.html`, for example from `style.css?v=9` to `style.css?v=10`.
Otherwise people may see the old version for a while, because browsers save these files.

To see changes before publishing, download the repository and double-click `index.html`.

## Languages

The English text is in `index.html`. Each piece has a name, like `data-text="about-1"`.
The Chinese and French for that name are in `js/translations.js`.

- **When you change English text,** change the same name in `js/translations.js` too.
- **New text without a translation** simply stays in English. To translate it, add `data-text="my-name"` to it in `index.html`, then add a `"my-name"` line under both `zh` and `fr`.
- **To link to one language,** use `https://cvnnix.github.io/?lang=zh` or `?lang=fr`.

## Adding a project

**1. Add the project.** In `index.html`, paste this under Research, Work or Projects and fill it in:

```html
<article id="my-project" class="project" data-topics="machine-learning finance">
  <div class="text">
    <h3>Project title</h3>
    <p class="where">Organization, advised by Dr. Name<br>Summer 2027</p>
    <p>What I studied, how I did it, and what I found.</p>
  </div>
</article>
```

`id` is a short name with no spaces, and each project needs its own.
`data-topics` can use any of these: `machine-learning`, `bayesian`, `optimization`, `finance`, `policy`.

To link to code or a demo, add this after the last `<p>`:

```html
<ul class="project-links">
  <li><a href="https://github.com/cvnnix/REPO-NAME" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#icon-brand-github"/></svg> Code</a></li>
  <li><a href="https://example.com" target="_blank" rel="noopener"><svg class="icon" aria-hidden="true"><use href="#icon-world"/></svg> Live demo</a></li>
</ul>
```

**2. Add it to the timeline (optional).** Near the top of `index.html`, paste this under Education, Research or Work:

```html
<a href="#my-project" data-start="2027-06" data-end="2027-08"><span>Short name</span></a>
```

Dates are year-month. The timeline makes room by itself.

**3. Add a figure (optional).** Copy a `<figure>` block from another project and paste it above `<div class="text">`.
Its `data-figure` can be `headlines`, `network`, `warehouses`, `before-after`, `missing-data`, `market`, `forecast`, `groups`, `scenarios`, `one-example` or `photo-set`.

## Adding a topic

Add a button to the topic picker in `index.html`, then add the same word to the `data-topics` of each matching project:

```html
<button type="button" data-topic="new-topic">New topic</button>
```

## Icons

Every icon is listed at the bottom of `index.html`. To use one, change the word after `#icon-`:

```html
<svg class="icon" aria-hidden="true"><use href="#icon-school"/></svg>
```

Icons are from [Tabler](https://tabler.io/icons) (MIT license).
