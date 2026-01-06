import { useState, useCallback, useRef } from 'react';

const MAX_HISTORY = 20;

/**
 * Custom hook for undo/redo history management
 * Stores canvas image data states
 */
export function useHistory() {
    const [historyIndex, setHistoryIndex] = useState(-1);
    const historyStack = useRef<ImageData[]>([]);

    // Initialize with the blank canvas state
    const initializeState = useCallback((imageData: ImageData) => {
        const clonedData = new ImageData(
            new Uint8ClampedArray(imageData.data),
            imageData.width,
            imageData.height
        );
        historyStack.current = [clonedData];
        setHistoryIndex(0);
    }, []);

    const pushState = useCallback((imageData: ImageData) => {
        // Clone the ImageData to avoid reference issues
        const clonedData = new ImageData(
            new Uint8ClampedArray(imageData.data),
            imageData.width,
            imageData.height
        );

        // Remove any states after current index (discard redo stack)
        historyStack.current = historyStack.current.slice(0, historyIndex + 1);

        // Add new state
        historyStack.current.push(clonedData);

        // Limit history size
        if (historyStack.current.length > MAX_HISTORY) {
            historyStack.current.shift();
        } else {
            setHistoryIndex(prev => prev + 1);
        }
    }, [historyIndex]);

    const undo = useCallback((): ImageData | null => {
        if (historyIndex <= 0) return null;

        const newIndex = historyIndex - 1;
        setHistoryIndex(newIndex);
        return historyStack.current[newIndex] || null;
    }, [historyIndex]);

    const redo = useCallback((): ImageData | null => {
        if (historyIndex >= historyStack.current.length - 1) return null;

        const newIndex = historyIndex + 1;
        setHistoryIndex(newIndex);
        return historyStack.current[newIndex] || null;
    }, [historyIndex]);

    const clear = useCallback(() => {
        historyStack.current = [];
        setHistoryIndex(-1);
    }, []);

    const canUndo = historyIndex > 0;
    const canRedo = historyIndex < historyStack.current.length - 1;

    return {
        initializeState,
        pushState,
        undo,
        redo,
        clear,
        canUndo,
        canRedo,
    };
}
