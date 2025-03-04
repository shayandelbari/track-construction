import { ISpecComment, IProjectFile } from '@/types/api-types';

interface CommentsApi {
  getComments(specId: string, token?: string): Promise<ISpecComment[]>;
  addComment(specId: string, content: string, token?: string): Promise<ISpecComment>;
  updateComment(specId: string, commentId: string, content: string, token?: string): Promise<ISpecComment>;
  deleteComment(specId: string, commentId: string, token?: string): Promise<any>;
}

export const commentsApi: CommentsApi = {
  getComments: async (specId: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.comments;
  },

  addComment: async (specId: string, content: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ content })
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.comment;
  },

  updateComment: async (specId: string, commentId: string, content: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}&commentId=${commentId}`,
      {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ content })
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.comment;
  },

  deleteComment: async (specId: string, commentId: string, token?: string) => {
    const response = await fetch(
      `/api/projects/specs/comments?specId=${specId}&commentId=${commentId}`,
      {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data;
  }
};

interface FilesApi {
  getFiles(projectId: string, specId?: string, token?: string): Promise<IProjectFile[]>;
  getFile(projectId: string, fileId: string, token?: string): Promise<IProjectFile>;
  uploadFile(projectId: string, file: File, specId?: string, token?: string): Promise<IProjectFile>;
  deleteFile(projectId: string, fileId: string, token?: string): Promise<void>;
}

export const filesApi: FilesApi = {
  getFiles: async (projectId: string, specId?: string, token?: string) => {
    const params = new URLSearchParams({ projectId });
    if (specId) params.append('specId', specId);
    
    const response = await fetch(`/api/projects/files?${params}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {}
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.files;
  },

  getFile: async (projectId: string, fileId: string, token?: string) => {
    const response = await fetch(
      `/api/projects/files?projectId=${projectId}&fileId=${fileId}`,
      {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.file;
  },

  uploadFile: async (projectId: string, file: File, specId?: string, token?: string) => {
    const formData = new FormData();
    formData.append('file', file);
    if (specId) {
      formData.append('specId', specId);
    }

    const response = await fetch(
      `/api/projects/files?projectId=${projectId}${specId ? `&specId=${specId}` : ''}`,
      {
        method: 'POST',
        body: formData,
        headers: token ? { Authorization: `Bearer ${token}` } : undefined
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    return data.file;
  },

  deleteFile: async (projectId: string, fileId: string, token?: string) => {
    const response = await fetch(
      `/api/projects/files?projectId=${projectId}&fileId=${fileId}`,
      {
        method: 'DELETE',
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      }
    );
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
  }
}; 