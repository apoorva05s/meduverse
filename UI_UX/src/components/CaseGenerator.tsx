import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { FileText, Sparkles, RefreshCw } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { SectionNavigation } from './SectionNavigation';

export function CaseGenerator() {
  const navigate = useNavigate();
  const [difficulty, setDifficulty] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [generatedCase, setGeneratedCase] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [generatingAssessment, setGeneratingAssessment] = useState(false);

  const generateCase = async () => {
    setLoading(true);
    try {
      const result = await api.generateCase(specialty || undefined, difficulty || undefined);
      if (result.data) {
        const caseData = result.data.json_content;
    setGeneratedCase({
          id: result.data.id,
          title: result.data.title,
          system: result.data.system,
          difficulty: result.data.difficulty,
          hpi: caseData.hpi || '',
          vitals: caseData.vitals || {},
          exam: caseData.exam || {},
          labs: caseData.labs || [],
          imaging: caseData.imaging || [],
          differential: caseData.differential || [],
          management: caseData.management || [],
          learning_objectives: caseData.learning_objectives || [],
        });
        toast.success('Case generated successfully!');
      } else {
        toast.error(result.error || 'Failed to generate case');
      }
    } catch (error) {
      toast.error('Error generating case');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation className="mb-4 sm:mb-6" />
      
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">Patient Case Generator</h1>
        <p className="text-slate-600">
          Generate realistic patient cases using AI for clinical practice and assessment
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-600" />
              Generate New Case
            </CardTitle>
            <CardDescription>Configure case parameters</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="specialty">Specialty</Label>
              <Select value={specialty} onValueChange={setSpecialty}>
                <SelectTrigger id="specialty">
                  <SelectValue placeholder="Select specialty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cardiology">Cardiology</SelectItem>
                  <SelectItem value="neurology">Neurology</SelectItem>
                  <SelectItem value="gastroenterology">Gastroenterology</SelectItem>
                  <SelectItem value="respiratory">Respiratory</SelectItem>
                  <SelectItem value="endocrinology">Endocrinology</SelectItem>
                  <SelectItem value="nephrology">Nephrology</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="difficulty">Difficulty Level</Label>
              <Select value={difficulty} onValueChange={setDifficulty}>
                <SelectTrigger id="difficulty">
                  <SelectValue placeholder="Select difficulty" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="beginner">Beginner</SelectItem>
                  <SelectItem value="intermediate">Intermediate</SelectItem>
                  <SelectItem value="advanced">Advanced</SelectItem>
                  <SelectItem value="expert">Expert</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button 
              className="w-full bg-cyan-600 hover:bg-cyan-700"
              onClick={generateCase}
              disabled={loading}
            >
              <Sparkles className="w-4 h-4 mr-2" />
              {loading ? 'Generating...' : 'Generate Case'}
            </Button>

            {generatedCase && (
              <Button 
                variant="outline"
                className="w-full"
                onClick={generateCase}
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Generate Another
              </Button>
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          {generatedCase ? (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{generatedCase.title}</CardTitle>
                    <CardDescription>
                      {generatedCase.age} year old {generatedCase.gender}
                    </CardDescription>
                  </div>
                  <Badge className="bg-cyan-600">
                    {difficulty || 'Intermediate'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <h3 className="text-slate-900 mb-2">Chief Complaint</h3>
                  <p className="text-slate-600">{generatedCase.chiefComplaint}</p>
                </div>

                <div>
                  <h3 className="text-slate-900 mb-2">History of Present Illness</h3>
                  <p className="text-slate-600">{generatedCase.hpi}</p>
                </div>

                <div>
                  <h3 className="text-slate-900 mb-3">Vital Signs</h3>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {Object.entries(generatedCase.vitals || {}).map(([key, value]: [string, any]) => (
                      <div key={key} className="p-3 bg-slate-50 rounded-lg">
                        <div className="text-xs text-slate-500 mb-1">{key.toUpperCase()}</div>
                        <div className="text-slate-900">{value}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {generatedCase.exam && Object.keys(generatedCase.exam).length > 0 && (
                  <div>
                    <h3 className="text-slate-900 mb-3">Physical Examination</h3>
                    <div className="space-y-2">
                      {Object.entries(generatedCase.exam).map(([key, value]: [string, any]) => (
                        <div key={key} className="p-3 bg-slate-50 rounded-lg">
                          <div className="text-sm font-medium text-slate-900 mb-1 capitalize">{key}</div>
                          <div className="text-slate-600">{value}</div>
                        </div>
                      ))}
                    </div>
                    </div>
                )}

                {generatedCase.labs && generatedCase.labs.length > 0 && (
                  <div>
                    <h3 className="text-slate-900 mb-3">Laboratory Tests</h3>
                    <div className="flex flex-wrap gap-2">
                      {generatedCase.labs.map((lab: string, index: number) => (
                        <Badge key={index} variant="secondary">{lab}</Badge>
                      ))}
                    </div>
                    </div>
                )}

                {generatedCase.imaging && generatedCase.imaging.length > 0 && (
                  <div>
                    <h3 className="text-slate-900 mb-3">Imaging Studies</h3>
                    <div className="flex flex-wrap gap-2">
                      {generatedCase.imaging.map((img: string, index: number) => (
                        <Badge key={index} variant="secondary">{img}</Badge>
                      ))}
                    </div>
                  </div>
                )}

                {generatedCase.differential && generatedCase.differential.length > 0 && (
                <div>
                    <h3 className="text-slate-900 mb-3">Differential Diagnosis</h3>
                    <div className="space-y-2">
                      {generatedCase.differential.map((dx: string, index: number) => (
                      <div key={index} className="flex gap-3">
                        <div className="flex-shrink-0 w-6 h-6 bg-cyan-100 text-cyan-700 rounded-full flex items-center justify-center text-sm">
                          {index + 1}
                        </div>
                          <p className="text-slate-600 pt-0.5">{dx}</p>
                      </div>
                    ))}
                  </div>
                </div>
                )}

                {generatedCase.management && generatedCase.management.length > 0 && (
                  <div>
                    <h3 className="text-slate-900 mb-3">Management Plan</h3>
                    <div className="space-y-2">
                      {generatedCase.management.map((step: string, index: number) => (
                        <div key={index} className="p-3 bg-slate-50 rounded-lg">
                          <div className="text-slate-600">{step}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {generatedCase.learning_objectives && generatedCase.learning_objectives.length > 0 && (
                  <div>
                    <h3 className="text-slate-900 mb-3">Learning Objectives</h3>
                    <div className="space-y-2">
                      {generatedCase.learning_objectives.map((obj: string, index: number) => (
                        <div key={index} className="flex gap-3">
                          <div className="flex-shrink-0 w-6 h-6 bg-green-100 text-green-700 rounded-full flex items-center justify-center text-sm">
                            {index + 1}
                          </div>
                          <p className="text-slate-600 pt-0.5">{obj}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t">
                  <Button 
                    className="bg-cyan-600 hover:bg-cyan-700"
                    onClick={async () => {
                      if (!generatedCase?.id) {
                        toast.error('Please generate a case first');
                        return;
                      }
                      
                      setGeneratingAssessment(true);
                      try {
                        console.log('[CaseGenerator] Generating assessment for case:', generatedCase.id);
                        console.log('[CaseGenerator] Case object:', generatedCase);
                        
                        if (!generatedCase.id || isNaN(generatedCase.id)) {
                          console.error('[CaseGenerator] Invalid case ID:', generatedCase.id);
                          toast.error('Invalid case ID. Please generate a new case.');
                          return;
                        }
                        
                        const result = await api.generateAssessment(generatedCase.id);
                        console.log('[CaseGenerator] Assessment generation result:', result);
                        
                        if (result.data) {
                          // Validate response data
                          if (!result.data.assessment_id) {
                            console.error('Missing assessment_id in response:', result.data);
                            toast.error('Invalid assessment response: missing assessment ID');
                            return;
                          }
                          if (!result.data.questions || !Array.isArray(result.data.questions)) {
                            console.error('Invalid questions in response:', result.data);
                            toast.error('Invalid assessment data: questions not found');
                            return;
                          }
                          if (result.data.questions.length === 0) {
                            console.error('Empty questions array:', result.data);
                            toast.error('Assessment generated with no questions. Please try again.');
                            return;
                          }
                          
                          console.log('Navigating to assessment with:', {
                            caseId: generatedCase.id,
                            assessmentId: result.data.assessment_id,
                            questionsCount: result.data.questions.length
                          });
                          
                          // Navigate to assessment page with data
                          navigate('/assessment', {
                            state: {
                              caseId: generatedCase.id,
                              assessmentId: result.data.assessment_id,
                              questions: result.data.questions,
                              metadata: result.data.metadata || { difficulty: 'medium', time_limit_min: 15 }
                            },
                            replace: false // Don't replace history
                          });
                        } else {
                          console.error('Assessment generation error:', result.error);
                          toast.error(result.error || 'Failed to generate assessment. Please check API configuration.');
                        }
                      } catch (error) {
                        console.error('Assessment generation exception:', error);
                        toast.error(`Error generating assessment: ${error instanceof Error ? error.message : 'Unknown error'}`);
                      } finally {
                        setGeneratingAssessment(false);
                      }
                    }}
                    disabled={generatingAssessment || !generatedCase}
                  >
                    {generatingAssessment ? 'Generating Assessment...' : 'Start Assessment'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex items-center justify-center min-h-[400px]">
              <CardContent className="text-center py-12">
                <FileText className="w-16 h-16 text-slate-300 mx-auto mb-4" />
                <h3 className="text-slate-900 mb-2">No Case Generated</h3>
                <p className="text-slate-600">
                  Select parameters and click "Generate Case" to create a new patient case
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
