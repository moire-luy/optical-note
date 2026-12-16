# Contributing to Optical Note

A tiny grid is usually enough to explain a measurement issue. For example, a 3 × 1 image with alpha values `[255, 0, 0]` has an ink center at (0.5, 0.5). At scale 2, centering the ink moves it 0.5 CSS pixels to the right.

Use synthetic marks. Leave out names, local paths, client artwork and private fonts.

## Pull requests

1. Explain which measurement or interaction changes. Distinguish a manual optical adjustment from a calculated ink offset.
2. For a calculation fix, add a failing case to `ink.test.cjs` using the `image` helper. Show the expected result and units.
3. Run `node --test` from the project root with Node.js 26. No installation step is needed.
4. Include the test result. For a demo change, include the steps you checked, browser, zoom and pixel ratio.

The code uses the [MIT License](LICENSE). The bundled font has a [separate license](OFL.txt).
