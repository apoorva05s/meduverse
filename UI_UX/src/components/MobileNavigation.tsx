import { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  FileText, 
  MessageSquare, 
  Heart, 
  Pill, 
  BookOpen, 
  MessageCircle, 
  User, 
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { Button } from './ui/button';

interface MobileNavigationProps {
  onLogout: () => void;
}

export function MobileNavigation({ onLogout }: MobileNavigationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const currentPage = location.pathname.replace('/', '') || 'dashboard';
  
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'case-generator', label: 'Case Generator', icon: FileText },
    { id: 'chat', label: 'Chat', icon: MessageSquare },
    { id: 'anatomy', label: 'Anatomy', icon: Heart },
    { id: 'drug-interactions', label: 'Drug Interactions', icon: Pill },
    { id: 'library', label: 'Digital Library', icon: BookOpen },
    { id: 'feedback', label: 'Feedback', icon: MessageCircle },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <>
      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-50 bg-gradient-to-b from-cyan-600 to-cyan-700 text-white shadow-lg">
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center gap-2">
            <Heart className="w-6 h-6" />
            <span className="font-semibold text-lg">MedEd Pro</span>
          </div>
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-2 rounded-lg text-white hover:bg-cyan-500/50 transition-colors"
            aria-label="Toggle menu"
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {isOpen && (
        <>
          <div 
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
            onClick={() => setIsOpen(false)}
          />
          <div className="fixed top-[73px] left-0 right-0 bottom-0 bg-gradient-to-b from-cyan-600 to-cyan-700 text-white z-40 overflow-y-auto md:hidden">
            <nav className="p-4">
              <ul className="space-y-2">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = currentPage === item.id;
                  
                  return (
                    <li key={item.id}>
                      <Link
                        to={`/${item.id}`}
                        onClick={() => setIsOpen(false)}
                        className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                          isActive 
                            ? 'bg-white text-cyan-700 shadow-lg' 
                            : 'hover:bg-cyan-500/50'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                        <span>{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
                <li className="pt-4 border-t border-cyan-500 mt-4">
                  <button
                    onClick={() => {
                      setIsOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-cyan-500/50 transition-all"
                  >
                    <LogOut className="w-5 h-5" />
                    <span>Logout</span>
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </>
      )}
    </>
  );
}

