import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { Button } from './ui/button';
import { Avatar, AvatarFallback } from './ui/avatar';
import { 
  FileText, 
  MessageSquare, 
  Heart, 
  Pill, 
  BookOpen, 
  TrendingUp,
  Activity,
  Brain,
  Target
} from 'lucide-react';
import { api } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { SectionNavigation } from './SectionNavigation';

interface DashboardProps {
  userName: string;
  userEmail: string;
  onNavigate: (page: string) => void;
}

export function Dashboard({ userName, userEmail, onNavigate }: DashboardProps) {
  const navigate = useNavigate();
  const wsRef = useRef<WebSocket | null>(null);
  const [metrics, setMetrics] = useState({
    casesCompleted: 42,
    studyHours: 28.5,
    accuracy: 87,
    currentStreak: 14,
    learningProgress: {
      anatomy: 85,
      pharmacology: 72,
      pathology: 90,
      physiology: 68
    },
    stress: 45,
    wellness: 75,
    sleepQuality: 75,
    studyBalance: 88
  });
  const [platformUsage, setPlatformUsage] = useState({
    activeUsers: 0,
    apiCallsLastMin: 0,
    apiCallsLastHour: 0,
    concurrentSimulations: 0
  });

  useEffect(() => {
    // Load initial stats
    const loadStats = async () => {
      try {
        const result = await api.getDashboardStats();
        if (result.data) {
          const student = result.data.student_metrics;
          const platform = result.data.platform_usage;
          
          if (student) {
            setMetrics(prev => ({
              ...prev,
              casesCompleted: student.cases_completed || prev.casesCompleted,
              studyHours: student.study_hours || prev.studyHours,
              accuracy: student.accuracy || prev.accuracy,
              learningProgress: student.learning_progress || prev.learningProgress,
              stress: student.stress || prev.stress,
              wellness: student.wellness || prev.wellness
            }));
          }
          
          if (platform) {
            setPlatformUsage({
              activeUsers: platform.active_users_count || 0,
              apiCallsLastMin: platform.api_calls_last_min || 0,
              apiCallsLastHour: platform.api_calls_last_hour || 0,
              concurrentSimulations: platform.concurrent_simulations || 0
            });
          }
        }
      } catch (error) {
        console.error('Failed to load dashboard stats:', error);
      }
    };

    loadStats();

    // Refresh study hours every 30 seconds for real-time updates
    const studyHoursInterval = setInterval(async () => {
      try {
        const result = await api.getDashboardStats();
        if (result.data?.student_metrics?.study_hours !== undefined) {
          setMetrics(prev => ({
            ...prev,
            studyHours: result.data.student_metrics.study_hours
          }));
        }
      } catch (error) {
        console.error('Failed to refresh study hours:', error);
      }
    }, 30000); // Every 30 seconds

    return () => {
      clearInterval(studyHoursInterval);
    };

    // Connect to WebSocket
    const token = localStorage.getItem('access_token');
    if (token) {
      const wsUrl = `ws://localhost:8000/api/realtime?token=${token}`;
      const ws = new WebSocket(wsUrl);
      
      ws.onopen = () => {
        console.log('WebSocket connected');
      };
      
      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'student_update') {
            const student = data.data;
            setMetrics(prev => ({
              ...prev,
              casesCompleted: student.cases_completed || prev.casesCompleted,
              studyHours: student.study_hours || prev.studyHours,
              accuracy: student.accuracy || prev.accuracy,
              learningProgress: student.learning_progress || prev.learningProgress,
              stress: student.stress || prev.stress,
              wellness: student.wellness || prev.wellness
            }));
          } else if (data.type === 'platform_usage') {
            setPlatformUsage({
              activeUsers: data.data.active_users_count || 0,
              apiCallsLastMin: data.data.api_calls_last_min || 0,
              apiCallsLastHour: data.data.api_calls_last_hour || 0,
              concurrentSimulations: data.data.concurrent_simulations || 0
            });
          }
        } catch (error) {
          console.error('Error parsing WebSocket message:', error);
        }
      };
      
      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
      
      ws.onclose = () => {
        console.log('WebSocket disconnected');
      };
      
      wsRef.current = ws;
      
      // Send ping every 25 seconds to keep connection alive
      const pingInterval = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send('ping');
        }
      }, 25000);
      
      return () => {
        clearInterval(pingInterval);
        if (ws.readyState === WebSocket.OPEN) {
          ws.close();
        }
      };
    }
  }, []);

  // Update navigation to use React Router
  const handleNavigate = (page: string) => {
    navigate(`/${page}`);
  };
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const quickActions = [
    {
      id: 'case-generator',
      title: 'Patient Case Generator',
      description: 'Generate and practice with AI patient cases',
      icon: FileText,
      color: 'bg-blue-500',
    },
    {
      id: 'chat',
      title: 'AI Patient Chat',
      description: 'Role-play with virtual patients',
      icon: MessageSquare,
      color: 'bg-teal-500',
    },
    {
      id: 'anatomy',
      title: 'Anatomy Explorer',
      description: 'Interactive 3D anatomy visualization',
      icon: Heart,
      color: 'bg-red-500',
    },
    {
      id: 'drug-interactions',
      title: 'Drug Interactions',
      description: 'Check drug interactions and side effects',
      icon: Pill,
      color: 'bg-purple-500',
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation className="mb-4 sm:mb-6" />
      
      {/* Header */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="w-16 h-16">
              <AvatarFallback className="bg-cyan-600 text-white text-xl">
                {getInitials(userName)}
              </AvatarFallback>
            </Avatar>
            <div>
              <h1 className="text-lg sm:text-xl lg:text-2xl text-slate-900">Welcome back, {userName}!</h1>
              <p className="text-sm sm:text-base text-slate-600 truncate">{userEmail}</p>
            </div>
          </div>
          <Button 
            className="bg-cyan-600 hover:bg-cyan-700 hidden sm:flex"
            onClick={() => handleNavigate('library')}
          >
            <BookOpen className="w-4 h-4 mr-2" />
            Browse Library
          </Button>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Cases Completed</CardDescription>
            <CardTitle className="text-cyan-600">{metrics.casesCompleted}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4" />
              <span>+12% this week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Study Hours</CardDescription>
            <CardTitle className="text-cyan-600">{metrics.studyHours}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4" />
              <span>+8% this week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Accuracy Rate</CardDescription>
            <CardTitle className="text-cyan-600">{metrics.accuracy}%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4" />
              <span>+5% this week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Current Streak</CardDescription>
            <CardTitle className="text-cyan-600">14 Days</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-cyan-600">
              <Target className="w-4 h-4" />
              <span>Keep it up!</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-lg sm:text-xl lg:text-2xl text-slate-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Card 
                key={action.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => handleNavigate(action.id)}
              >
                <CardHeader>
                  <div className="flex items-center gap-4">
                    <div className={`${action.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <CardTitle>{action.title}</CardTitle>
                      <CardDescription>{action.description}</CardDescription>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Progress Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="w-5 h-5 text-cyan-600" />
              Learning Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Anatomy</span>
                <span className="text-sm text-slate-900">{metrics.learningProgress.anatomy}%</span>
              </div>
              <Progress value={metrics.learningProgress.anatomy} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Pharmacology</span>
                <span className="text-sm text-slate-900">{metrics.learningProgress.pharmacology}%</span>
              </div>
              <Progress value={metrics.learningProgress.pharmacology} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Pathology</span>
                <span className="text-sm text-slate-900">{metrics.learningProgress.pathology}%</span>
              </div>
              <Progress value={metrics.learningProgress.pathology} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Physiology</span>
                <span className="text-sm text-slate-900">{metrics.learningProgress.physiology}%</span>
              </div>
              <Progress value={metrics.learningProgress.physiology} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-cyan-600" />
              Stress & Wellness Indicators
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Stress Level</span>
                <span className={`text-sm ${
                  metrics.stress < 30 ? 'text-green-600' : 
                  metrics.stress < 60 ? 'text-amber-600' : 
                  'text-red-600'
                }`}>
                  {metrics.stress < 30 ? 'Low' : metrics.stress < 60 ? 'Moderate' : 'High'}
                </span>
              </div>
              <Progress value={metrics.stress} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Sleep Quality</span>
                <span className={`text-sm ${
                  metrics.sleepQuality >= 70 ? 'text-green-600' : 
                  metrics.sleepQuality >= 50 ? 'text-amber-600' : 
                  'text-red-600'
                }`}>
                  {metrics.sleepQuality >= 70 ? 'Good' : metrics.sleepQuality >= 50 ? 'Fair' : 'Poor'}
                </span>
              </div>
              <Progress value={metrics.sleepQuality} className="h-2" />
            </div>
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm text-slate-600">Study Balance</span>
                <span className={`text-sm ${
                  metrics.studyBalance >= 80 ? 'text-green-600' : 
                  metrics.studyBalance >= 60 ? 'text-amber-600' : 
                  'text-red-600'
                }`}>
                  {metrics.studyBalance >= 80 ? 'Excellent' : metrics.studyBalance >= 60 ? 'Good' : 'Needs Improvement'}
                </span>
              </div>
              <Progress value={metrics.studyBalance} className="h-2" />
            </div>
            <div className="mt-4 p-4 bg-cyan-50 rounded-lg">
              <p className="text-sm text-cyan-900">
                💡 Tip: Consider taking a 15-minute break. Your focus improves with regular rest periods.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
