import React, { useRef, useEffect, useCallback, useState, forwardRef, useImperativeHandle } from 'react';
import { generateSlateTexture } from '../utils/generateSlateTexture';
import { useChalkBrush } from '../hooks/useChalkBrush';
import type { BrushTexture } from '../hooks/useChalkBrush';

interface ChalkboardCanvasProps {
    currentColor: string;
    brushSize: number;
    brushTexture: BrushTexture;
    isEraser: boolean;
    boardTheme: string;
    onStrokeEnd: (imageData: ImageData) => void;
    onReady?: (imageData: ImageData) => void;
}

export interface ChalkboardCanvasRef {
    getContext: () => CanvasRenderingContext2D | null;
    getCanvas: () => HTMLCanvasElement | null;
    getImageData: () => ImageData | null;
    putImageData: (imageData: ImageData) => void;
    regenerateBackground: () => void;
    downloadImage: () => void;
}

export const ChalkboardCanvas = forwardRef<ChalkboardCanvasRef, ChalkboardCanvasProps>(({
    currentColor,
    brushSize,
    brushTexture,
    isEraser,
    boardTheme,
    onStrokeEnd,
    onReady,
}, ref) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const [ctx, setCtx] = useState<CanvasRenderingContext2D | null>(null);
    const [isDrawing, setIsDrawing] = useState(false);
    const lastPointRef = useRef<{ x: number; y: number } | null>(null);
    const dprRef = useRef(window.devicePixelRatio || 1);
    const currentThemeRef = useRef(boardTheme);
    const backgroundImageRef = useRef<ImageData | null>(null);

    const { startStroke, continueStroke, endStroke, erase } = useChalkBrush(ctx);

    // Initialize canvas
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const setupCanvas = () => {
            const dpr = window.devicePixelRatio || 1;
            dprRef.current = dpr;

            const rect = container.getBoundingClientRect();
            const width = rect.width;
            const height = rect.height;

            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            const context = canvas.getContext('2d', { willReadFrequently: true });
            if (context) {
                context.scale(dpr, dpr);
                setCtx(context);
                generateSlateTexture(context, width * dpr, height * dpr, boardTheme);
                context.setTransform(dpr, 0, 0, dpr, 0, 0);

                // Store the background for erasing
                const initialImageData = context.getImageData(0, 0, canvas.width, canvas.height);
                backgroundImageRef.current = initialImageData;

                // Notify parent that canvas is ready with initial state
                onReady?.(initialImageData);
            }
        };

        setupCanvas();

        const handleResize = () => {
            const canvas = canvasRef.current;
            const context = canvas?.getContext('2d');
            let savedImage: ImageData | null = null;
            if (canvas && context) {
                savedImage = context.getImageData(0, 0, canvas.width, canvas.height);
            }

            setupCanvas();

            if (savedImage && ctx) {
                ctx.putImageData(savedImage, 0, 0);
            }
        };

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, [boardTheme]);

    // Update theme ref when it changes
    useEffect(() => {
        currentThemeRef.current = boardTheme;
    }, [boardTheme]);

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
        getContext: () => ctx,
        getCanvas: () => canvasRef.current,
        getImageData: () => {
            const canvas = canvasRef.current;
            if (!canvas || !ctx) return null;
            return ctx.getImageData(0, 0, canvas.width, canvas.height);
        },
        putImageData: (imageData: ImageData) => {
            if (ctx) {
                ctx.putImageData(imageData, 0, 0);
            }
        },
        regenerateBackground: () => {
            const canvas = canvasRef.current;
            if (!canvas || !ctx) return;
            const dpr = dprRef.current;
            ctx.setTransform(1, 0, 0, 1, 0, 0);
            generateSlateTexture(ctx, canvas.width, canvas.height, currentThemeRef.current);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Update stored background
            backgroundImageRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
        },
        downloadImage: () => {
            const canvas = canvasRef.current;
            if (!canvas) return;

            // Create a new canvas with the wood frame
            const exportCanvas = document.createElement('canvas');
            const exportCtx = exportCanvas.getContext('2d');
            if (!exportCtx) return;

            const frameSize = 20;
            exportCanvas.width = canvas.width + frameSize * 2;
            exportCanvas.height = canvas.height + frameSize * 2;

            // Draw wood frame background
            const woodGradient = exportCtx.createLinearGradient(0, 0, exportCanvas.width, 0);
            woodGradient.addColorStop(0, '#5c3d2e');
            woodGradient.addColorStop(0.15, '#8b5a3c');
            woodGradient.addColorStop(0.3, '#a0674b');
            woodGradient.addColorStop(0.5, '#8b5a3c');
            woodGradient.addColorStop(0.7, '#7a4e3a');
            woodGradient.addColorStop(0.85, '#8b5a3c');
            woodGradient.addColorStop(1, '#5c3d2e');
            exportCtx.fillStyle = woodGradient;
            exportCtx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

            // Draw the chalkboard canvas in the center
            exportCtx.drawImage(canvas, frameSize, frameSize);

            // Add inner shadow effect on the frame
            exportCtx.strokeStyle = 'rgba(0, 0, 0, 0.3)';
            exportCtx.lineWidth = 3;
            exportCtx.strokeRect(frameSize - 1, frameSize - 1, canvas.width + 2, canvas.height + 2);

            const link = document.createElement('a');
            link.download = `chalkboard-${Date.now()}.png`;
            link.href = exportCanvas.toDataURL('image/png');
            link.click();
        },
    }), [ctx]);

    const getCanvasPoint = useCallback((e: React.MouseEvent | React.TouchEvent): { x: number; y: number } => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };

        const rect = canvas.getBoundingClientRect();
        let clientX: number, clientY: number;

        if ('touches' in e) {
            clientX = e.touches[0].clientX;
            clientY = e.touches[0].clientY;
        } else {
            clientX = e.clientX;
            clientY = e.clientY;
        }

        return {
            x: clientX - rect.left,
            y: clientY - rect.top,
        };
    }, []);

    const handlePointerDown = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        e.preventDefault();
        const point = getCanvasPoint(e);
        setIsDrawing(true);
        lastPointRef.current = point;
        startStroke(point);
    }, [getCanvasPoint, startStroke]);

    const handlePointerMove = useCallback((e: React.MouseEvent | React.TouchEvent) => {
        if (!isDrawing || !lastPointRef.current) return;
        e.preventDefault();

        const point = getCanvasPoint(e);

        if (isEraser) {
            erase(lastPointRef.current, point, brushSize, backgroundImageRef.current, dprRef.current);
        } else {
            continueStroke(point, {
                size: brushSize,
                color: currentColor,
                texture: brushTexture,
            });
        }

        lastPointRef.current = point;
    }, [isDrawing, getCanvasPoint, isEraser, erase, brushSize, continueStroke, currentColor, brushTexture]);

    const handlePointerUp = useCallback(() => {
        if (isDrawing) {
            setIsDrawing(false);
            lastPointRef.current = null;
            endStroke();

            // Save state for undo
            const canvas = canvasRef.current;
            if (canvas && ctx) {
                const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
                onStrokeEnd(imageData);
            }
        }
    }, [isDrawing, endStroke, ctx, onStrokeEnd]);

    // Handle pointer leaving canvas
    useEffect(() => {
        const handleGlobalPointerUp = () => {
            if (isDrawing) {
                handlePointerUp();
            }
        };

        window.addEventListener('mouseup', handleGlobalPointerUp);
        window.addEventListener('touchend', handleGlobalPointerUp);

        return () => {
            window.removeEventListener('mouseup', handleGlobalPointerUp);
            window.removeEventListener('touchend', handleGlobalPointerUp);
        };
    }, [isDrawing, handlePointerUp]);

    return (
        <div className="chalkboard-container" ref={containerRef}>
            {/* Wood frame */}
            <div className="wood-frame">
                <div className="frame-top" />
                <div className="frame-bottom" />
                <div className="frame-left" />
                <div className="frame-right" />
                <div className="frame-corner top-left" />
                <div className="frame-corner top-right" />
                <div className="frame-corner bottom-left" />
                <div className="frame-corner bottom-right" />
            </div>

            {/* Canvas */}
            <canvas
                ref={canvasRef}
                className="chalkboard-canvas"
                onMouseDown={handlePointerDown}
                onMouseMove={handlePointerMove}
                onMouseUp={handlePointerUp}
                onTouchStart={handlePointerDown}
                onTouchMove={handlePointerMove}
                onTouchEnd={handlePointerUp}
            />

            {/* Chalk shelf */}
            <div className="chalk-shelf">
                <div className="shelf-surface" />
                <div className="shelf-front" />
            </div>
        </div>
    );
});

ChalkboardCanvas.displayName = 'ChalkboardCanvas';
