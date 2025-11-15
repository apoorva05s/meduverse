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
  LogOut 
} from 'lucide-react';

interface SidebarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  onLogout: () => void;
}

export function Sidebar({ onLogout }: SidebarProps) {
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
    <div className="hidden md:flex w-64 min-h-screen bg-gradient-to-b from-cyan-600 to-cyan-700 text-white flex-col fixed left-0 top-0 z-40">
      <div className="p-4 sm:p-6 border-b border-cyan-500">
        <h2 className="flex items-center gap-2 text-lg sm:text-xl">
          <Heart className="w-5 h-5 sm:w-6 sm:h-6" />
          <span className="hidden sm:inline">MedEd Pro</span>
          <span className="sm:hidden">MedEd</span>
        </h2>
      </div>
      
      <nav className="flex-1 p-2 sm:p-4 overflow-y-auto">
        <ul className="space-y-1 sm:space-y-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentPage === item.id;
            
            return (
              <li key={item.id}>
                <Link
                  to={`/${item.id}`}
                  className={`w-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg transition-all text-sm sm:text-base ${
                    isActive 
                      ? 'bg-white text-cyan-700 shadow-lg' 
                      : 'hover:bg-cyan-500/50'
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      
      <div className="p-2 sm:p-4 border-t border-cyan-500">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-2 sm:gap-3 px-3 sm:px-4 py-2 sm:py-3 rounded-lg hover:bg-cyan-500/50 transition-all text-sm sm:text-base"
        >
          <LogOut className="w-4 h-4 sm:w-5 sm:h-5 flex-shrink-0" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
}
