// Optical Note · Alpha-weighted measurements for transparent RGBA images.
(function () {
  'use strict';

  function measure(imageData) {
    if (!imageData || typeof imageData !== 'object') {
      throw new TypeError('Expected an ImageData object');
    }
    const { data, width, height } = imageData;
    if (
      !Number.isSafeInteger(width) ||
      !Number.isSafeInteger(height) ||
      width < 1 ||
      height < 1 ||
      !Number.isSafeInteger(width * height * 4)
    ) {
      throw new RangeError('Expected positive integer image dimensions');
    }
    // Accept 8-bit RGBA buffers, including those from another browser window.
    const tag = Object.prototype.toString.call(data);
    if (
      !ArrayBuffer.isView(data) ||
      (tag !== '[object Uint8ClampedArray]' && tag !== '[object Uint8Array]')
    ) {
      throw new TypeError('Expected Uint8ClampedArray or Uint8Array pixel data');
    }
    if (data.length !== width * height * 4) {
      throw new RangeError('Expected four RGBA bytes per pixel');
    }

    let mass = 0,
      momentX = 0,
      momentY = 0;
    let left = width,
      top = height,
      right = 0,
      bottom = 0;
    let index = 3;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++, index += 4) {
        const alpha = data[index];
        if (alpha === 0) continue;
        mass += alpha;
        momentX += x * alpha;
        momentY += y * alpha;
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x + 1);
        bottom = y + 1;
      }
    }
    if (mass === 0) return null;
    // Integer coordinates describe pixel edges. Weight is area in opaque pixels.
    return {
      x: momentX / mass + 0.5,
      y: momentY / mass + 0.5,
      weight: mass / 255,
      bounds: { left, top, right, bottom },
    };
  }

  // Measure the original, unshifted glyph. All returned offsets are CSS pixels.
  function compare(imageData, offsetX, offsetY, scale = 1) {
    if (!Number.isFinite(offsetX) || !Number.isFinite(offsetY)) {
      throw new TypeError('Expected finite horizontal and vertical offsets');
    }
    if (!Number.isFinite(scale) || scale <= 0) {
      throw new RangeError('Expected a positive, finite pixel scale');
    }
    const center = measure(imageData);
    if (!center) return null;
    const x = (imageData.width / 2 - center.x) / scale;
    const y = (imageData.height / 2 - center.y) / scale;
    if (!Number.isFinite(x) || !Number.isFinite(y)) {
      throw new RangeError('Pixel scale is too small for this image');
    }
    return {
      box: { x: 0, y: 0 },
      ink: { x, y },
      eye: { x: offsetX, y: offsetY },
    };
  }

  const api = Object.freeze({ measure, compare });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else globalThis.Ink = api;
})();
