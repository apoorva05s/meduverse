import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { api } from '../services/api';
import { staticAnatomyModels, SketchfabModel } from '../data/anatomyModels';
import { ExternalLink, AlertCircle } from 'lucide-react';

interface ModelEmbedProps {
  model: SketchfabModel;
}

function ModelEmbed({ model }: ModelEmbedProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Lazy load using IntersectionObserver
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !isVisible) {
            setIsVisible(true);
            observer.disconnect();
          }
        });
      },
      { rootMargin: '50px' } // Start loading 50px before entering viewport
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
    };
  }, [isVisible]);

  // Handle iframe load error
  const handleIframeError = () => {
    setLoadError(true);
  };

  return (
    <Card className="w-full" ref={containerRef}>
      <CardHeader>
        <CardTitle className="text-lg">{model.title}</CardTitle>
        <p className="text-sm text-slate-600">
          {model.system} System • by {model.author}
        </p>
      </CardHeader>
      <CardContent>
        {loadError ? (
          // Fallback UI if embed fails
          <div className="aspect-video bg-slate-100 rounded-lg flex flex-col items-center justify-center p-6 border-2 border-slate-300">
            <AlertCircle className="w-12 h-12 text-slate-400 mb-4" />
            <p className="text-slate-600 mb-4 text-center">
              Unable to load 3D model. Please view it directly on Sketchfab.
            </p>
            <a
              href={model.sketchfabUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex items-center gap-2 bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2 rounded-lg transition-colors"
            >
              <ExternalLink className="w-4 h-4" />
              View {model.name} on Sketchfab
            </a>
          </div>
        ) : (
          <div className="sketchfab-embed-wrapper">
            {isVisible ? (
              <iframe
                ref={iframeRef}
                title={model.title}
                src={model.embedSrc}
                frameBorder="0"
                allowFullScreen
                mozAllowFullScreen={true}
                webkitAllowFullScreen={true}
                allow="autoplay; fullscreen; xr-spatial-tracking"
                loading="lazy"
                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
                onError={handleIframeError}
                className="sketchfab-embed-iframe"
                aria-label={`3D model: ${model.title}`}
              />
            ) : (
              // Placeholder while waiting to load
              <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center">
                <p className="text-slate-500">Loading 3D model...</p>
              </div>
            )}
            <p className="text-xs text-slate-600 mt-3 flex items-center gap-1">
              <span>{model.name}</span>
              <span>by</span>
              <a
                href={model.sketchfabUrl}
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-cyan-600 hover:text-cyan-700 hover:underline"
              >
                {model.author}
              </a>
              <span>on</span>
              <a
                href="https://sketchfab.com"
                target="_blank"
                rel="noopener noreferrer nofollow"
                className="text-cyan-600 hover:text-cyan-700 hover:underline"
              >
                Sketchfab
              </a>
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function AnatomyClinicalModels() {
  const [models, setModels] = useState<SketchfabModel[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchModels = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Try to fetch from API first
        const result = await api.getAnatomyModels();
        
        if (result.data && Array.isArray(result.data) && result.data.length > 0) {
          setModels(result.data);
        } else {
          // Fallback to static data
          console.warn('API returned no models, using static fallback');
          setModels(staticAnatomyModels);
        }
      } catch (err) {
        console.warn('Failed to fetch models from API, using static fallback:', err);
        // Fallback to static data on error
        setModels(staticAnatomyModels);
      } finally {
        setLoading(false);
      }
    };

    fetchModels();
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="animate-pulse">
            <CardHeader>
              <div className="h-6 bg-slate-200 rounded w-3/4"></div>
              <div className="h-4 bg-slate-200 rounded w-1/2 mt-2"></div>
            </CardHeader>
            <CardContent>
              <div className="aspect-video bg-slate-200 rounded"></div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (error && models.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="text-center">
            <AlertCircle className="w-12 h-12 text-slate-400 mx-auto mb-4" />
            <p className="text-slate-600 mb-4">{error}</p>
            <p className="text-sm text-slate-500">
              Please refresh the page or check your connection.
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {models.map((model) => (
          <ModelEmbed key={model.id} model={model} />
        ))}
      </div>
    </div>
  );
}

