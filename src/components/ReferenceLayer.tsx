import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Move, X, Maximize2 } from 'lucide-react';

interface ReferenceLayerProps {
    id: string;
    src: string;
    initialPosition: { x: number; y: number };
    initialSize: { width: number; height: number };
    onDelete: (id: string) => void;
}

export const ReferenceLayer: React.FC<ReferenceLayerProps> = ({
    id,
    src,
    initialPosition,
    initialSize,
    onDelete,
}) => {
    const [position, setPosition] = useState(initialPosition);
    const [size, setSize] = useState(initialSize);
    const [isDragging, setIsDragging] = useState(false);
    const [isResizing, setIsResizing] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    const dragStartRef = useRef({ x: 0, y: 0 });
    const resizeStartRef = useRef({ width: 0, height: 0, mouseX: 0, mouseY: 0 });
    const containerRef = useRef<HTMLDivElement>(null);

    const handleMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(true);
        dragStartRef.current = {
            x: e.clientX - position.x,
            y: e.clientY - position.y,
        };
    }, [position]);

    const handleResizeMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        setIsResizing(true);
        resizeStartRef.current = {
            width: size.width,
            height: size.height,
            mouseX: e.clientX,
            mouseY: e.clientY,
        };
    }, [size]);

    useEffect(() => {
        const handleMouseMove = (e: MouseEvent) => {
            if (isDragging) {
                setPosition({
                    x: e.clientX - dragStartRef.current.x,
                    y: e.clientY - dragStartRef.current.y,
                });
            } else if (isResizing) {
                const deltaX = e.clientX - resizeStartRef.current.mouseX;
                const aspectRatio = resizeStartRef.current.width / resizeStartRef.current.height;

                // Maintain aspect ratio
                const newWidth = Math.max(50, resizeStartRef.current.width + deltaX);
                const newHeight = newWidth / aspectRatio;

                setSize({ width: newWidth, height: newHeight });
            }
        };

        const handleMouseUp = () => {
            setIsDragging(false);
            setIsResizing(false);
        };

        if (isDragging || isResizing) {
            window.addEventListener('mousemove', handleMouseMove);
            window.addEventListener('mouseup', handleMouseUp);
        }

        return () => {
            window.removeEventListener('mousemove', handleMouseMove);
            window.removeEventListener('mouseup', handleMouseUp);
        };
    }, [isDragging, isResizing]);

    return (
        <div
            ref={containerRef}
            className="reference-layer"
            style={{
                left: position.x,
                top: position.y,
                width: size.width,
                height: size.height,
            }}
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <img
                src={src}
                alt="Reference"
                draggable={false}
                style={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />

            {/* Controls overlay */}
            <div className={`reference-controls ${isHovered || isDragging || isResizing ? 'visible' : ''}`}>
                {/* Move handle */}
                <button
                    className="reference-control-btn move-btn"
                    onMouseDown={handleMouseDown}
                    title="Drag to move"
                >
                    <Move size={14} />
                </button>

                {/* Delete button */}
                <button
                    className="reference-control-btn delete-btn"
                    onClick={() => onDelete(id)}
                    title="Remove reference"
                >
                    <X size={14} />
                </button>

                {/* Resize handle */}
                <div
                    className="resize-handle"
                    onMouseDown={handleResizeMouseDown}
                    title="Drag to resize"
                >
                    <Maximize2 size={12} />
                </div>
            </div>

            {/* Border */}
            <div className={`reference-border ${isHovered || isDragging || isResizing ? 'visible' : ''}`} />
        </div>
    );
};
