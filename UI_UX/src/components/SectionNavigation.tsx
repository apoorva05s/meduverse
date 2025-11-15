import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from './ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getNavigationContext } from '../config/navigation';

interface SectionNavigationProps {
  currentSubsection?: string;
  onSubsectionChange?: (subsectionId: string) => void;
  className?: string;
}

export function SectionNavigation({ 
  currentSubsection, 
  onSubsectionChange,
  className = '' 
}: SectionNavigationProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const context = getNavigationContext(location.pathname, currentSubsection);

  const handlePrevious = () => {
    if (context.previousSubsection && onSubsectionChange) {
      // Navigate within same section
      onSubsectionChange(context.previousSubsection.id);
    } else if (context.previous) {
      // Navigate to previous section
      navigate(context.previous.path);
    }
  };

  const handleNext = () => {
    if (context.nextSubsection && onSubsectionChange) {
      // Navigate within same section
      onSubsectionChange(context.nextSubsection.id);
    } else if (context.next) {
      // Navigate to next section
      navigate(context.next.path);
    }
  };

  const hasPrevious = !!(context.previousSubsection || context.previous);
  const hasNext = !!(context.nextSubsection || context.next);

  if (!hasPrevious && !hasNext) {
    return null; // No navigation available
  }

  const previousLabel = context.previousSubsection 
    ? context.previousSubsection.label 
    : context.previous?.label || 'Previous';
  
  const nextLabel = context.nextSubsection 
    ? context.nextSubsection.label 
    : context.next?.label || 'Next';

  return (
    <div className={`flex items-center justify-between gap-2 sm:gap-4 ${className}`}>
      <Button
        variant="outline"
        onClick={handlePrevious}
        disabled={!hasPrevious}
        className="flex items-center gap-1 sm:gap-2 min-w-[80px] sm:min-w-[120px] md:min-w-[140px] text-xs sm:text-sm"
        size="sm"
      >
        <ChevronLeft className="w-3 h-3 sm:w-4 sm:h-4" />
        <span className="hidden sm:inline">{previousLabel}</span>
        <span className="sm:hidden">Back</span>
      </Button>

      <div className="flex-1 text-center px-2">
        <span className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 truncate block">
          {context.current?.label}
          {context.currentSubsection && ` • ${context.currentSubsection.label}`}
        </span>
      </div>

      <Button
        variant="outline"
        onClick={handleNext}
        disabled={!hasNext}
        className="flex items-center gap-1 sm:gap-2 min-w-[80px] sm:min-w-[120px] md:min-w-[140px] text-xs sm:text-sm"
        size="sm"
      >
        <span className="hidden sm:inline">{nextLabel}</span>
        <span className="sm:hidden">Next</span>
        <ChevronRight className="w-3 h-3 sm:w-4 sm:h-4" />
      </Button>
    </div>
  );
}

