import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8001/api',
  headers: { 'Content-Type': 'application/json' },
});

// Interceptor to add JWT token if exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// --- Auth ---
export const loginUser = (data: { email: string; password: string }) =>
  api.post('/auth/login', data);

export const registerUser = (data: { email: string; password: string; role: string; username?: string }) =>
  api.post('/auth/register', data);

// --- Patients ---
export const createPatient = (data: object) => api.post('/patients', data);
export const getPatients = (email?: string) => api.get('/patients', { params: { email } });
export const getPatient = (id: string) => api.get(`/patients/${id}`);
export const deletePatient = (id: string) => api.delete(`/patients/${id}`);

// --- Exercises / Plans ---
export const assignExercise = (data: object) => api.post('/exercises/assign', data);
export const getPatientPlans = (patientId: string) => api.get(`/exercises/patient/${patientId}`);
export const deletePlan = (planId: string) => api.delete(`/exercises/${planId}`);

// --- Sessions ---
export const startSession = (data: { patient_id: string; plan_id: string }) =>
  api.post('/exercises/start-session', data);
export const getSession = (sessionId: string) => api.get(`/exercises/session/${sessionId}`);
export const updateSession = (sessionId: string, data: { reps_completed: number; current_angle: number }) =>
  api.post(`/exercises/session/${sessionId}/update`, data);
export const completeSession = (sessionId: string) =>
  api.post(`/exercises/session/${sessionId}/complete`);

// --- Progress ---
export const getProgress = (patientId: string) => api.get(`/exercises/progress/${patientId}`);
export const getSessionHistory = (patientId: string) => api.get(`/exercises/session-history/${patientId}`);

export default api;
