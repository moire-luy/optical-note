# Optical Note

[한국어로 실행](https://moire-luy.github.io/optical-note/) · [Try in English](https://moire-luy.github.io/optical-note/?lang=en)

Center a letter by eye, then see if you choose the same position in a 32 px badge.

![Three positions for an F inside a circle](preview.png)

원 안에 F를 넣고 가운데 정렬을 해도 왼쪽으로 치우쳐 보일 때가 있습니다. 눈으로 가운데를 맞춘 다음 작은 배지 세 개를 비교합니다. 하나를 고르면 배지마다 어떻게 맞췄는지 나옵니다.

## Try the study

Download this repository and open [index.html](index.html) locally. No build step, server, account or network connection is needed. Switch between Korean and English, or use `?lang=en`.

1. Choose F, 1, 7, 가, 오 or +. Drag the letter or use the arrow keys or on-screen controls to move one reference pixel at a time.
2. Compare three shuffled, unlabeled 32 px badges. Choose one or say you cannot tell them apart.
3. Inspect the enlarged versions, optionally note what influenced you and save the trial. Repeat with another glyph. Download the notes as JSON before closing or refreshing the tab.

The drawing starts from a 256 px circle and uses the visible glyph bounds as its origin. Each trial compares three translations of the same raster.

| Label | How the translation is found |
| --- | --- |
| Box | The midpoint of the visible glyph bounds is aligned with the circle. |
| Ink | Each pixel contributes its alpha to a weighted centroid, which is aligned with the circle. |
| My pick | A human moves the letter before seeing the measurements. |

This is a practice exercise. No position is scored as correct. At small sizes, different offsets can look identical. The smaller views scale the original raster, so this does not test the effect of font hinting at a new size. The screen, browser and zoom can affect the result.

## Use the measurement code

Copy [ink.js](ink.js) into a page with a classic script tag, or load it with CommonJS. It expects transparent 8-bit RGBA artwork without a filled background. It never reads the DOM.

```js
const Ink = require('./ink.js');
const pixels = { width: 3, height: 1, data: new Uint8ClampedArray(12) };
pixels.data[3] = 255; // only the pixel on the left is opaque
Ink.measure(pixels); // centroid (0.5, 0.5), weight 1
Ink.compare(pixels, 0.25, 0, 2);
// {box: {x: 0, y: 0}, ink: {x: 0.5, y: 0}, eye: {x: 0.25, y: 0}}
```

- `measure(pixels)` returns `{x,y,weight,bounds}`. The top left pixel center is (0.5, 0.5). Weight is the sum of alpha divided by 255. The right and bottom edges of bounds are exclusive.
- `compare(unshiftedPixels, x, y, scale=1)` returns offsets in reference CSS pixels. Positive values point right and down. The caller places the box at the canvas center beforehand. Scale is raster pixels per reference CSS pixel.
- An empty transparent layer gives `null`. Invalid buffers and non-finite positions raise errors.

The export contains one record per saved decision. `referenceOffsets` uses the **256 px** reference scale. The comparison shows the same values multiplied by 32/256, rounded to two decimals. The array `order` maps A, B and C to their methods. `chosen` may also be `tie`. The browser never transmits notes. Check free text before sharing an export.

## Test and contribute

Run `node --test` with a current Node.js installation. No package installation is necessary. Contributions with synthetic test cases are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

[MIT](LICENSE) for code. `moire-sans.woff2` is a renamed subset of [Pretendard](https://github.com/orioncactus/pretendard) that covers only the characters on this page, under the [SIL Open Font License](OFL.txt).
