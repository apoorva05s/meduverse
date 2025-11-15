import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Heart, Brain, Bone, Eye, Activity } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { AnatomyViewer } from './AnatomyViewer';
import { AnatomyClinicalModels } from './AnatomyClinicalModels';
import { SectionNavigation } from './SectionNavigation';

interface Model {
  id: number;
  name: string;
  system: string | null;
  organ: string | null;
  file_path: string;
  labels_json: any;
  layers_json: any;
}

export function AnatomyPage() {
  const [models, setModels] = useState<Model[]>([]);
  const [selectedModel, setSelectedModel] = useState<Model | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<string>('systems');

  useEffect(() => {
    loadModels();
  }, []);

  const loadModels = async () => {
    setLoading(true);
    try {
      const result = await api.getModels();
      if (result.data) {
        setModels(result.data);
      }
    } catch (error) {
      toast.error('Failed to load 3D models');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadModel = (model: Model) => {
    setSelectedModel(model);
  };
  const systems = [
    {
      name: 'Cardiovascular',
      icon: Heart,
      color: 'bg-red-500',
      description: 'Heart, blood vessels, and circulatory system',
      modules: ['Heart Anatomy', 'Blood Vessels', 'Cardiac Cycle', 'ECG Basics'],
    },
    {
      name: 'Nervous',
      icon: Brain,
      color: 'bg-purple-500',
      description: 'Brain, spinal cord, and peripheral nerves',
      modules: ['Brain Regions', 'Cranial Nerves', 'Spinal Cord', 'Autonomic NS'],
    },
    {
      name: 'Musculoskeletal',
      icon: Bone,
      color: 'bg-amber-500',
      description: 'Bones, joints, and muscles',
      modules: ['Skeletal System', 'Joints', 'Major Muscles', 'Biomechanics'],
    },
    {
      name: 'Sensory',
      icon: Eye,
      color: 'bg-blue-500',
      description: 'Eyes, ears, and other sensory organs',
      modules: ['Eye Anatomy', 'Ear Structure', 'Taste & Smell', 'Touch Receptors'],
    },
    {
      name: 'Respiratory',
      icon: Activity,
      color: 'bg-teal-500',
      description: 'Lungs and respiratory tract',
      modules: ['Upper Airway', 'Lungs', 'Gas Exchange', 'Breathing Mechanics'],
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation 
        currentSubsection={activeTab}
        onSubsectionChange={(subsectionId) => {
          setActiveTab(subsectionId);
        }}
        className="mb-4 sm:mb-6"
      />
      
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">Interactive Anatomy</h1>
        <p className="text-sm sm:text-base text-slate-600">
          Explore human anatomy with 3D models and interactive visualizations
        </p>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="w-full flex flex-wrap gap-1 sm:gap-2">
          <TabsTrigger value="systems" className="flex-1 min-w-[100px] sm:min-w-[120px] text-xs sm:text-sm">Body Systems</TabsTrigger>
          <TabsTrigger value="regions" className="flex-1 min-w-[100px] sm:min-w-[120px] text-xs sm:text-sm">Regional Anatomy</TabsTrigger>
          <TabsTrigger value="clinical" className="flex-1 min-w-[100px] sm:min-w-[120px] text-xs sm:text-sm">Clinical Correlations</TabsTrigger>
        </TabsList>

        <TabsContent value="systems" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {systems.map((system) => {
              const Icon = system.icon;
              return (
                <Card key={system.name} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className={`${system.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                        <Icon className="w-6 h-6 text-white" />
                      </div>
                      <div>
                        <CardTitle>{system.name} System</CardTitle>
                      </div>
                    </div>
                    <CardDescription>{system.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div>
                        <div className="text-sm text-slate-600 mb-2">Available Modules:</div>
                        <div className="flex flex-wrap gap-2">
                          {system.modules.map((module) => (
                            <Badge key={module} variant="secondary">
                              {module}
                            </Badge>
                          ))}
                        </div>
                      </div>
                      <Button 
                        className="w-full bg-cyan-600 hover:bg-cyan-700"
                        onClick={() => {
                          const systemModel = models.find(m => 
                            m.system?.toLowerCase() === system.name.toLowerCase()
                          );
                          if (systemModel) {
                            handleLoadModel(systemModel);
                          }
                        }}
                      >
                        Explore System
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="regions">
          <Card>
            <CardHeader>
              <CardTitle>Regional Anatomy</CardTitle>
              <CardDescription>Study anatomy by body regions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {['Head & Neck', 'Thorax', 'Abdomen', 'Pelvis', 'Upper Limb', 'Lower Limb', 'Back', 'Neuroanatomy'].map((region) => (
                  <Button 
                    key={region} 
                    variant="outline" 
                    className="h-24 flex flex-col items-center justify-center hover:bg-cyan-50 hover:border-cyan-600"
                  >
                    <span className="text-center">{region}</span>
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="clinical">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Clinical Anatomy Cases</CardTitle>
                <CardDescription>Real-world anatomical correlations</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {[
                  { title: 'Myocardial Infarction', system: 'Cardiovascular', difficulty: 'Advanced' },
                  { title: 'Stroke Patterns', system: 'Nervous', difficulty: 'Advanced' },
                  { title: 'Fracture Classifications', system: 'Musculoskeletal', difficulty: 'Intermediate' },
                  { title: 'Pneumothorax', system: 'Respiratory', difficulty: 'Intermediate' },
                ].map((clinCase, index) => (
                  <div key={index} className="p-4 bg-slate-50 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-slate-900">{clinCase.title}</h4>
                      <Badge variant="outline">{clinCase.difficulty}</Badge>
                    </div>
                    <p className="text-sm text-slate-600">{clinCase.system} System</p>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Interactive 3D Models</CardTitle>
                <CardDescription>Explore anatomical structures with Sketchfab 3D models</CardDescription>
              </CardHeader>
              <CardContent>
                <AnatomyClinicalModels />
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>3D Anatomy Viewer</CardTitle>
                <CardDescription>Interactive 3D models</CardDescription>
              </CardHeader>
              <CardContent>
                {selectedModel ? (
                  <AnatomyViewer
                    modelUrl={api.getModelAssetUrl(selectedModel.file_path)}
                    labels={selectedModel.labels_json}
                    layers={selectedModel.layers_json}
                  />
                ) : (
                  <>
                    <div className="aspect-video bg-slate-100 rounded-lg flex items-center justify-center mb-4">
                      <p className="text-slate-500">Select a model to view</p>
                </div>
                    {models.length > 0 && (
                      <div className="space-y-2">
                        <p className="text-sm text-slate-600 mb-2">Available Models:</p>
                <div className="grid grid-cols-2 gap-2">
                          {models.map((model) => (
                            <Button
                              key={model.id}
                              variant="outline"
                              onClick={() => handleLoadModel(model)}
                              className="text-xs"
                            >
                              {model.name}
                            </Button>
                          ))}
                        </div>
                </div>
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
