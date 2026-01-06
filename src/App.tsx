import { useState, useRef, useCallback } from 'react';
import { ChalkboardCanvas } from './components/ChalkboardCanvas';
import type { ChalkboardCanvasRef } from './components/ChalkboardCanvas';
import { SettingsPanel } from './components/SettingsPanel';
import { ReferenceLayer } from './components/ReferenceLayer';
import { useHistory } from './hooks/useHistory';
import type { BrushTexture } from './hooks/useChalkBrush';
import './App.css';

interface ReferenceImage {
  id: string;
  src: string;
  position: { x: number; y: number };
  size: { width: number; height: number };
}

function App() {
  const canvasRef = useRef<ChalkboardCanvasRef>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Drawing state
  const [currentColor, setCurrentColor] = useState('#FFFFFF');
  const [brushSize, setBrushSize] = useState(20);
  const [brushTexture, setBrushTexture] = useState<BrushTexture>('normal');
  const [isEraser, setIsEraser] = useState(false);
  const [boardTheme, setBoardTheme] = useState('classic-green');

  // Reference images
  const [referenceImages, setReferenceImages] = useState<ReferenceImage[]>([]);

  // History management
  const { initializeState, pushState, undo, redo, clear: clearHistory, canUndo, canRedo } = useHistory();

  // Called when canvas is ready with initial blank state
  const handleCanvasReady = useCallback((imageData: ImageData) => {
    initializeState(imageData);
  }, [initializeState]);

  const handleStrokeEnd = useCallback((imageData: ImageData) => {
    pushState(imageData);
  }, [pushState]);

  const handleUndo = useCallback(() => {
    const imageData = undo();
    if (imageData && canvasRef.current) {
      canvasRef.current.putImageData(imageData);
    }
  }, [undo]);

  const handleRedo = useCallback(() => {
    const imageData = redo();
    if (imageData && canvasRef.current) {
      canvasRef.current.putImageData(imageData);
    }
  }, [redo]);

  const handleSave = useCallback(() => {
    canvasRef.current?.downloadImage();
  }, []);

  const handleClear = useCallback(() => {
    canvasRef.current?.regenerateBackground();
    clearHistory();
  }, [clearHistory]);

  const handleUploadReference = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const src = event.target?.result as string;

      // Create temp image to get dimensions
      const img = new Image();
      img.onload = () => {
        const maxSize = 300;
        let width = img.width;
        let height = img.height;

        if (width > maxSize || height > maxSize) {
          if (width > height) {
            height = (height / width) * maxSize;
            width = maxSize;
          } else {
            width = (width / height) * maxSize;
            height = maxSize;
          }
        }

        const newRef: ReferenceImage = {
          id: `ref-${Date.now()}`,
          src,
          position: { x: 100, y: 100 },
          size: { width, height },
        };

        setReferenceImages(prev => [...prev, newRef]);
      };
      img.src = src;
    };
    reader.readAsDataURL(file);

    // Reset input
    e.target.value = '';
  }, []);

  const handleDeleteReference = useCallback((id: string) => {
    setReferenceImages(prev => prev.filter(ref => ref.id !== id));
  }, []);

  // Keyboard shortcuts
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
      e.preventDefault();
      if (e.shiftKey) {
        handleRedo();
      } else {
        handleUndo();
      }
    }
  }, [handleUndo, handleRedo]);

  return (
    <div className="app" tabIndex={0} onKeyDown={handleKeyDown}>
      {/* Main Canvas */}
      <ChalkboardCanvas
        ref={canvasRef}
        currentColor={currentColor}
        brushSize={brushSize}
        brushTexture={brushTexture}
        isEraser={isEraser}
        boardTheme={boardTheme}
        onStrokeEnd={handleStrokeEnd}
        onReady={handleCanvasReady}
      />

      {/* Reference Images Layer */}
      <div className="reference-layer-container">
        {referenceImages.map((ref) => (
          <ReferenceLayer
            key={ref.id}
            id={ref.id}
            src={ref.src}
            initialPosition={ref.position}
            initialSize={ref.size}
            onDelete={handleDeleteReference}
          />
        ))}
      </div>

      {/* Settings Panel */}
      <SettingsPanel
        currentColor={currentColor}
        setCurrentColor={setCurrentColor}
        brushSize={brushSize}
        setBrushSize={setBrushSize}
        brushTexture={brushTexture}
        setBrushTexture={setBrushTexture}
        isEraser={isEraser}
        setIsEraser={setIsEraser}
        boardTheme={boardTheme}
        setBoardTheme={setBoardTheme}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSave={handleSave}
        onClear={handleClear}
        onUploadReference={handleUploadReference}
        canUndo={canUndo}
        canRedo={canRedo}
      />

      {/* Hidden file input for reference images */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        style={{ display: 'none' }}
        onChange={handleFileSelect}
      />
    </div>
  );
}

export default App;
