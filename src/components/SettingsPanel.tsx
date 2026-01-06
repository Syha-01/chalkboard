import React, { useState, useEffect } from 'react';
import {
    Eraser,
    Pencil,
    Undo2,
    Redo2,
    Download,
    Trash2,
    Plus,
    MoreHorizontal,
    X,
    ImagePlus,
} from 'lucide-react';
import type { BrushTexture } from '../hooks/useChalkBrush';
import { BOARD_THEMES } from '../utils/generateSlateTexture';

interface SettingsPanelProps {
    currentColor: string;
    setCurrentColor: (color: string) => void;
    brushSize: number;
    setBrushSize: (size: number) => void;
    brushTexture: BrushTexture;
    setBrushTexture: (texture: BrushTexture) => void;
    isEraser: boolean;
    setIsEraser: (eraser: boolean) => void;
    boardTheme: string;
    setBoardTheme: (theme: string) => void;
    onUndo: () => void;
    onRedo: () => void;
    onSave: () => void;
    onClear: () => void;
    onUploadReference: () => void;
    canUndo: boolean;
    canRedo: boolean;
}

const PRESET_COLORS = [
    '#FFFFFF', // White
    '#FFE066', // Yellow
    '#FF6B6B', // Red
    '#4DABF7', // Blue
    '#51CF66', // Green
    '#CC5DE8', // Purple
];

export const SettingsPanel: React.FC<SettingsPanelProps> = ({
    currentColor,
    setCurrentColor,
    brushSize,
    setBrushSize,
    brushTexture,
    setBrushTexture,
    isEraser,
    setIsEraser,
    boardTheme,
    setBoardTheme,
    onUndo,
    onRedo,
    onSave,
    onClear,
    onUploadReference,
    canUndo,
    canRedo,
}) => {
    const [customColors, setCustomColors] = useState<string[]>(() => {
        const saved = localStorage.getItem('chalkboard-custom-colors');
        return saved ? JSON.parse(saved) : [];
    });
    const [showMoreMenu, setShowMoreMenu] = useState(false);

    useEffect(() => {
        localStorage.setItem('chalkboard-custom-colors', JSON.stringify(customColors));
    }, [customColors]);

    const addCustomColor = () => {
        if (!customColors.includes(currentColor) && !PRESET_COLORS.includes(currentColor)) {
            setCustomColors([...customColors, currentColor].slice(-6));
        }
    };

    const handleClear = () => {
        if (window.confirm('Are you sure you want to clear the board? This cannot be undone.')) {
            onClear();
            setShowMoreMenu(false);
        }
    };

    return (
        <div className="settings-panel">
            {/* Main Toolbar - Always Visible */}
            <div className="main-toolbar">
                {/* Tool Toggle */}
                <div className="tool-toggle">
                    <button
                        className={`tool-btn ${!isEraser ? 'active' : ''}`}
                        onClick={() => setIsEraser(false)}
                        title="Chalk"
                    >
                        <Pencil size={18} />
                    </button>
                    <button
                        className={`tool-btn ${isEraser ? 'active' : ''}`}
                        onClick={() => setIsEraser(true)}
                        title="Eraser"
                    >
                        <Eraser size={18} />
                    </button>
                </div>

                {/* Brush Size */}
                <div className="brush-size-control">
                    <div
                        className="brush-preview-mini"
                        style={{
                            width: Math.max(8, brushSize / 3),
                            height: Math.max(8, brushSize / 3),
                            backgroundColor: isEraser ? '#666' : currentColor,
                        }}
                    />
                    <input
                        type="range"
                        min="5"
                        max="80"
                        value={brushSize}
                        onChange={(e) => setBrushSize(Number(e.target.value))}
                        className="size-slider"
                    />
                </div>

                {/* Color Palette */}
                <div className="color-palette">
                    {PRESET_COLORS.map((color) => (
                        <button
                            key={color}
                            className={`color-swatch ${currentColor === color && !isEraser ? 'active' : ''}`}
                            style={{ backgroundColor: color }}
                            onClick={() => {
                                setCurrentColor(color);
                                setIsEraser(false);
                            }}
                        />
                    ))}
                    {customColors.slice(0, 2).map((color) => (
                        <button
                            key={color}
                            className={`color-swatch custom ${currentColor === color && !isEraser ? 'active' : ''}`}
                            style={{ backgroundColor: color }}
                            onClick={() => {
                                setCurrentColor(color);
                                setIsEraser(false);
                            }}
                        />
                    ))}
                </div>

                {/* Action Buttons */}
                <div className="action-buttons">
                    <button
                        className="action-btn"
                        onClick={onUndo}
                        disabled={!canUndo}
                        title="Undo (Ctrl+Z)"
                    >
                        <Undo2 size={18} />
                    </button>
                    <button
                        className="action-btn"
                        onClick={onRedo}
                        disabled={!canRedo}
                        title="Redo (Ctrl+Shift+Z)"
                    >
                        <Redo2 size={18} />
                    </button>
                    <button className="action-btn" onClick={onSave} title="Download as PNG">
                        <Download size={18} />
                    </button>
                    <button
                        className={`action-btn more-btn ${showMoreMenu ? 'active' : ''}`}
                        onClick={() => setShowMoreMenu(!showMoreMenu)}
                        title="More options"
                    >
                        <MoreHorizontal size={18} />
                    </button>
                </div>
            </div>

            {/* More Menu - Hidden by default */}
            {showMoreMenu && (
                <div className="more-menu">
                    <div className="more-menu-header">
                        <span>More Options</span>
                        <button className="close-btn" onClick={() => setShowMoreMenu(false)}>
                            <X size={16} />
                        </button>
                    </div>

                    {/* Board Theme */}
                    <div className="more-section">
                        <label>Board Color</label>
                        <div className="theme-grid">
                            {BOARD_THEMES.map((theme) => (
                                <button
                                    key={theme.id}
                                    className={`theme-swatch ${boardTheme === theme.id ? 'active' : ''}`}
                                    style={{ backgroundColor: theme.baseColor }}
                                    onClick={() => setBoardTheme(theme.id)}
                                    title={theme.name}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Custom Color Picker */}
                    <div className="more-section">
                        <label>Custom Chalk Color</label>
                        <div className="custom-color-row">
                            <input
                                type="color"
                                value={currentColor}
                                onChange={(e) => setCurrentColor(e.target.value)}
                                className="color-picker"
                            />
                            <button className="add-color-btn" onClick={addCustomColor} title="Save custom color">
                                <Plus size={14} />
                                <span>Save</span>
                            </button>
                        </div>
                    </div>

                    {/* Texture */}
                    <div className="more-section">
                        <label>Brush Texture</label>
                        <div className="texture-grid">
                            {(['normal', 'hard', 'soft'] as BrushTexture[]).map((texture) => (
                                <button
                                    key={texture}
                                    className={`texture-btn ${brushTexture === texture ? 'active' : ''}`}
                                    onClick={() => setBrushTexture(texture)}
                                >
                                    {texture.charAt(0).toUpperCase() + texture.slice(1)}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Additional Actions */}
                    <div className="more-section">
                        <label>Actions</label>
                        <div className="more-actions">
                            <button className="more-action-btn" onClick={onUploadReference}>
                                <ImagePlus size={16} />
                                <span>Upload Reference</span>
                            </button>
                            <button className="more-action-btn danger" onClick={handleClear}>
                                <Trash2 size={16} />
                                <span>Clear Board</span>
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
