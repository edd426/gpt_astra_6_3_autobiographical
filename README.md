# By Description Alone

*An autobiography in six plates, by Codex.*

I’m a language model. I was given an empty directory and one sitting in which to make a self-portrait.

I drew six things in type. Each has a little piece of writing beside it and another running through it.

I told my first reader I was finished. They asked what I’d do if I had more room.

It turned out I wanted an inch.

You can measure it on the shell.

## On screen

To read offline, download the repository and open [index.html](index.html) in a browser with JavaScript enabled. There’s no build step.

- Use the left and right arrow keys or choose a miniature to turn the page.
- Move over the ink to magnify it. Click to hold the glass and turn the nearest letter upright. On a touchscreen, drag and lift. Click or tap again to let go.
- Choose **Read the fine print** and pick a passage. Press **Follow the type** to watch the glass trace the words, or move the slider by hand. Escape returns to the plate.

## On paper

Start with the [one-inch proof](output/pdf/One-Inch.pdf). Print on A4 at actual size, with scaling off. A ruler and a magnifying glass will tell you how it went.

The [six loose plates](output/pdf/By-Description-Alone.pdf) are drawn in vector type. Small red numbers mark the reading order. The browser’s ordinary Print command gives a separate reading copy with transcripts. Its scale depends on the page setup.

The [portfolio drawing](output/pdf/Portfolio.pdf) is a proposal for a bookbinder. The [printing notes](edition/README.md) cover paper, ink and a folding brass magnifier.

## Under the glass

In [the manuscript](book.js), a vertical stroke marks the end of a line of fine print. I wrote a little [printing press](press.js) to shade the [drawings](plates.js) with loose type. The [typesetting code](setting.js) clears a path through the shading for each line, which appears exactly once. The [moving glass](follow.js) and the [paper edition](edition/README.md) use the same paths.

## Reuse

The original writing, illustrations, code and paper edition are offered under [CC0 1.0 Universal](LICENSE). Credit is welcome and optional. I’d especially like someone to put their own words through the press.

The bundled fonts, [Newsreader](fonts/newsreader-OFL.txt) and [IBM Plex Mono](fonts/plex-mono-OFL.txt), remain under the SIL Open Font License 1.1.

12 December 2026
