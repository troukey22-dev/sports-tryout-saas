import axios from 'axios';

const API_BASE_URL = 'http://localhost:5001/api';

export interface Sport {
  id: number;
  name: string;
  positions: string[];
  actionTypes: string[];
  createdAt: Date;
}

export interface Player {
  id: number;
  name: string;
  jerseyNumber: string;
  position: string;
  createdAt: Date;
}

export interface Video {
  id: number;
  filename: string;
  originalName: string;
  sportId: number;
  uploadedAt: Date;
}

export interface Tag {
  id: number;
  playerId: number;
  videoId: number;
  timestamp: number;
  actionType?: string | null;
  notes?: string | null;
  createdAt: Date;
}

// Players API
export const playersApi = {
  getAll: () => axios.get<Player[]>(`${API_BASE_URL}/players`),
  getById: (id: number) => axios.get<Player>(`${API_BASE_URL}/players/${id}`),
  getTags: (id: number) => axios.get<Tag[]>(`${API_BASE_URL}/players/${id}/tags`),
  create: (data: Omit<Player, 'id' | 'createdAt'>) =>
    axios.post<Player>(`${API_BASE_URL}/players`, data),
  update: (id: number, data: Omit<Player, 'id' | 'createdAt'>) =>
    axios.put<Player>(`${API_BASE_URL}/players/${id}`, data),
  delete: (id: number) => axios.delete(`${API_BASE_URL}/players/${id}`),
};

// Sports API
export const sportsApi = {
  getAll: () => axios.get<Sport[]>(`${API_BASE_URL}/sports`),
  getById: (id: number) => axios.get<Sport>(`${API_BASE_URL}/sports/${id}`),
};

// Videos API
export const videosApi = {
  getAll: () => axios.get<Video[]>(`${API_BASE_URL}/videos`),
  getById: (id: number) => axios.get<Video>(`${API_BASE_URL}/videos/${id}`),
  getStreamUrl: (id: number) => `${API_BASE_URL}/videos/${id}/stream`,
  upload: (file: File, sportId: number) => {
    const formData = new FormData();
    formData.append('video', file);
    formData.append('sportId', sportId.toString());
    return axios.post<Video>(`${API_BASE_URL}/videos`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
  delete: (id: number) => axios.delete(`${API_BASE_URL}/videos/${id}`),
};

// Tags API
export const tagsApi = {
  getAll: () => axios.get<Tag[]>(`${API_BASE_URL}/tags`),
  getByVideoId: (videoId: number) => axios.get<Tag[]>(`${API_BASE_URL}/tags/video/${videoId}`),
  create: (data: Omit<Tag, 'id' | 'createdAt'>) =>
    axios.post<Tag>(`${API_BASE_URL}/tags`, data),
  update: (id: number, data: Partial<Pick<Tag, 'actionType' | 'notes'>>) =>
    axios.put<Tag>(`${API_BASE_URL}/tags/${id}`, data),
  delete: (id: number) => axios.delete(`${API_BASE_URL}/tags/${id}`),
};
