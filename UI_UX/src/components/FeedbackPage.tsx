import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Progress } from './ui/progress';
import { Badge } from './ui/badge';
import { SectionNavigation } from './SectionNavigation';
import { 
  TrendingUp, 
  Target, 
  Award, 
  BookOpen, 
  Clock, 
  CheckCircle2,
  AlertCircle,
  Lightbulb,
  BarChart3
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';

export function FeedbackPage() {
  const weeklyProgressData = [
    { day: 'Mon', hours: 3.5, cases: 4 },
    { day: 'Tue', hours: 4.2, cases: 5 },
    { day: 'Wed', hours: 2.8, cases: 3 },
    { day: 'Thu', hours: 5.1, cases: 6 },
    { day: 'Fri', hours: 3.9, cases: 5 },
    { day: 'Sat', hours: 6.2, cases: 8 },
    { day: 'Sun', hours: 4.5, cases: 6 },
  ];

  const subjectDistribution = [
    { name: 'Anatomy', value: 25, color: '#ef4444' },
    { name: 'Pharmacology', value: 20, color: '#f97316' },
    { name: 'Pathology', value: 22, color: '#a855f7' },
    { name: 'Physiology', value: 18, color: '#22c55e' },
    { name: 'Others', value: 15, color: '#06b6d4' },
  ];

  const performanceData = [
    { week: 'Week 1', accuracy: 72 },
    { week: 'Week 2', accuracy: 75 },
    { week: 'Week 3', accuracy: 78 },
    { week: 'Week 4', accuracy: 82 },
    { week: 'Week 5', accuracy: 85 },
    { week: 'Week 6', accuracy: 87 },
  ];

  const learningTips = [
    {
      icon: Target,
      title: 'Focus on Weak Areas',
      description: 'Your physiology scores are lower than other subjects. Consider dedicating 30 more minutes daily to this topic.',
      priority: 'high',
    },
    {
      icon: Clock,
      title: 'Optimal Study Time',
      description: 'Your peak performance hours are between 9 AM - 12 PM. Schedule complex topics during this window.',
      priority: 'medium',
    },
    {
      icon: BookOpen,
      title: 'Active Recall Practice',
      description: 'You\'ve completed 42 cases this week. Try increasing to 50 cases to reinforce learning through practice.',
      priority: 'medium',
    },
    {
      icon: Award,
      title: 'Excellent Progress',
      description: 'Your accuracy has improved by 15% over the past 6 weeks. Keep up the consistent study routine!',
      priority: 'low',
    },
  ];

  const strengths = [
    { name: 'Pathology', score: 90 },
    { name: 'Anatomy', score: 85 },
    { name: 'Pharmacology', score: 82 },
  ];

  const improvementAreas = [
    { name: 'Physiology', score: 68 },
    { name: 'Biochemistry', score: 71 },
    { name: 'Microbiology', score: 74 },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation className="mb-4 sm:mb-6" />
      
      {/* Header */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">Performance Feedback</h1>
        <p className="text-sm sm:text-base text-slate-600">
          Track your progress, identify areas for improvement, and get personalized learning recommendations
        </p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Overall Accuracy</CardDescription>
            <CardTitle className="text-cyan-600">87%</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4" />
              <span>+15% improvement</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Cases This Week</CardDescription>
            <CardTitle className="text-cyan-600">37</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4" />
              <span>+12 from last week</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Study Hours</CardDescription>
            <CardTitle className="text-cyan-600">30.2</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2 text-sm text-green-600">
              <TrendingUp className="w-4 h-4" />
              <span>+8% from last week</span>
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
              <Award className="w-4 h-4" />
              <span>Personal best!</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Weekly Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-cyan-600" />
              Weekly Study Activity
            </CardTitle>
            <CardDescription>Study hours and cases completed per day</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={weeklyProgressData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="day" stroke="#64748b" />
                <YAxis stroke="#64748b" />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: '#fff', 
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px'
                  }} 
                />
                <Legend />
                <Bar dataKey="hours" fill="#06b6d4" name="Study Hours" radius={[8, 8, 0, 0]} />
                <Bar dataKey="cases" fill="#0ea5e9" name="Cases" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Subject Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="w-5 h-5 text-cyan-600" />
              Subject Time Distribution
            </CardTitle>
            <CardDescription>Time spent on each subject this month</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={subjectDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {subjectDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="grid grid-cols-2 gap-2 mt-4">
              {subjectDistribution.map((subject) => (
                <div key={subject.name} className="flex items-center gap-2">
                  <div 
                    className="w-3 h-3 rounded-full" 
                    style={{ backgroundColor: subject.color }}
                  />
                  <span className="text-sm text-slate-600">{subject.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Trend */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-cyan-600" />
            Accuracy Trend
          </CardTitle>
          <CardDescription>Your accuracy improvement over the past 6 weeks</CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="week" stroke="#64748b" />
              <YAxis stroke="#64748b" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#fff', 
                  border: '1px solid #e2e8f0',
                  borderRadius: '8px'
                }} 
              />
              <Line 
                type="monotone" 
                dataKey="accuracy" 
                stroke="#06b6d4" 
                strokeWidth={3}
                dot={{ fill: '#06b6d4', r: 5 }}
                activeDot={{ r: 7 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Strengths and Improvements */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-green-600" />
              Your Strengths
            </CardTitle>
            <CardDescription>Top performing subjects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {strengths.map((strength, index) => (
              <div key={strength.name}>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-slate-900">{strength.name}</span>
                  <span className="text-sm text-green-600">{strength.score}%</span>
                </div>
                <Progress value={strength.score} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-600" />
              Areas for Improvement
            </CardTitle>
            <CardDescription>Focus on these subjects</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {improvementAreas.map((area, index) => (
              <div key={area.name}>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-slate-900">{area.name}</span>
                  <span className="text-sm text-amber-600">{area.score}%</span>
                </div>
                <Progress value={area.score} className="h-2" />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Personalized Learning Tips */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-cyan-600" />
            Personalized Learning Tips
          </CardTitle>
          <CardDescription>
            AI-generated recommendations based on your learning patterns
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {learningTips.map((tip, index) => {
            const Icon = tip.icon;
            const priorityColors = {
              high: 'bg-red-100 text-red-700 border-red-200',
              medium: 'bg-amber-100 text-amber-700 border-amber-200',
              low: 'bg-green-100 text-green-700 border-green-200',
            };
            
            return (
              <div 
                key={index}
                className={`p-4 rounded-lg border ${priorityColors[tip.priority as keyof typeof priorityColors]}`}
              >
                <div className="flex items-start gap-3">
                  <Icon className="w-5 h-5 mt-0.5" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4>{tip.title}</h4>
                      <Badge variant="outline" className="text-xs">
                        {tip.priority} priority
                      </Badge>
                    </div>
                    <p className="text-sm opacity-90">{tip.description}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
