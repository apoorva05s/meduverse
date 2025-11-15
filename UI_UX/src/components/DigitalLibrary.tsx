import { useState, useEffect } from 'react';
import { Input } from './ui/input';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './ui/dialog';
import { 
  Search, 
  Heart, 
  Activity, 
  FlaskConical, 
  Microscope, 
  Pill, 
  Bug, 
  Brain, 
  Stethoscope,
  Eye,
  Baby,
  Syringe,
  Bone,
  Dna,
  BookOpen,
  X,
  Upload,
  Trash2
} from 'lucide-react';
import { ScrollArea } from './ui/scroll-area';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Document, Page, pdfjs } from 'react-pdf';
import { SectionNavigation } from './SectionNavigation';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Set up PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

interface Subject {
  id: string;
  name: string;
  icon: any;
  description: string;
  resources: number;
  color: string;
  topics: string[];
  books: Array<{
    title: string;
    author: string;
    edition: string;
  }>;
}

interface LibraryDoc {
  id: number;
  title: string;
  author: string | null;
  tags: string | null;
  description: string | null;
  file_path: string;
  created_at: string;
}

export function DigitalLibrary() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [libraryDocs, setLibraryDocs] = useState<LibraryDoc[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<LibraryDoc | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [numPages, setNumPages] = useState<number | null>(null);
  const [pageNumber, setPageNumber] = useState(1);

  useEffect(() => {
    loadLibraryDocs();
  }, [searchQuery]);

  const loadLibraryDocs = async () => {
    setLoading(true);
    try {
      const result = await api.getLibraryDocs(searchQuery || undefined);
      if (result.data) {
        setLibraryDocs(result.data);
      }
    } catch (error) {
      toast.error('Failed to load library documents');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDoc = async (doc: LibraryDoc) => {
    setSelectedDoc(doc);
    const url = api.getLibraryDocUrl(doc.id);
    setPdfUrl(url);
    setPageNumber(1);
  };

  const handleDeleteDoc = async (id: number) => {
    if (!confirm('Are you sure you want to delete this document?')) return;
    try {
      const result = await api.deleteLibraryDoc(id);
      if (!result.error) {
        toast.success('Document deleted');
        loadLibraryDocs();
      } else {
        toast.error(result.error);
      }
    } catch (error) {
      toast.error('Failed to delete document');
    }
  };

  const subjects: Subject[] = [
    {
      id: 'anatomy',
      name: 'Anatomy',
      icon: Heart,
      description: 'Study human body structure, systems, and regional anatomy',
      resources: 248,
      color: 'bg-red-500',
      topics: ['Gross Anatomy', 'Neuroanatomy', 'Embryology', 'Histology'],
      books: [
        { title: "Gray's Anatomy for Students", author: 'Drake et al.', edition: '4th Edition' },
        { title: 'Clinical Anatomy by Regions', author: 'Snell', edition: '10th Edition' },
        { title: 'Atlas of Human Anatomy', author: 'Netter', edition: '7th Edition' },
      ],
    },
    {
      id: 'physiology',
      name: 'Physiology',
      icon: Activity,
      description: 'Learn about body functions and mechanisms',
      resources: 312,
      color: 'bg-green-500',
      topics: ['Cardiovascular', 'Respiratory', 'Renal', 'Neurophysiology'],
      books: [
        { title: 'Guyton and Hall Textbook of Medical Physiology', author: 'Hall', edition: '14th Edition' },
        { title: 'Ganong\'s Review of Medical Physiology', author: 'Barrett', edition: '26th Edition' },
        { title: 'Berne & Levy Physiology', author: 'Koeppen', edition: '7th Edition' },
      ],
    },
    {
      id: 'biochemistry',
      name: 'Biochemistry',
      icon: FlaskConical,
      description: 'Explore molecular biology and chemical processes',
      resources: 186,
      color: 'bg-blue-500',
      topics: ['Metabolism', 'Enzymology', 'Molecular Biology', 'Clinical Biochemistry'],
      books: [
        { title: 'Lippincott Illustrated Reviews: Biochemistry', author: 'Ferrier', edition: '7th Edition' },
        { title: 'Harper\'s Illustrated Biochemistry', author: 'Rodwell', edition: '31st Edition' },
        { title: 'Marks\' Basic Medical Biochemistry', author: 'Lieberman', edition: '5th Edition' },
      ],
    },
    {
      id: 'pathology',
      name: 'Pathology',
      icon: Microscope,
      description: 'Understand disease processes and mechanisms',
      resources: 425,
      color: 'bg-purple-500',
      topics: ['General Pathology', 'Systemic Pathology', 'Clinical Pathology'],
      books: [
        { title: 'Robbins and Cotran Pathologic Basis of Disease', author: 'Kumar et al.', edition: '10th Edition' },
        { title: 'Rapid Review Pathology', author: 'Goljan', edition: '5th Edition' },
        { title: 'Fundamentals of Pathology', author: 'Sattar', edition: '2023 Edition' },
      ],
    },
    {
      id: 'pharmacology',
      name: 'Pharmacology',
      icon: Pill,
      description: 'Master drug mechanisms and therapeutic applications',
      resources: 367,
      color: 'bg-orange-500',
      topics: ['Pharmacokinetics', 'Pharmacodynamics', 'Clinical Pharmacology', 'Toxicology'],
      books: [
        { title: 'Rang and Dale\'s Pharmacology', author: 'Ritter et al.', edition: '9th Edition' },
        { title: 'Katzung\'s Basic & Clinical Pharmacology', author: 'Trevor', edition: '15th Edition' },
        { title: 'Lippincott Illustrated Reviews: Pharmacology', author: 'Whalen', edition: '7th Edition' },
      ],
    },
    {
      id: 'microbiology',
      name: 'Microbiology',
      icon: Bug,
      description: 'Study bacteria, viruses, and infectious diseases',
      resources: 294,
      color: 'bg-teal-500',
      topics: ['Bacteriology', 'Virology', 'Mycology', 'Parasitology', 'Immunology'],
      books: [
        { title: 'Medical Microbiology', author: 'Murray et al.', edition: '9th Edition' },
        { title: 'Jawetz, Melnick & Adelberg\'s Medical Microbiology', author: 'Carroll et al.', edition: '28th Edition' },
        { title: 'Clinical Microbiology Made Ridiculously Simple', author: 'Gladwin', edition: '7th Edition' },
      ],
    },
    {
      id: 'medicine',
      name: 'Internal Medicine',
      icon: Stethoscope,
      description: 'Comprehensive internal medicine and clinical practice',
      resources: 512,
      color: 'bg-cyan-600',
      topics: ['Cardiology', 'Gastroenterology', 'Endocrinology', 'Nephrology', 'Hematology'],
      books: [
        { title: 'Harrison\'s Principles of Internal Medicine', author: 'Jameson et al.', edition: '21st Edition' },
        { title: 'Davidson\'s Principles and Practice of Medicine', author: 'Ralston et al.', edition: '24th Edition' },
        { title: 'Oxford Textbook of Medicine', author: 'Warrell et al.', edition: '6th Edition' },
      ],
    },
    {
      id: 'surgery',
      name: 'Surgery',
      icon: Syringe,
      description: 'Surgical principles and operative techniques',
      resources: 389,
      color: 'bg-red-600',
      topics: ['General Surgery', 'Trauma Surgery', 'Surgical Anatomy', 'Pre/Post-op Care'],
      books: [
        { title: 'Sabiston Textbook of Surgery', author: 'Townsend et al.', edition: '21st Edition' },
        { title: 'Bailey & Love\'s Short Practice of Surgery', author: 'Williams et al.', edition: '28th Edition' },
        { title: 'Schwartz\'s Principles of Surgery', author: 'Brunicardi', edition: '11th Edition' },
      ],
    },
    {
      id: 'pediatrics',
      name: 'Pediatrics',
      icon: Baby,
      description: 'Child health, development, and pediatric diseases',
      resources: 278,
      color: 'bg-pink-500',
      topics: ['Neonatology', 'Growth & Development', 'Pediatric Diseases', 'Vaccination'],
      books: [
        { title: 'Nelson Textbook of Pediatrics', author: 'Kliegman et al.', edition: '21st Edition' },
        { title: 'Illustrated Textbook of Paediatrics', author: 'Lissauer & Carroll', edition: '5th Edition' },
        { title: 'Essential Pediatrics', author: 'Ghai', edition: '9th Edition' },
      ],
    },
    {
      id: 'psychiatry',
      name: 'Psychiatry',
      icon: Brain,
      description: 'Mental health disorders and psychiatric care',
      resources: 215,
      color: 'bg-indigo-500',
      topics: ['Psychopathology', 'Psychopharmacology', 'Psychotherapy', 'Emergency Psychiatry'],
      books: [
        { title: 'Kaplan & Sadock\'s Synopsis of Psychiatry', author: 'Sadock et al.', edition: '12th Edition' },
        { title: 'Stahl\'s Essential Psychopharmacology', author: 'Stahl', edition: '5th Edition' },
        { title: 'Oxford Textbook of Psychiatry', author: 'Gelder et al.', edition: '2nd Edition' },
      ],
    },
    {
      id: 'radiology',
      name: 'Radiology',
      icon: Eye,
      description: 'Medical imaging and diagnostic radiology',
      resources: 198,
      color: 'bg-slate-600',
      topics: ['X-Ray', 'CT Scan', 'MRI', 'Ultrasound', 'Nuclear Medicine'],
      books: [
        { title: 'Fundamentals of Diagnostic Radiology', author: 'Brant & Helms', edition: '5th Edition' },
        { title: 'Learning Radiology', author: 'Herring', edition: '4th Edition' },
        { title: 'Grainger & Allison\'s Diagnostic Radiology', author: 'Adam et al.', edition: '7th Edition' },
      ],
    },
    {
      id: 'orthopedics',
      name: 'Orthopedics',
      icon: Bone,
      description: 'Musculoskeletal system and orthopedic surgery',
      resources: 245,
      color: 'bg-amber-600',
      topics: ['Fractures', 'Sports Medicine', 'Joint Disorders', 'Spine Surgery'],
      books: [
        { title: 'Campbell\'s Operative Orthopaedics', author: 'Azar et al.', edition: '14th Edition' },
        { title: 'Apley\'s System of Orthopaedics and Fractures', author: 'Solomon et al.', edition: '10th Edition' },
        { title: 'Rockwood and Green\'s Fractures in Adults', author: 'Court-Brown et al.', edition: '9th Edition' },
      ],
    },
    {
      id: 'genetics',
      name: 'Medical Genetics',
      icon: Dna,
      description: 'Genetic disorders and molecular genetics',
      resources: 167,
      color: 'bg-emerald-500',
      topics: ['Clinical Genetics', 'Genomics', 'Genetic Counseling', 'Molecular Diagnostics'],
      books: [
        { title: 'Thompson & Thompson Genetics in Medicine', author: 'Nussbaum et al.', edition: '8th Edition' },
        { title: 'Emery\'s Elements of Medical Genetics', author: 'Turnpenny', edition: '15th Edition' },
        { title: 'Human Molecular Genetics', author: 'Strachan & Read', edition: '5th Edition' },
      ],
    },
  ];

  const filteredSubjects = subjects.filter(subject =>
    subject.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    subject.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation className="mb-4 sm:mb-6" />
      
      {/* Header */}
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">Digital Library</h1>
        <p className="text-slate-600 mb-6">
          Access comprehensive medical resources across all major subjects and specialties
        </p>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <Input
            placeholder="Search subjects, topics, or resources..."
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Subjects</CardDescription>
            <CardTitle className="text-cyan-600">{subjects.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Total Resources</CardDescription>
            <CardTitle className="text-cyan-600">
              {subjects.reduce((sum, s) => sum + s.resources, 0)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-3">
            <CardDescription>Recently Updated</CardDescription>
            <CardTitle className="text-cyan-600">This Week</CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Library Documents Section */}
      {libraryDocs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Available Documents</CardTitle>
            <CardDescription>PDF documents in the library</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {libraryDocs.map((doc) => (
                <Card key={doc.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="text-base">{doc.title}</CardTitle>
                    {doc.author && (
                      <CardDescription>By {doc.author}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent>
                    {doc.description && (
                      <p className="text-sm text-slate-600 mb-3 line-clamp-2">{doc.description}</p>
                    )}
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="flex-1 bg-cyan-600 hover:bg-cyan-700"
                        onClick={() => handleViewDoc(doc)}
                      >
                        <BookOpen className="w-4 h-4 mr-2" />
                        View
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Subjects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredSubjects.map((subject) => {
          const Icon = subject.icon;
          return (
            <Card
              key={subject.id}
              className="cursor-pointer hover:shadow-lg transition-all"
              onClick={() => setSelectedSubject(subject)}
            >
              <CardHeader>
                <div className="flex items-start justify-between mb-2">
                  <div className={`${subject.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <Badge variant="secondary">{subject.resources} resources</Badge>
                </div>
                <CardTitle>{subject.name}</CardTitle>
                <CardDescription>{subject.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="outline" className="w-full">
                  <BookOpen className="w-4 h-4 mr-2" />
                  View Resources
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Subject Detail Dialog */}
      <Dialog open={!!selectedSubject} onOpenChange={() => setSelectedSubject(null)}>
        <DialogContent className="max-w-3xl max-h-[80vh]">
          {selectedSubject && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-4 mb-2">
                  <div className={`${selectedSubject.color} w-12 h-12 rounded-lg flex items-center justify-center`}>
                    {(() => {
                      const Icon = selectedSubject.icon;
                      return <Icon className="w-6 h-6 text-white" />;
                    })()}
                  </div>
                  <div>
                    <DialogTitle>{selectedSubject.name}</DialogTitle>
                    <DialogDescription>{selectedSubject.description}</DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <ScrollArea className="max-h-[500px] pr-4">
                <div className="space-y-6">
                  {/* Topics */}
                  <div>
                    <h3 className="text-slate-900 mb-3">Key Topics</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedSubject.topics.map((topic) => (
                        <Badge key={topic} variant="secondary">
                          {topic}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  {/* Recommended Books */}
                  <div>
                    <h3 className="text-slate-900 mb-3">Recommended Textbooks</h3>
                    <div className="space-y-3">
                      {selectedSubject.books.map((book, index) => (
                        <Card key={index}>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">{book.title}</CardTitle>
                            <CardDescription>
                              {book.author} • {book.edition}
                            </CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Button size="sm" className="bg-cyan-600 hover:bg-cyan-700">
                              Access Resource
                            </Button>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>

                  {/* Additional Resources */}
                  <div>
                    <h3 className="text-slate-900 mb-3">Additional Resources</h3>
                    <div className="space-y-2">
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900">Video Lectures</span>
                          <Badge>24 videos</Badge>
                        </div>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900">Practice Questions</span>
                          <Badge>350+ questions</Badge>
                        </div>
                      </div>
                      <div className="p-3 bg-slate-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-900">Clinical Cases</span>
                          <Badge>48 cases</Badge>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </ScrollArea>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* PDF Viewer Dialog */}
      <Dialog open={!!selectedDoc && !!pdfUrl} onOpenChange={() => {
        setSelectedDoc(null);
        setPdfUrl(null);
      }}>
        <DialogContent className="max-w-4xl max-h-[90vh]">
          {selectedDoc && (
            <>
              <DialogHeader>
                <DialogTitle>{selectedDoc.title}</DialogTitle>
                {selectedDoc.author && (
                  <DialogDescription>By {selectedDoc.author}</DialogDescription>
                )}
              </DialogHeader>
              <ScrollArea className="max-h-[70vh]">
                <div className="flex flex-col items-center">
                  {pdfUrl && (
                    <Document
                      file={pdfUrl}
                      onLoadSuccess={({ numPages }) => setNumPages(numPages)}
                      loading={<div>Loading PDF...</div>}
                    >
                      <Page
                        pageNumber={pageNumber}
                        renderTextLayer={true}
                        renderAnnotationLayer={true}
                        className="mb-4"
                      />
                    </Document>
                  )}
                  {numPages && (
                    <div className="flex items-center gap-4 mt-4">
                      <Button
                        variant="outline"
                        onClick={() => setPageNumber(Math.max(1, pageNumber - 1))}
                        disabled={pageNumber <= 1}
                      >
                        Previous
                      </Button>
                      <span className="text-sm text-slate-600">
                        Page {pageNumber} of {numPages}
                      </span>
                      <Button
                        variant="outline"
                        onClick={() => setPageNumber(Math.min(numPages, pageNumber + 1))}
                        disabled={pageNumber >= numPages}
                      >
                        Next
                      </Button>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
