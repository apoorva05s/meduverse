// src/components/AnatomyViewer.tsx
import { useEffect, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, useGLTF } from '@react-three/drei';
import { Button } from './ui/button';
import { Switch } from './ui/switch';
import { Label } from './ui/label';

interface AnatomyViewerProps {
  modelUrl: string;
  labels?: Record<string, any>;
  layers?: Record<string, any>;
}

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  return <primitive object={scene} />;
}

export function AnatomyViewer({ modelUrl, labels, layers }: AnatomyViewerProps) {
  const [showLabels, setShowLabels] = useState(false);
  const [showLayers, setShowLayers] = useState(true);
  const [rotation, setRotation] = useState({ x: 0, y: 0 });
  const controlsRef = useRef<any>(null);

  return (
    <div className="w-full h-full flex flex-col">
      <div className="flex-1 bg-slate-100 rounded-lg overflow-hidden mb-4" style={{ minHeight: '500px' }}>
        <Canvas>
          <PerspectiveCamera makeDefault position={[0, 0, 5]} />
          <ambientLight intensity={0.5} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          <Model url={modelUrl} />
          <OrbitControls
            ref={controlsRef}
            enableZoom={true}
            enableRotate={true}
            enablePan={true}
          />
        </Canvas>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="flex items-center gap-2">
          <Switch
            id="labels"
            checked={showLabels}
            onCheckedChange={setShowLabels}
          />
          <Label htmlFor="labels">Show Labels</Label>
        </div>
        <div className="flex items-center gap-2">
          <Switch
            id="layers"
            checked={showLayers}
            onCheckedChange={setShowLayers}
          />
          <Label htmlFor="layers">Show Layers</Label>
        </div>
        <Button
          variant="outline"
          onClick={() => {
            if (controlsRef.current) {
              controlsRef.current.reset();
            }
          }}
        >
          Reset View
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            // Zoom functionality handled by OrbitControls
          }}
        >
          Zoom
        </Button>
      </div>
    </div>
  );
}

