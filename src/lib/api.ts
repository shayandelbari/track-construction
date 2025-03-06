import { IProject, IUserProjectRole, IProjectSpec, ISpecComment, IProjectFile } from '../types/api-types';
import axios from 'axios';

// Get the base URL from environment or use a default
const baseURL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Create axios instance with default config
const api = axios.create({
  baseURL,
});

// Helper function to get headers with auth token
const getHeaders = (token?: string, isFormData: boolean = false) => {
  const headers: Record<string, string> = {};
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
};

// API client for projects
export const projectsApi = {
  // Create a new project
  async createProject(name: string, summary: string, token?: string): Promise<IProject> {
    try {
      const { data } = await api.post('/api/projects', 
        { name, summary },
        { headers: getHeaders(token) }
      );
      return data.project;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to create project');
    }
  },

  // Get all projects the user has access to
  async getProjects(token?: string): Promise<IProject[]> {
    try {
      const { data } = await api.get('/api/projects', {
        headers: getHeaders(token),
      });
      return data.projects;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch projects');
    }
  },

  // Get a specific project by ID
  async getProject(id: string, token?: string): Promise<IProject> {
    try {
      const { data } = await api.get(`/api/projects`, {
        params: { projectId: id },
        headers: getHeaders(token),
      });
      return data.project;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch project');
    }
  },

  // Update a project
  async updateProject(id: string, updates: { name?: string; summary?: string }, token?: string): Promise<IProject> {
    try {
      const { data } = await api.put(`/api/projects`, 
        updates,
        {
          params: { projectId: id },
          headers: getHeaders(token),
        }
      );
      return data.project;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update project');
    }
  },

  // Delete a project
  async deleteProject(id: string, token?: string): Promise<void> {
    try {
      await api.delete(`/api/projects`, {
        params: { projectId: id },
        headers: getHeaders(token),
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete project');
    }
  },
};

// API client for user roles
export const rolesApi = {
  // Get all roles for a project
  async getRoles(projectId: string, token?: string): Promise<IUserProjectRole[]> {
    try {
      const { data } = await api.get(`/api/projects/roles`, {
        params: { projectId },
        headers: getHeaders(token),
      });
      return data.roles;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch roles');
    }
  },

  // Add a user to a project
  async addUser(projectId: string, userId: string, role: string, token?: string): Promise<IUserProjectRole> {
    try {
      const { data } = await api.post(`/api/projects/roles`, 
        { userId, role },
        {
          params: { projectId },
          headers: getHeaders(token),
        }
      );
      return data.role;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to add user to project');
    }
  },

  // Update a user's role
  async updateRole(projectId: string, userId: string, role: string, token?: string): Promise<IUserProjectRole> {
    try {
      const { data } = await api.put(`/api/projects/roles`, 
        { role },
        {
          params: { projectId, userId },
          headers: getHeaders(token),
        }
      );
      return data.role;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update user role');
    }
  },

  // Remove a user from a project
  async removeUser(projectId: string, userId: string, token?: string): Promise<void> {
    try {
      await api.delete(`/api/projects/roles`, {
        params: { projectId, userId },
        headers: getHeaders(token),
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to remove user from project');
    }
  },
};

// API client for project specs
export const specsApi = {
  // Get all specs for a project
  async getSpecs(projectId: string, token?: string): Promise<IProjectSpec[]> {
    try {
      const { data } = await api.get(`/api/projects/specs`, {
        params: { projectId },
        headers: getHeaders(token),
      });
      return data.specs;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch specs');
    }
  },

  // Get a specific spec
  async getSpec(projectId: string, specId: string, token?: string): Promise<IProjectSpec> {
    try {
      const { data } = await api.get(`/api/projects/specs`, {
        params: { projectId, specId },
        headers: getHeaders(token),
      });
      return data.spec;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch spec');
    }
  },

  // Create a new spec
  async createSpec(
    projectId: string,
    spec: {
      name: string;
      tag: string;
      location: string;
      status: string;
      dueDate?: string | Date;
      description?: string;
      insights?: string;
    },
    token?: string
  ): Promise<IProjectSpec> {
    try {
      const { data } = await api.post(`/api/projects/specs`, 
        spec,
        {
          params: { projectId },
          headers: getHeaders(token),
        }
      );
      return data.spec;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to create spec');
    }
  },

  // Update a spec
  async updateSpec(
    projectId: string,
    specId: string,
    updates: {
      name?: string;
      tag?: string;
      location?: string;
      status?: string;
      dueDate?: string | Date;
      description?: string;
      insights?: string;
    },
    token?: string
  ): Promise<IProjectSpec> {
    try {
      const { data } = await api.put(`/api/projects/specs`, 
        updates,
        {
          params: { projectId, specId },
          headers: getHeaders(token),
        }
      );
      return data.spec;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to update spec');
    }
  },

  // Delete a spec
  async deleteSpec(projectId: string, specId: string, token?: string): Promise<void> {
    try {
      await api.delete(`/api/projects/specs`, {
        params: { projectId, specId },
        headers: getHeaders(token),
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete spec');
    }
  },
};

// API client for spec comments
export const commentsApi = {
  // Get all comments for a spec
  async getComments(projectId: string, specId: string, token?: string): Promise<ISpecComment[]> {
    try {
      const { data } = await api.get(`/api/projects/specs/comments`, {
        params: { projectId, specId },
        headers: getHeaders(token),
      });
      return data.comments;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch comments');
    }
  },

  // Add a comment to a spec
  async addComment(projectId: string, specId: string, content: string, token?: string): Promise<ISpecComment> {
    try {
      const { data } = await api.post(`/api/projects/specs/comments`, 
        { content },
        {
          params: { projectId, specId },
          headers: getHeaders(token),
        }
      );
      return data.comment;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to add comment');
    }
  },

  // Delete a comment
  async deleteComment(projectId: string, specId: string, commentId: string, token?: string): Promise<void> {
    try {
      await api.delete(`/api/projects/specs/comments`, {
        params: { projectId, specId, commentId },
        headers: getHeaders(token),
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete comment');
    }
  },
};

// API client for project files
export const filesApi = {
  // Get all files for a project
  async getFiles(projectId: string, specId?: string, token?: string): Promise<IProjectFile[]> {
    try {
      const { data } = await api.get(`/api/projects/files`, {
        params: { projectId, specId },
        headers: getHeaders(token),
      });
      return data.files;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch files');
    }
  },

  // Get a specific file
  async getFile(projectId: string, fileId: string, token?: string): Promise<IProjectFile> {
    try {
      const { data } = await api.get(`/api/projects/files`, {
        params: { projectId, fileId },
        headers: getHeaders(token),
      });
      return data.file;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to fetch file');
    }
  },

  // Upload a file
  async uploadFile(projectId: string, file: File, specId?: string, token?: string): Promise<IProjectFile> {
    const formData = new FormData();
    formData.append('file', file);
    if (specId) {
      formData.append('specId', specId);
    }

    try {
      const { data } = await api.post(`/api/projects/files?projectId=${projectId}`, 
        formData,
        {
          headers: getHeaders(token, true)
        }
      );
      return data.file;
    } catch (error: any) {
      console.error('Upload error:', error);
      throw new Error(error.response?.data?.error || 'Failed to upload file');
    }
  },

  // Delete a file
  async deleteFile(projectId: string, fileId: string, token?: string): Promise<void> {
    try {
      await api.delete(`/api/projects/files`, {
        params: { projectId, fileId },
        headers: getHeaders(token),
      });
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to delete file');
    }
  },
};

// API client for permissions
export const permissionsApi = {
  // Cache for permissions data
  _permissionsCache: new Map<string, {
    data: {
      role: string;
      permissions: Record<string, boolean>;
      hasAccess: boolean;
    };
    timestamp: number;
  }>(),

  // Cache expiration time (5 minutes)
  CACHE_EXPIRATION: 5 * 60 * 1000,

  // Get cache key
  _getCacheKey(projectId: string, userId?: string): string {
    return `${projectId}:${userId || ''}`;
  },

  // Clear cache for a project/user combination
  clearCache(projectId: string, userId?: string) {
    this._permissionsCache.delete(this._getCacheKey(projectId, userId));
  },

  // Get all permissions for a user in a project (with caching)
  async getAllPermissions(projectId: string, userId?: string) {
    const cacheKey = this._getCacheKey(projectId, userId);
    const cached = this._permissionsCache.get(cacheKey);
    
    // Return cached data if it's still valid
    if (cached && (Date.now() - cached.timestamp) < this.CACHE_EXPIRATION) {
      return cached.data;
    }

    try {
      const { data } = await api.get(`/api/permissions`, {
        params: { 
          action: 'getAllPermissions',
          projectId,
          userId
        }
      });

      // Cache the result
      this._permissionsCache.set(cacheKey, {
        data,
        timestamp: Date.now()
      });

      return data;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get permissions');
    }
  },

  // Check if a user has access to a project (using cached data)
  async hasAccess(projectId: string, userId?: string): Promise<boolean> {
    const { hasAccess } = await this.getAllPermissions(projectId, userId);
    return hasAccess;
  },
  
  // Get a user's role in a project (using cached data)
  async getRole(projectId: string, userId?: string): Promise<string | null> {
    const { role } = await this.getAllPermissions(projectId, userId);
    return role;
  },
  
  // Check if a user has a specific permission in a project (using cached data)
  async hasPermission(
    projectId: string, 
    permission: string, 
    userId?: string,
    resourceOwnerId?: string
  ): Promise<boolean> {
    // Special case: User can always delete their own comments or files
    if (
      (permission === 'delete_comment' || permission === 'delete_file') && 
      resourceOwnerId && 
      resourceOwnerId === userId
    ) {
      return true;
    }

    const { permissions } = await this.getAllPermissions(projectId, userId);
    return permissions[permission] || false;
  }
};