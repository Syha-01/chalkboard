import { useRef, useCallback } from 'react';

export type BrushTexture = 'normal' | 'hard' | 'soft';

interface BrushSettings {
    size: number;
    color: string;
    texture: BrushTexture;
}

interface Point {
    x: number;
    y: number;
    pressure?: number;
}

/**
 * Custom hook for chalk brush engine
 * Creates realistic chalk strokes by stamping semi-transparent dots
 */
export function useChalkBrush(ctx: CanvasRenderingContext2D | null) {
    const lastPoint = useRef<Point | null>(null);

    const getTextureParams = useCallback((texture: BrushTexture) => {
        switch (texture) {
            case 'hard':
                return {
                    density: 1.2,
                    scatter: 0.3,
                    opacity: 0.8,
                    dotSize: 0.6,
                };
            case 'soft':
                return {
                    density: 0.6,
                    scatter: 1.5,
                    opacity: 0.3,
                    dotSize: 1.2,
                };
            case 'normal':
            default:
                return {
                    density: 0.9,
                    scatter: 0.8,
                    opacity: 0.5,
                    dotSize: 0.8,
                };
        }
    }, []);

    const hexToRgb = useCallback((hex: string): { r: number; g: number; b: number } => {
        const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
        return result ? {
            r: parseInt(result[1], 16),
            g: parseInt(result[2], 16),
            b: parseInt(result[3], 16),
        } : { r: 255, g: 255, b: 255 };
    }, []);

    const stampDot = useCallback((
        context: CanvasRenderingContext2D,
        x: number,
        y: number,
        size: number,
        color: { r: number; g: number; b: number },
        opacity: number
    ) => {
        const actualOpacity = opacity * (0.5 + Math.random() * 0.5);
        context.fillStyle = `rgba(${color.r}, ${color.g}, ${color.b}, ${actualOpacity})`;
        context.beginPath();
        context.arc(x, y, size * (0.3 + Math.random() * 0.7), 0, Math.PI * 2);
        context.fill();
    }, []);

    const drawStroke = useCallback((
        from: Point,
        to: Point,
        settings: BrushSettings
    ) => {
        if (!ctx) return;

        const params = getTextureParams(settings.texture);
        const rgb = hexToRgb(settings.color);
        const distance = Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2);
        const angle = Math.atan2(to.y - from.y, to.x - from.x);

        const steps = Math.max(1, Math.floor(distance * params.density));

        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const baseX = from.x + (to.x - from.x) * t;
            const baseY = from.y + (to.y - from.y) * t;

            const dotsPerStep = Math.floor(settings.size * params.density * 0.5);

            for (let j = 0; j < dotsPerStep; j++) {
                const scatter = (Math.random() - 0.5) * settings.size * params.scatter;
                const x = baseX + Math.cos(angle + Math.PI / 2) * scatter + (Math.random() - 0.5) * 2;
                const y = baseY + Math.sin(angle + Math.PI / 2) * scatter + (Math.random() - 0.5) * 2;

                const dotSize = settings.size * params.dotSize * 0.1;
                stampDot(ctx, x, y, dotSize, rgb, params.opacity);
            }
        }
    }, [ctx, getTextureParams, hexToRgb, stampDot]);

    const startStroke = useCallback((point: Point) => {
        lastPoint.current = point;
    }, []);

    const continueStroke = useCallback((point: Point, settings: BrushSettings) => {
        if (lastPoint.current) {
            drawStroke(lastPoint.current, point, settings);
        }
        lastPoint.current = point;
    }, [drawStroke]);

    const endStroke = useCallback(() => {
        lastPoint.current = null;
    }, []);

    // Eraser - restores original background texture with soft feathered edge
    const erase = useCallback((
        from: Point,
        to: Point,
        size: number,
        bgImageData: ImageData | null,
        dpr: number
    ) => {
        if (!ctx || !bgImageData) return;

        const distance = Math.sqrt((to.x - from.x) ** 2 + (to.y - from.y) ** 2);
        const steps = Math.max(1, Math.floor(distance * 0.5));

        // Get current canvas image data
        const canvas = ctx.canvas;
        const currentData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const current = currentData.data;
        const bg = bgImageData.data;

        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const centerX = Math.floor((from.x + (to.x - from.x) * t) * dpr);
            const centerY = Math.floor((from.y + (to.y - from.y) * t) * dpr);
            const radius = Math.floor(size * dpr);

            // Restore pixels within the eraser radius
            for (let dy = -radius; dy <= radius; dy++) {
                for (let dx = -radius; dx <= radius; dx++) {
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist <= radius) {
                        const px = centerX + dx;
                        const py = centerY + dy;

                        if (px >= 0 && px < canvas.width && py >= 0 && py < canvas.height) {
                            const idx = (py * canvas.width + px) * 4;

                            // Very soft gaussian-like falloff - starts fading from 30% of radius
                            const normalizedDist = dist / radius;
                            // Smooth falloff using a cosine curve for softer edges
                            const falloff = normalizedDist < 0.3
                                ? 1
                                : Math.cos((normalizedDist - 0.3) / 0.7 * Math.PI * 0.5);

                            // Blend current with background based on falloff
                            const blend = Math.max(0, falloff);
                            current[idx] = Math.round(current[idx] * (1 - blend) + bg[idx] * blend);
                            current[idx + 1] = Math.round(current[idx + 1] * (1 - blend) + bg[idx + 1] * blend);
                            current[idx + 2] = Math.round(current[idx + 2] * (1 - blend) + bg[idx + 2] * blend);
                            current[idx + 3] = 255;
                        }
                    }
                }
            }
        }

        ctx.putImageData(currentData, 0, 0);
    }, [ctx]);

    return {
        startStroke,
        continueStroke,
        endStroke,
        erase,
    };
}
