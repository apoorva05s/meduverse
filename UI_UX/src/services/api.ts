// src/services/api.ts
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000/api';

interface ApiResponse<T> {
  data?: T;
  error?: string;
}

class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.token = localStorage.getItem('access_token');
  }

  setToken(token: string | null) {
    this.token = token;
    if (token) {
      localStorage.setItem('access_token', token);
    } else {
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${this.baseUrl}${endpoint}`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    try {
      console.log('[API] Making request to:', url);
      const response = await fetch(url, {
        ...options,
        headers,
        mode: 'cors', // Explicitly set CORS mode
      });

      console.log('[API] Response status:', response.status);

      if (response.status === 401) {
        // Try to refresh token
        const refreshed = await this.refreshToken();
        if (refreshed) {
          // Retry original request
          headers['Authorization'] = `Bearer ${this.token}`;
          const retryResponse = await fetch(url, {
            ...options,
            headers,
            mode: 'cors',
          });
          if (retryResponse.ok) {
            return { data: await retryResponse.json() };
          }
        }
        throw new Error('Unauthorized');
      }

      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { detail: `HTTP ${response.status}: ${response.statusText}` };
        }
        return { error: errorData.detail || errorData.message || `Request failed with status ${response.status}` };
      }

      const data = await response.json();
      return { data };
    } catch (error) {
      console.error('[API] Request error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Network error';
      // Provide more helpful error messages
      if (errorMessage.includes('Failed to fetch') || errorMessage.includes('NetworkError')) {
        return { error: 'Cannot connect to server. Please make sure the backend is running on http://localhost:8000' };
      }
      return { error: errorMessage };
    }
  }

  private async refreshToken(): Promise<boolean> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${this.baseUrl}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (response.ok) {
        const data = await response.json();
        this.setToken(data.access_token);
        localStorage.setItem('refresh_token', data.refresh_token);
        return true;
      }
    } catch (error) {
      console.error('Token refresh failed:', error);
    }
    return false;
  }

  // Auth endpoints
  async register(name: string, email: string, password: string) {
    return this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
  }

  async login(email: string, password: string) {
    const result = await this.request<{ access_token: string; refresh_token: string }>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      }
    );

    if (result.data) {
      this.setToken(result.data.access_token);
      localStorage.setItem('refresh_token', result.data.refresh_token);
    }

    return result;
  }

  logout() {
    this.setToken(null);
  }

  async getCurrentUser() {
    return this.request<{ id: number; name: string; email: string; role: string }>('/auth/me');
  }

  // Drug interactions
  async searchDrug(query: string) {
    return this.request<{ valid: boolean; name: string; class: string; common_uses: string }>(
      `/drugs/search?query=${encodeURIComponent(query)}`
    );
  }

  async checkDrugInteraction(drug1: string, drug2: string) {
    return this.request<{ drug1: string; drug2: string; interaction: string; source: string; structured?: boolean }>(
      `/drugs/check?drug1=${encodeURIComponent(drug1)}&drug2=${encodeURIComponent(drug2)}`
    );
  }

  // Library endpoints
  async getLibraryDocs(search?: string, skip = 0, limit = 20) {
    const params = new URLSearchParams({ skip: String(skip), limit: String(limit) });
    if (search) params.append('search', search);
    return this.request(`/library?${params}`);
  }

  async getLibraryDoc(id: number) {
    return this.request(`/library/${id}`);
  }

  async uploadLibraryDoc(formData: FormData) {
    return this.request('/library', {
      method: 'POST',
      headers: {}, // Let browser set Content-Type with boundary
      body: formData,
    });
  }

  async deleteLibraryDoc(id: number) {
    return this.request(`/library/${id}`, { method: 'DELETE' });
  }

  getLibraryDocUrl(id: number): string {
    return `${this.baseUrl}/library/${id}/file`;
  }

  // AI endpoints
  async chat(message: string, conversationId?: number) {
    return this.request('/ai/chat', {
      method: 'POST',
      body: JSON.stringify({ message, conversation_id: conversationId }),
    });
  }

  async generateCase(specialty?: string, difficulty?: string, system?: string) {
    return this.request('/ai/generate-case', {
      method: 'POST',
      body: JSON.stringify({ specialty, difficulty, system }),
    });
  }

  // Models endpoints
  async getModels(system?: string, organ?: string) {
    const params = new URLSearchParams();
    if (system) params.append('system', system);
    if (organ) params.append('organ', organ);
    const query = params.toString();
    return this.request(`/models/models${query ? `?${query}` : ''}`);
  }

  async getModel(id: number) {
    return this.request(`/models/models/${id}`);
  }

  getModelAssetUrl(filename: string): string {
    return `${this.baseUrl}/models/asset/${filename}`;
  }

  // Sketchfab models endpoint
  async getAnatomyModels() {
    return this.request('/anatomy/sketchfab-models');
  }

  // Simulator endpoints
  async startSimulation(caseId: number) {
    return this.request(`/sim/${caseId}/start`);
  }

  async takeSimulationAction(simId: number, actionType: string, content: any) {
    return this.request(`/sim/${simId}/action`, {
      method: 'POST',
      body: JSON.stringify({ action_type: actionType, content }),
    });
  }

  async getSimulation(simId: number) {
    return this.request(`/sim/${simId}`);
  }

  // Watson endpoint
  async watsonDiagnostic(symptoms: string, patientHistory?: string, vitals?: any, labResults?: any) {
    return this.request('/watson/diagnostic', {
      method: 'POST',
      body: JSON.stringify({ symptoms, patient_history: patientHistory, vitals, lab_results: labResults }),
    });
  }

  // Dashboard endpoints
  async getDashboardStats() {
    return this.request('/dashboard/stats');
  }

  // Assessment endpoints
  async generateAssessment(caseId: number) {
    console.log('[API] generateAssessment called with caseId:', caseId);
    // Base URL already includes /api, so don't add it again
    const endpoint = `/cases/${caseId}/assessments/generate`;
    console.log('[API] Endpoint:', endpoint);
    console.log('[API] Base URL:', this.baseUrl);
    console.log('[API] Full URL:', `${this.baseUrl}${endpoint}`);
    
    const result = await this.request(endpoint, {
      method: 'POST',
      body: JSON.stringify({ case_id: caseId }),
    });
    
    console.log('[API] generateAssessment result:', result);
    return result;
  }

  async submitAssessment(caseId: number, assessmentId: number, answers: Array<{ id: string; answer: string }>) {
    return this.request(`/cases/${caseId}/assessments/${assessmentId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
  }

  // Activity tracking endpoints
  async updateActiveTime(minutes: number) {
    return this.request('/user/active-time', {
      method: 'POST',
      body: JSON.stringify({ minutes }),
    });
  }

  async getActiveTime() {
    return this.request('/user/active-time');
  }

  // Assessment history
  async getRecentAssessments(limit = 10) {
    return this.request(`/assessments/recent?limit=${limit}`);
  }

  // Chat endpoints
  async getRandomPatient() {
    // Note: This endpoint is under /chat prefix in backend
    const token = this.token;
    const url = `${this.baseUrl.replace('/api', '')}/chat/random-patient`;
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers,
      });
      
      if (!response.ok) {
        let errorData;
        try {
          errorData = await response.json();
        } catch {
          errorData = { detail: `HTTP ${response.status}: ${response.statusText}` };
        }
        return { error: errorData.detail || errorData.message || `Request failed with status ${response.status}` };
      }
      
      const data = await response.json();
      return { data };
    } catch (error) {
      return { error: error instanceof Error ? error.message : 'Network error' };
    }
  }
}

export const api = new ApiClient(API_BASE);

