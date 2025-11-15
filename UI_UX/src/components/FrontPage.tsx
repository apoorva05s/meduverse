import { useNavigate } from 'react-router-dom';
import { ImageWithFallback } from './figma/ImageWithFallback';
import { Button } from './ui/button';
import { Heart, ArrowRight, FileText, BookOpen, MessageSquare } from 'lucide-react';

export function FrontPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-sky-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Heart className="w-8 h-8 text-cyan-600" />
            <span className="text-cyan-700">MedEd Pro</span>
          </div>
          <Button 
            variant="outline" 
            className="border-cyan-600 text-cyan-600 hover:bg-cyan-50"
            onClick={() => navigate('/login')}
          >
            Login
          </Button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div className="space-y-6">
            <div className="inline-block px-4 py-2 bg-cyan-100 text-cyan-700 rounded-full">
              Next-Generation Medical Education
            </div>
            
            <h1 className="text-cyan-900">
              Master Medicine with AI-Powered Learning
            </h1>
            
            <p className="text-slate-600 text-lg">
              Revolutionize your medical education with interactive case studies, 
              AI-driven patient simulations, and comprehensive digital resources 
              designed for tomorrow's healthcare professionals.
            </p>
            
            <div className="flex flex-wrap gap-4">
              <Button 
                size="lg"
                className="bg-cyan-600 hover:bg-cyan-700"
                onClick={() => navigate('/login')}
              >
                Get Started
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
              
              <Button 
                size="lg"
                variant="outline"
                className="border-cyan-600 text-cyan-600 hover:bg-cyan-50"
                onClick={() => navigate('/login')}
              >
                Sign In
              </Button>
            </div>
            
            <div className="grid grid-cols-3 gap-6 pt-8 border-t border-slate-200">
              <div>
                <div className="text-cyan-600">10,000+</div>
                <div className="text-slate-600 text-sm">Active Students</div>
              </div>
              <div>
                <div className="text-cyan-600">500+</div>
                <div className="text-slate-600 text-sm">Case Studies</div>
              </div>
              <div>
                <div className="text-cyan-600">98%</div>
                <div className="text-slate-600 text-sm">Success Rate</div>
              </div>
            </div>
          </div>
          
          <div className="relative">
            <div className="relative rounded-2xl overflow-hidden shadow-2xl">
              <ImageWithFallback
                src="https://images.unsplash.com/photo-1651804810223-6997a7d3fe7c?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxtZWRpY2FsJTIwc3R1ZGVudHMlMjBzdHVkeWluZ3xlbnwxfHx8fDE3NjA1NTE2Njl8MA&ixlib=rb-4.1.0&q=80&w=1080&utm_source=figma&utm_medium=referral"
                alt="Medical students studying"
                className="w-full h-[500px] object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-cyan-900/30 to-transparent"></div>
            </div>
            
            {/* Floating Cards */}
            <div className="absolute -bottom-6 -left-6 bg-white p-4 rounded-xl shadow-xl">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center">
                  <Heart className="w-6 h-6 text-cyan-600" />
                </div>
                <div>
                  <div className="text-slate-900">AI Patient Chat</div>
                  <div className="text-sm text-slate-500">Real-time simulation</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="bg-white py-20">
        <div className="container mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-slate-900 mb-4">
              Everything You Need to Excel
            </h2>
            <p className="text-slate-600 max-w-2xl mx-auto">
              Our comprehensive platform combines cutting-edge AI technology with 
              proven medical education methodologies.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <div className="p-6 rounded-xl border border-slate-200 hover:border-cyan-300 hover:shadow-lg transition-all">
              <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center mb-4">
                <FileText className="w-6 h-6 text-cyan-600" />
              </div>
              <h3 className="text-slate-900 mb-2">Case Generator</h3>
              <p className="text-slate-600">
                Practice with thousands of realistic patient cases tailored to your learning level.
              </p>
            </div>
            
            <div className="p-6 rounded-xl border border-slate-200 hover:border-cyan-300 hover:shadow-lg transition-all">
              <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center mb-4">
                <BookOpen className="w-6 h-6 text-cyan-600" />
              </div>
              <h3 className="text-slate-900 mb-2">Digital Library</h3>
              <p className="text-slate-600">
                Access comprehensive medical resources across all major subjects and specialties.
              </p>
            </div>
            
            <div className="p-6 rounded-xl border border-slate-200 hover:border-cyan-300 hover:shadow-lg transition-all">
              <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center mb-4">
                <MessageSquare className="w-6 h-6 text-cyan-600" />
              </div>
              <h3 className="text-slate-900 mb-2">AI Chat</h3>
              <p className="text-slate-600">
                Engage in realistic patient interactions powered by advanced AI technology.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
