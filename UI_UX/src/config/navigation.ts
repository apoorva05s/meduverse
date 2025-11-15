// Navigation configuration for sections and subsections
export interface NavigationItem {
  id: string;
  path: string;
  label: string;
  subsections?: {
    id: string;
    label: string;
    tabValue?: string; // For tabs-based navigation
  }[];
}

export const navigationConfig: NavigationItem[] = [
  {
    id: 'dashboard',
    path: '/dashboard',
    label: 'Dashboard',
  },
  {
    id: 'case-generator',
    path: '/case-generator',
    label: 'Case Generator',
  },
  {
    id: 'chat',
    path: '/chat',
    label: 'AI Patient Chat',
  },
  {
    id: 'anatomy',
    path: '/anatomy',
    label: 'Anatomy',
    subsections: [
      { id: 'systems', label: 'Body Systems', tabValue: 'systems' },
      { id: 'regions', label: 'Regional Anatomy', tabValue: 'regions' },
      { id: 'clinical', label: 'Clinical Correlations', tabValue: 'clinical' },
    ],
  },
  {
    id: 'drug-interactions',
    path: '/drug-interactions',
    label: 'Drug Interactions',
  },
  {
    id: 'library',
    path: '/library',
    label: 'Digital Library',
  },
  {
    id: 'feedback',
    path: '/feedback',
    label: 'Feedback',
  },
  {
    id: 'profile',
    path: '/profile',
    label: 'Profile',
  },
];

// Get navigation order
export function getNavigationOrder(): string[] {
  return navigationConfig.map(item => item.id);
}

// Get current and next/previous items
export function getNavigationContext(currentPath: string, currentSubsection?: string) {
  const order = getNavigationOrder();
  const currentIndex = navigationConfig.findIndex(item => item.path === currentPath);
  
  if (currentIndex === -1) {
    return { current: null, previous: null, next: null, currentSubsection: null, nextSubsection: null, previousSubsection: null };
  }

  const current = navigationConfig[currentIndex];
  const previous = currentIndex > 0 ? navigationConfig[currentIndex - 1] : null;
  const next = currentIndex < navigationConfig.length - 1 ? navigationConfig[currentIndex + 1] : null;

  // Handle subsections
  let currentSubsectionIndex = -1;
  let nextSubsection: NavigationItem['subsections'][0] | null = null;
  let previousSubsection: NavigationItem['subsections'][0] | null = null;

  if (current.subsections && currentSubsection) {
    currentSubsectionIndex = current.subsections.findIndex(sub => sub.id === currentSubsection);
    if (currentSubsectionIndex !== -1) {
      nextSubsection = currentSubsectionIndex < current.subsections.length - 1 
        ? current.subsections[currentSubsectionIndex + 1] 
        : null;
      previousSubsection = currentSubsectionIndex > 0 
        ? current.subsections[currentSubsectionIndex - 1] 
        : null;
    }
  }

  return {
    current,
    previous,
    next,
    currentSubsection: currentSubsection ? current.subsections?.find(sub => sub.id === currentSubsection) : null,
    nextSubsection,
    previousSubsection,
  };
}

