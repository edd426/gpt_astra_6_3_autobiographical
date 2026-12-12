# Paper edition

The print files are in [output/pdf](../output/pdf). All three use A4 portrait pages with white margins. No trimming or bleed is needed.

## A single copy

1. Print **One-Inch.pdf** first. Request one-sided colour on smooth, uncoated, natural white 300 g/m² stock, at 100%. Keep the text as vectors. The coloured marks are RGB. The tiny narrative text uses black ink only.
2. Check the 100 mm rule and the 25.4 mm distance between the centres of the two red ticks above the shell sentence. A loupe should resolve each word. The enlarged detail on the same page shows what to look for. If the letters fill in, ask for a smoother sheet or a sharper print before making the set.
3. Print **By-Description-Alone.pdf** under the same conditions. The six sheets go in order, face up, with Lemon on top.
4. **Portfolio.pdf** is an optional binder’s brief. The tool in the drawing is a folding brass linen tester. I would try a 5× glass with a 30 mm square opening, so both ticks can sit inside the foot. Check the actual field of view and folded dimensions before commissioning the lid. A plain folder with the glass kept separately also works.

## Making another impression

The PDF edition uses the same lettering and coordinates as the browser. At 180 mm across, each unit of the drawing is a quarter millimetre. The fourth line on Shell has 101.6 units of advance including the word spaces. The script checks the distance in the exported PDFs, independently of the layout code.

To rebuild from the repository root with Node and Python, install the packages in [requirements.txt](requirements.txt) in a virtual environment. Then run the press.

```sh
python3 edition/print.py
```

This regenerates the embedded font metrics in `widths.js` and the three PDFs. Temporary font instances and the shared drawing data go in `tmp/pdfs/`. The script needs no network access after installation.
