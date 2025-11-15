import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Avatar, AvatarFallback } from './ui/avatar';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { User, Mail, Calendar, Award, Settings, Shield } from 'lucide-react';
import { SectionNavigation } from './SectionNavigation';

interface ProfilePageProps {
  userName: string;
  userEmail: string;
}

export function ProfilePage({ userName, userEmail }: ProfilePageProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const achievements = [
    { title: '7-Day Streak', icon: '🔥', earned: true },
    { title: '50 Cases Completed', icon: '📚', earned: true },
    { title: 'Perfect Week', icon: '⭐', earned: true },
    { title: '100 Study Hours', icon: '⏰', earned: false },
    { title: 'Expert Level', icon: '🎓', earned: false },
    { title: 'Top Performer', icon: '🏆', earned: false },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation className="mb-4 sm:mb-6" />
      
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">My Profile</h1>
        <p className="text-slate-600">Manage your account settings and view your achievements</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <div className="flex flex-col items-center text-center">
              <Avatar className="w-24 h-24 mb-4">
                <AvatarFallback className="bg-cyan-600 text-white text-2xl">
                  {getInitials(userName)}
                </AvatarFallback>
              </Avatar>
              <CardTitle>{userName}</CardTitle>
              <CardDescription>{userEmail}</CardDescription>
              <Badge className="mt-3 bg-cyan-600">Medical Student</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 pt-4 border-t">
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Member Since</span>
                <span className="text-sm text-slate-900">Jan 2024</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Total Cases</span>
                <span className="text-sm text-slate-900">142</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Study Hours</span>
                <span className="text-sm text-slate-900">85.5</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-slate-600">Avg. Accuracy</span>
                <span className="text-sm text-slate-900">87%</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2">
          <Tabs defaultValue="settings" className="space-y-6">
            <TabsList>
              <TabsTrigger value="settings">
                <Settings className="w-4 h-4 mr-2" />
                Settings
              </TabsTrigger>
              <TabsTrigger value="achievements">
                <Award className="w-4 h-4 mr-2" />
                Achievements
              </TabsTrigger>
              <TabsTrigger value="security">
                <Shield className="w-4 h-4 mr-2" />
                Security
              </TabsTrigger>
            </TabsList>

            <TabsContent value="settings">
              <Card>
                <CardHeader>
                  <CardTitle>Account Settings</CardTitle>
                  <CardDescription>Update your personal information</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name">Full Name</Label>
                    <Input id="name" defaultValue={userName} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="email">Email Address</Label>
                    <Input id="email" type="email" defaultValue={userEmail} />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="university">University</Label>
                    <Input id="university" placeholder="Enter your university" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="year">Year of Study</Label>
                    <Input id="year" placeholder="e.g., 3rd Year" />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="specialization">Area of Interest</Label>
                    <Input id="specialization" placeholder="e.g., Cardiology, Surgery" />
                  </div>

                  <div className="pt-4">
                    <Button className="bg-cyan-600 hover:bg-cyan-700">
                      Save Changes
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="achievements">
              <Card>
                <CardHeader>
                  <CardTitle>Your Achievements</CardTitle>
                  <CardDescription>Unlock badges by completing challenges</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {achievements.map((achievement, index) => (
                      <div
                        key={index}
                        className={`p-4 rounded-lg border text-center transition-all ${
                          achievement.earned
                            ? 'bg-cyan-50 border-cyan-200 hover:shadow-md'
                            : 'bg-slate-50 border-slate-200 opacity-50'
                        }`}
                      >
                        <div className="text-3xl mb-2">{achievement.icon}</div>
                        <div className="text-sm text-slate-900">{achievement.title}</div>
                        {achievement.earned && (
                          <Badge variant="secondary" className="mt-2 text-xs">
                            Earned
                          </Badge>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 p-4 bg-slate-50 rounded-lg">
                    <h4 className="text-slate-900 mb-2">Progress to Next Achievement</h4>
                    <p className="text-sm text-slate-600 mb-3">
                      Complete 8 more cases to unlock "100 Cases Completed" badge
                    </p>
                    <div className="w-full bg-slate-200 rounded-full h-2">
                      <div 
                        className="bg-cyan-600 h-2 rounded-full" 
                        style={{ width: '92%' }}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="security">
              <Card>
                <CardHeader>
                  <CardTitle>Security Settings</CardTitle>
                  <CardDescription>Manage your password and security preferences</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div>
                    <h4 className="text-slate-900 mb-3">Change Password</h4>
                    <div className="space-y-3">
                      <div className="space-y-2">
                        <Label htmlFor="current-password">Current Password</Label>
                        <Input id="current-password" type="password" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="new-password">New Password</Label>
                        <Input id="new-password" type="password" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="confirm-password">Confirm New Password</Label>
                        <Input id="confirm-password" type="password" />
                      </div>
                      <Button className="bg-cyan-600 hover:bg-cyan-700">
                        Update Password
                      </Button>
                    </div>
                  </div>

                  <div className="pt-4 border-t">
                    <h4 className="text-slate-900 mb-3">Two-Factor Authentication</h4>
                    <p className="text-sm text-slate-600 mb-4">
                      Add an extra layer of security to your account
                    </p>
                    <Button variant="outline">Enable 2FA</Button>
                  </div>

                  <div className="pt-4 border-t">
                    <h4 className="text-slate-900 mb-3">Active Sessions</h4>
                    <div className="space-y-2">
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm text-slate-900">Current Session</div>
                            <div className="text-xs text-slate-500">Chrome on Windows • Active now</div>
                          </div>
                          <Badge variant="secondary">Active</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
