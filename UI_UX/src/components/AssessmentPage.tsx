import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { RadioGroup, RadioGroupItem } from './ui/radio-group';
import { Label } from './ui/label';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { CheckCircle2, XCircle, Clock } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';

interface Question {
  id: string;
  type: 'mcq' | 'short';
  stem: string;
  choices?: string[];
  correct: string;
  points: number;
  rubric?: string;
}

interface AssessmentPageProps {
  caseId: number;
  assessmentId: number;
  questions: Question[];
  metadata?: {
    difficulty?: string;
    time_limit_min?: number;
  };
}

export function AssessmentPage({ caseId, assessmentId, questions, metadata }: AssessmentPageProps) {
  console.log('[AssessmentPage] Rendering with props:', { caseId, assessmentId, questionsCount: questions?.length, metadata });
  
  // Validate props
  if (!caseId || !assessmentId || !questions || !Array.isArray(questions) || questions.length === 0) {
    console.error('[AssessmentPage] Invalid props:', { caseId, assessmentId, questions });
    return (
      <div className="p-8 bg-slate-50 min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h2 className="text-2xl font-bold text-slate-900 mb-4">Invalid Assessment Data</h2>
          <p className="text-slate-600 mb-6">
            The assessment data is invalid. Please generate a new assessment.
          </p>
        </div>
      </div>
    );
  }

  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  const [timerExpired, setTimerExpired] = useState(false);
  const navigate = useNavigate();
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const handleSubmit = useCallback(async (forceSubmit = false) => {
    if (!forceSubmit && Object.keys(answers).length < questions.length) {
      toast.error('Please answer all questions');
      return;
    }

    setLoading(true);
    try {
      const answerArray = Object.entries(answers).map(([id, answer]) => ({
        id,
        answer
      }));

      const result = await api.submitAssessment(caseId, assessmentId, answerArray);
      if (result.data) {
        setResults(result.data);
        setSubmitted(true);
        toast.success('Assessment submitted successfully!');
      } else {
        toast.error(result.error || 'Failed to submit assessment');
      }
    } catch (error) {
      toast.error('Error submitting assessment');
    } finally {
      setLoading(false);
    }
  }, [caseId, assessmentId, answers, questions.length]);

  // Initialize timer
  useEffect(() => {
    const timeLimitMin = metadata?.time_limit_min;
    if (timeLimitMin && timeLimitMin > 0) {
      const totalSeconds = timeLimitMin * 60;
      setTimeRemaining(totalSeconds);

      // Start countdown
      timerIntervalRef.current = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev === null || prev <= 1) {
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      return () => {
        if (timerIntervalRef.current) {
          clearInterval(timerIntervalRef.current);
        }
      };
    }
  }, [metadata?.time_limit_min]);

  // Auto-submit when timer expires
  useEffect(() => {
    if (timeRemaining === 0 && !submitted && !timerExpired) {
      setTimerExpired(true);
      toast.warning('Time is up! Submitting assessment...');
      handleSubmit(true); // Force submit even if not all questions answered
    }
  }, [timeRemaining, submitted, timerExpired, handleSubmit]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (submitted && results) {
    const score = results.score || 0;
    const totalPoints = results.total_points || 0;
    const earnedPoints = results.earned_points || 0;

    return (
      <div className="p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-screen">
        <Card className="max-w-4xl mx-auto">
          <CardHeader>
            <CardTitle className="text-2xl">Assessment Results</CardTitle>
            <CardDescription>Your performance summary</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="text-center p-6 bg-cyan-50 rounded-lg">
              <div className="text-4xl font-bold text-cyan-600 mb-2">{score.toFixed(1)}%</div>
              <div className="text-slate-600">
                {earnedPoints.toFixed(1)} / {totalPoints} points
              </div>
            </div>

            <div className="space-y-4">
              {questions.map((question, index) => {
                const userAnswer = answers[question.id];
                const questionResult = results.feedback?.[question.id];
                const isCorrect = questionResult?.correct || false;
                const pointsEarned = questionResult?.points_earned || 0;

                return (
                  <Card key={question.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <CardTitle className="text-lg">
                          Question {index + 1}
                          {isCorrect ? (
                            <CheckCircle2 className="inline ml-2 w-5 h-5 text-green-600" />
                          ) : (
                            <XCircle className="inline ml-2 w-5 h-5 text-red-600" />
                          )}
                        </CardTitle>
                        <Badge variant={isCorrect ? 'default' : 'destructive'}>
                          {pointsEarned} / {question.points} pts
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-slate-900">{question.stem}</p>
                      
                      {question.type === 'mcq' && question.choices && (
                        <div className="space-y-2">
                          {question.choices.map((choice, idx) => (
                            <div
                              key={idx}
                              className={`p-2 rounded ${
                                choice === question.correct
                                  ? 'bg-green-100 border-2 border-green-500'
                                  : choice === userAnswer && !isCorrect
                                  ? 'bg-red-100 border-2 border-red-500'
                                  : 'bg-slate-50'
                              }`}
                            >
                              {choice}
                              {choice === question.correct && (
                                <span className="ml-2 text-green-600 font-semibold">✓ Correct</span>
                              )}
                              {choice === userAnswer && !isCorrect && (
                                <span className="ml-2 text-red-600 font-semibold">✗ Your answer</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {question.type === 'short' && (
                        <div className="space-y-2">
                          <div className="p-3 bg-slate-50 rounded">
                            <div className="text-sm text-slate-600 mb-1">Your answer:</div>
                            <div className="text-slate-900">{userAnswer || '(No answer provided)'}</div>
                          </div>
                          <div className="p-3 bg-green-50 rounded">
                            <div className="text-sm text-green-700 mb-1">Expected key points:</div>
                            <div className="text-green-900">{question.correct}</div>
                          </div>
                          {questionResult?.score !== undefined && (
                            <div className="text-sm text-slate-600">
                              Score: {(questionResult.score * 100).toFixed(0)}%
                            </div>
                          )}
                        </div>
                      )}

                      {questionResult?.feedback && (
                        <div className="text-sm text-slate-600 italic">
                          {questionResult.feedback}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            <div className="flex gap-4 justify-center pt-4">
              <Button
                onClick={() => navigate('/case-generator')}
                variant="outline"
              >
                Back to Case Generator
              </Button>
              <Button
                onClick={() => navigate('/dashboard')}
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                Go to Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-slate-50 min-h-screen">
      <Card className="max-w-4xl mx-auto">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Case Assessment</CardTitle>
              <CardDescription>
                {metadata?.difficulty && `Difficulty: ${metadata.difficulty}`}
                {metadata?.time_limit_min && ` • Time limit: ${metadata.time_limit_min} minutes`}
              </CardDescription>
            </div>
            {timeRemaining !== null && !submitted && (
              <Badge 
                variant={timeRemaining < 60 ? "destructive" : "outline"} 
                className="flex items-center gap-2"
              >
                <Clock className="w-4 h-4" />
                {formatTime(timeRemaining)}
                {timeRemaining < 60 && ' - Time running out!'}
              </Badge>
            )}
            {metadata?.time_limit_min && timeRemaining === null && (
              <Badge variant="outline" className="flex items-center gap-2">
                <Clock className="w-4 h-4" />
                {metadata.time_limit_min} min
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {questions.map((question, index) => (
            <Card key={question.id}>
              <CardHeader>
                <CardTitle className="text-lg">
                  Question {index + 1} ({question.points} points)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-slate-900">{question.stem}</p>

                {question.type === 'mcq' && question.choices && (
                  <RadioGroup
                    value={answers[question.id] || ''}
                    onValueChange={(value) => setAnswers({ ...answers, [question.id]: value })}
                  >
                    {question.choices.map((choice, idx) => (
                      <div key={idx} className="flex items-center space-x-2">
                        <RadioGroupItem value={choice} id={`${question.id}-${idx}`} />
                        <Label htmlFor={`${question.id}-${idx}`} className="cursor-pointer flex-1">
                          {choice}
                        </Label>
                      </div>
                    ))}
                  </RadioGroup>
                )}

                {question.type === 'short' && (
                  <div className="space-y-2">
                    <Input
                      placeholder="Type your answer here..."
                      value={answers[question.id] || ''}
                      onChange={(e) => setAnswers({ ...answers, [question.id]: e.target.value })}
                      className="min-h-[100px]"
                    />
                    {question.rubric && (
                      <p className="text-xs text-slate-500">
                        Key points to include: {question.rubric}
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}

          <div className="flex gap-4 justify-end pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => navigate('/case-generator')}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || Object.keys(answers).length < questions.length || timerExpired}
              className="bg-cyan-600 hover:bg-cyan-700"
            >
              {loading ? 'Submitting...' : timerExpired ? 'Time Expired' : 'Submit Assessment'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

