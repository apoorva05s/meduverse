import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { Pill, Search, AlertTriangle, Info, Plus, X, Loader2 } from 'lucide-react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { SectionNavigation } from './SectionNavigation';

interface Drug {
  name: string;
  class: string;
}

interface InteractionResult {
  drug1: string;
  drug2: string;
  interaction: string;
  source: string;
}

export function DrugInteractions() {
  const [selectedDrugs, setSelectedDrugs] = useState<Drug[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [interactionResult, setInteractionResult] = useState<InteractionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState<Drug[]>([]);

  const commonDrugs = [
    { name: 'Aspirin', class: 'Antiplatelet' },
    { name: 'Metformin', class: 'Antidiabetic' },
    { name: 'Lisinopril', class: 'ACE Inhibitor' },
    { name: 'Atorvastatin', class: 'Statin' },
    { name: 'Warfarin', class: 'Anticoagulant' },
    { name: 'Omeprazole', class: 'PPI' },
    { name: 'Levothyroxine', class: 'Thyroid Hormone' },
    { name: 'Amlodipine', class: 'Calcium Channel Blocker' },
  ];

  const handleSearch = async () => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      return;
    }

    setSearching(true);
    try {
      const result = await api.searchDrug(searchQuery);
      if (result.data && result.data.valid) {
        const drug: Drug = {
          name: result.data.name,
          class: result.data.class
        };
        setSearchResults([drug]);
        toast.success(`Found: ${drug.name}`);
      } else {
        setSearchResults([]);
        toast.error('Drug not found. Please check spelling or try a different name.');
      }
    } catch (error) {
      console.error('Drug search error:', error);
      toast.error('Error searching for drug');
    } finally {
      setSearching(false);
    }
  };

  const addDrug = (drug: Drug) => {
    if (!selectedDrugs.find(d => d.name === drug.name)) {
      setSelectedDrugs([...selectedDrugs, drug]);
      setSearchQuery('');
      setSearchResults([]);
    }
  };

  const removeDrug = (drugName: string) => {
    setSelectedDrugs(selectedDrugs.filter(d => d.name !== drugName));
    setInteractionResult(null);
  };

  const checkInteraction = async () => {
    if (selectedDrugs.length < 2) {
      toast.error('Please select at least 2 drugs to check interactions');
      return;
    }

    setLoading(true);
    try {
      const result = await api.checkDrugInteraction(selectedDrugs[0].name, selectedDrugs[1].name);
      if (result.data) {
        setInteractionResult(result.data);
        if (result.data.source === 'gemini_api') {
          toast.success('Interaction data retrieved from AI');
        } else if (result.data.source === 'local_cache') {
          toast.info('Using cached interaction data');
        }
      } else {
        toast.error(result.error || 'Failed to check interaction');
      }
    } catch (error) {
      toast.error('Error checking drug interaction');
      console.error('Drug interaction error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedDrugs.length >= 2) {
      checkInteraction();
    } else {
      setInteractionResult(null);
    }
  }, [selectedDrugs]);

  const hasInteraction = selectedDrugs.length >= 2;
  const getSeverityBadge = (interaction: string) => {
    const lower = interaction.toLowerCase();
    if (lower.includes('severe') || lower.includes('major') || lower.includes('contraindicated')) {
      return <Badge variant="destructive">Severe</Badge>;
    } else if (lower.includes('moderate')) {
      return <Badge variant="outline" className="border-amber-500 text-amber-700">Moderate</Badge>;
    } else if (lower.includes('minor')) {
      return <Badge variant="outline" className="border-blue-500 text-blue-700">Minor</Badge>;
    } else if (lower.includes('no') && lower.includes('interaction')) {
      return <Badge variant="outline" className="border-green-500 text-green-700">None</Badge>;
    }
    return <Badge variant="outline">Unknown</Badge>;
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 space-y-4 sm:space-y-6 bg-slate-50 min-h-screen">
      <SectionNavigation className="mb-4 sm:mb-6" />
      
      <div className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
        <h1 className="text-xl sm:text-2xl lg:text-3xl text-slate-900 mb-2">Drug Interaction Checker</h1>
        <p className="text-slate-600">
          Check for potential drug interactions and contraindications
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Search className="w-5 h-5 text-cyan-600" />
              Search Drugs
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
            <Input
                placeholder="Search any drug name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleSearch();
                  }
                }}
              />
              <Button
                onClick={handleSearch}
                disabled={searching || !searchQuery.trim() || searchQuery.length < 2}
                size="sm"
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                {searching ? '...' : 'Search'}
              </Button>
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div>
                <h4 className="text-sm text-slate-600 mb-3">Search Result</h4>
                <div className="space-y-2">
                  {searchResults.map((drug) => (
                    <div
                      key={drug.name}
                      className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg hover:bg-green-100 cursor-pointer transition-colors"
                      onClick={() => addDrug(drug)}
                    >
                      <div>
                        <div className="text-sm text-slate-900 font-medium">{drug.name}</div>
                        <div className="text-xs text-slate-500">{drug.class}</div>
                      </div>
                      <Plus className="w-4 h-4 text-cyan-600" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <h4 className="text-sm text-slate-600 mb-3">Common Medications</h4>
              <div className="space-y-2">
                {commonDrugs
                  .filter(drug => 
                    !searchQuery || 
                    drug.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                    drug.class.toLowerCase().includes(searchQuery.toLowerCase())
                  )
                  .map((drug) => (
                    <div
                      key={drug.name}
                      className="flex items-center justify-between p-3 bg-slate-50 rounded-lg hover:bg-slate-100 cursor-pointer transition-colors"
                      onClick={() => addDrug(drug)}
                    >
                      <div>
                        <div className="text-sm text-slate-900">{drug.name}</div>
                        <div className="text-xs text-slate-500">{drug.class}</div>
                      </div>
                      <Plus className="w-4 h-4 text-cyan-600" />
                    </div>
                  ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Pill className="w-5 h-5 text-cyan-600" />
                Selected Medications
              </CardTitle>
              <CardDescription>
                Add medications to check for interactions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {selectedDrugs.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  <Pill className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                  <p>No medications selected</p>
                  <p className="text-sm">Select drugs from the left to check interactions</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedDrugs.map((drug) => (
                    <div
                      key={drug.name}
                      className="flex items-center justify-between p-4 bg-white border border-slate-200 rounded-lg"
                    >
                      <div>
                        <div className="text-slate-900">{drug.name}</div>
                        <div className="text-sm text-slate-500">{drug.class}</div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDrug(drug.name)}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {hasInteraction && (
            <>
              {loading ? (
                <Card>
                  <CardContent className="py-12 text-center">
                    <Loader2 className="w-8 h-8 mx-auto mb-3 text-cyan-600 animate-spin" />
                    <p className="text-slate-600">Checking drug interactions...</p>
                  </CardContent>
                </Card>
              ) : interactionResult ? (
                <>
                  {interactionResult.interaction.toLowerCase().includes('severe') || 
                   interactionResult.interaction.toLowerCase().includes('major') || 
                   interactionResult.interaction.toLowerCase().includes('contraindicated') ? (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertTriangle className="w-4 h-4 text-red-600" />
                      <AlertDescription className="text-red-900">
                        <strong>Severe Interaction Detected</strong>
                        <p className="mt-2">
                          {interactionResult.drug1} and {interactionResult.drug2} have a serious interaction.
                        </p>
                      </AlertDescription>
                    </Alert>
                  ) : interactionResult.interaction.toLowerCase().includes('moderate') ? (
              <Alert className="border-amber-200 bg-amber-50">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <AlertDescription className="text-amber-900">
                  <strong>Moderate Interaction Detected</strong>
                  <p className="mt-2">
                          {interactionResult.drug1} and {interactionResult.drug2} may have interactions.
                  </p>
                </AlertDescription>
              </Alert>
                  ) : null}

              <Card>
                <CardHeader>
                      <div className="flex items-center justify-between">
                  <CardTitle>Interaction Details</CardTitle>
                        {getSeverityBadge(interactionResult.interaction)}
                      </div>
                      <CardDescription>
                        {interactionResult.source === 'gemini_api' && 'Powered by AI - Real-time data'}
                        {interactionResult.source === 'local_cache' && 'From cached data'}
                        {interactionResult.source === 'unavailable' && 'API not configured'}
                      </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-slate-900 font-medium">
                            {interactionResult.drug1} + {interactionResult.drug2}
                      </span>
                    </div>
                        <div className="prose prose-sm max-w-none">
                          <p className="text-slate-700 whitespace-pre-wrap">
                            {interactionResult.interaction}
                    </p>
                  </div>
                  </div>
                </CardContent>
              </Card>
                </>
              ) : (
                <Card>
                  <CardContent className="py-12 text-center text-slate-500">
                    <p>Select 2 drugs to check for interactions</p>
                  </CardContent>
                </Card>
              )}
            </>
          )}

          <Card>
            <CardHeader>
              <CardTitle>Drug Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedDrugs.map((drug) => (
                  <div key={drug.name} className="p-4 bg-slate-50 rounded-lg">
                    <h4 className="text-slate-900 mb-2">{drug.name}</h4>
                    <div className="space-y-2 text-sm">
                      <div>
                        <span className="text-slate-500">Class:</span>
                        <span className="text-slate-900 ml-2">{drug.class}</span>
                      </div>
                      <div>
                        <span className="text-slate-500">Common Uses:</span>
                        <span className="text-slate-900 ml-2">
                          {drug.class === 'Antiplatelet' && 'Prevention of blood clots'}
                          {drug.class === 'Antidiabetic' && 'Type 2 diabetes management'}
                          {drug.class === 'ACE Inhibitor' && 'Hypertension, heart failure'}
                          {drug.class === 'Statin' && 'Cholesterol management'}
                          {drug.class === 'Anticoagulant' && 'Blood clot prevention'}
                          {drug.class === 'PPI' && 'Acid reflux, ulcers'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
