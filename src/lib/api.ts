import { IProject, IUserProjectRole, IProjectSpec, ISpecComment, IProjectFile } from '../types/api-types';
import axios from 'axios';

// Get the base URL from environment or use a default
const baseURL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

// Create axios instance with default config
const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Helper function to get headers with auth token
const getHeaders = (token?: string) => {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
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
      console.log(data);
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
      dueDate: string | Date;
      description: string;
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

    const headers = getHeaders(token);
    delete headers['Content-Type']; // Remove Content-Type for FormData

    try {
      const { data } = await api.post(`/api/projects/files`, 
        formData,
        {
          params: { projectId },
          headers,
        }
      );
      return data.file;
    } catch (error: any) {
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
  // Check if a user has access to a project
  async hasAccess(projectId: string, userId?: string): Promise<boolean> {
    try {
      const { data } = await api.get(`/api/permissions`, {
        params: { 
          action: 'hasAccess',
          projectId,
          userId
        }
      });
      return data.hasAccess;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to check project access');
    }
  },
  
  // Get a user's role in a project
  async getRole(projectId: string, userId?: string): Promise<string | null> {
    try {
      const { data } = await api.get(`/api/permissions`, {
        params: { 
          action: 'getRole',
          projectId,
          userId
        }
      });
      return data.role;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to get user role');
    }
  },
  
  // Check if a user is the owner of a project
  async isOwner(projectId: string, userId?: string): Promise<boolean> {
    try {
      const { data } = await api.get(`/api/permissions`, {
        params: { 
          action: 'isOwner',
          projectId,
          userId
        }
      });
      return data.isOwner;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to check if user is owner');
    }
  },
  
  // Check if a user has a specific role in a project
  async hasRole(projectId: string, role: string, userId?: string): Promise<boolean> {
    try {
      const { data } = await api.get(`/api/permissions`, {
        params: { 
          action: 'hasRole',
          projectId,
          role,
          userId
        }
      });
      return data.hasRole;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to check user role');
    }
  },
  
  // Check if a user has a specific permission in a project
  async hasPermission(
    projectId: string, 
    permission: string, 
    userId?: string,
    resourceOwnerId?: string
  ): Promise<boolean> {
    try {
      const { data } = await api.get(`/api/permissions`, {
        params: { 
          action: 'hasPermission',
          projectId,
          permission,
          userId,
          resourceOwnerId
        }
      });
      return data.hasPermission;
    } catch (error: any) {
      throw new Error(error.response?.data?.error || 'Failed to check permission');
    }
  }
};