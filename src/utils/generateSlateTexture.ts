/**
 * Procedural Chalkboard Texture Generator
 * Creates realistic chalkboard backgrounds with noise, scratches, and chalk dust
 */

// Board color themes
export interface BoardTheme {
  id: string;
  name: string;
  baseColor: string;
  rgb: { r: number; g: number; b: number };
}

export const BOARD_THEMES: BoardTheme[] = [
  { id: 'classic-green', name: 'Classic Green', baseColor: '#2b3a2e', rgb: { r: 43, g: 58, b: 46 } },
  { id: 'dark-slate', name: 'Dark Slate', baseColor: '#1e2428', rgb: { r: 30, g: 36, b: 40 } },
  { id: 'deep-black', name: 'Deep Black', baseColor: '#1a1a1a', rgb: { r: 26, g: 26, b: 26 } },
  { id: 'navy-blue', name: 'Navy Blue', baseColor: '#1a2636', rgb: { r: 26, g: 38, b: 54 } },
  { id: 'brown-wood', name: 'Brown Board', baseColor: '#2d251e', rgb: { r: 45, g: 37, b: 30 } },
  { id: 'burgundy', name: 'Burgundy', baseColor: '#2d1a1a', rgb: { r: 45, g: 26, b: 26 } },
];

/**
 * Fills the canvas with a realistic chalkboard texture.
 */
export function generateSlateTexture(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  themeId: string = 'classic-green'
): void {
  const theme = BOARD_THEMES.find(t => t.id === themeId) || BOARD_THEMES[0];

  // 1. Base Color Fill
  ctx.fillStyle = theme.baseColor;
  ctx.fillRect(0, 0, width, height);

  // 2. Generate Noise Texture
  const noiseCanvas = document.createElement('canvas');
  const noiseSize = 256;
  noiseCanvas.width = noiseSize;
  noiseCanvas.height = noiseSize;
  const noiseCtx = noiseCanvas.getContext('2d');

  if (noiseCtx) {
    const imageData = noiseCtx.createImageData(noiseSize, noiseSize);
    const data = imageData.data;

    for (let i = 0; i < data.length; i += 4) {
      const value = Math.random() * 25; // Subtle noise
      data[i] = value;     // R
      data[i + 1] = value; // G
      data[i + 2] = value; // B
      data[i + 3] = 18;    // Alpha (Low opacity)
    }
    noiseCtx.putImageData(imageData, 0, 0);

    // Apply noise pattern
    const pattern = ctx.createPattern(noiseCanvas, 'repeat');
    if (pattern) {
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, width, height);
    }
  }

  // 3. Add scratches for realism
  ctx.globalCompositeOperation = 'overlay';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1.5;

  for (let i = 0; i < 25; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * width, Math.random() * height);
    ctx.bezierCurveTo(
      Math.random() * width, Math.random() * height,
      Math.random() * width, Math.random() * height,
      Math.random() * width, Math.random() * height
    );
    ctx.stroke();
  }

  // 4. Add some "chalk dust" clouds
  for (let i = 0; i < 8; i++) {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const r = Math.random() * 150 + 50;
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, 'rgba(255, 255, 255, 0.025)');
    gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // 5. Add subtle vignette effect
  const vignetteGradient = ctx.createRadialGradient(
    width / 2, height / 2, Math.min(width, height) * 0.3,
    width / 2, height / 2, Math.max(width, height) * 0.7
  );
  vignetteGradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignetteGradient.addColorStop(1, 'rgba(0, 0, 0, 0.15)');
  ctx.fillStyle = vignetteGradient;
  ctx.fillRect(0, 0, width, height);

  ctx.globalCompositeOperation = 'source-over';
}

/**
 * Gets the RGB color for eraser from theme
 */
export function getThemeColor(themeId: string): { r: number; g: number; b: number } {
  const theme = BOARD_THEMES.find(t => t.id === themeId) || BOARD_THEMES[0];
  return theme.rgb;
}
