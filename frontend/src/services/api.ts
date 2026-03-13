import axios, { AxiosError } from 'axios';
import { Lesson, User, Progress } from '../types';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:3001/api';

const getAuthHeader = () => {
  const token = localStorage.getItem('token');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

const handleError = (error: unknown, context: string): never => {
  const axiosError = error as AxiosError;
  const data = axiosError.response?.data as any;
  const message =
    data?.error ||
    (axiosError instanceof Error ? axiosError.message : 'Unknown error');
  throw new Error(`${context}: ${message}`);
};

// ── Lessons ────────────────────────────────────────────────────────────────
export const fetchLessons = async (): Promise<Lesson[]> => {
  try {
    const response = await axios.get<Lesson[]>(`${API_BASE_URL}/lessons`);
    return Array.isArray(response.data) ? response.data : [];
  } catch (error) {
    return handleError(error, 'Error fetching lessons');
  }
};

export const fetchLesson = async (lessonId: string): Promise<Lesson> => {
  try {
    const response = await axios.get<Lesson>(`${API_BASE_URL}/lessons/${lessonId}`);
    return response.data;
  } catch (error) {
    return handleError(error, 'Error fetching lesson');
  }
};

// ── Users ──────────────────────────────────────────────────────────────────
export const register = async (
  username: string,
  email: string,
  password: string
): Promise<{ message: string }> => {
  try {
    const response = await axios.post(`${API_BASE_URL}/users/register`, {
      username,
      email,
      password,
    });
    return response.data;
  } catch (error) {
    return handleError(error, 'Registration failed');
  }
};

export const login = async (
  username: string,
  password: string
): Promise<{ token: string }> => {
  try {
    const response = await axios.post<{ token: string }>(
      `${API_BASE_URL}/users/login`,
      { username, password }
    );
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
    }
    return response.data;
  } catch (error) {
    return handleError(error, 'Login failed');
  }
};

export const fetchUserProfile = async (): Promise<User> => {
  try {
    const response = await axios.get<User>(`${API_BASE_URL}/users/profile`, {
      headers: getAuthHeader(),
    });
    return response.data;
  } catch (error) {
    return handleError(error, 'Error fetching user profile');
  }
};

// ── Progress ───────────────────────────────────────────────────────────────
export const fetchProgress = async (userId: string): Promise<Progress[]> => {
  try {
    const response = await axios.get<Progress[]>(
      `${API_BASE_URL}/progress/${userId}`,
      { headers: getAuthHeader() }
    );
    return response.data;
  } catch (error) {
    return handleError(error, 'Error fetching progress');
  }
};

export const updateProgress = async (
  userId: string,
  lessonId: string,
  progressData: { completionStatus: boolean; progressPercentage: number }
): Promise<Progress> => {
  try {
    const response = await axios.put<Progress>(
      `${API_BASE_URL}/progress`,
      { userId, lessonId, ...progressData },
      { headers: getAuthHeader() }
    );
    return response.data;
  } catch (error) {
    return handleError(error, 'Error updating progress');
  }
};

// ── Pipeline ───────────────────────────────────────────────────────────────
export const triggerShortGeneration = async (topic?: string): Promise<{ success: boolean; message: string }> => {
  try {
    const response = await axios.post(`${API_BASE_URL}/pipeline/generate-short`, { topic });
    return response.data;
  } catch (error) {
    return handleError(error, 'Error triggering short generation');
  }
};