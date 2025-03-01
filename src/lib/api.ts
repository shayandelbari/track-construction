import { IProject, IUserProjectRole, IProjectSpec, ISpecComment, IProjectFile } from '../types/api-types';

// API client for projects
export const projectsApi = {
  // Create a new project
  async createProject(name: string, summary: string): Promise<IProject> {
    const response = await fetch('/api/projects', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, summary }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create project');
    }

    const data = await response.json();
    return data.project;
  },

  // Get all projects the user has access to
  async getProjects(): Promise<IProject[]> {
    const response = await fetch('/api/projects');

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch projects');
    }

    const data = await response.json();
    return data.projects;
  },

  // Get a specific project by ID
  async getProject(id: string): Promise<IProject> {
    const response = await fetch(`/api/projects?projectId=${id}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch project');
    }

    const data = await response.json();
    return data.project;
  },

  // Update a project
  async updateProject(id: string, updates: { name?: string; summary?: string }): Promise<IProject> {
    const response = await fetch(`/api/projects?projectId=${id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update project');
    }

    const data = await response.json();
    return data.project;
  },

  // Delete a project
  async deleteProject(id: string): Promise<void> {
    const response = await fetch(`/api/projects?projectId=${id}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete project');
    }
  },
};

// API client for user roles
export const rolesApi = {
  // Get all roles for a project
  async getRoles(projectId: string): Promise<IUserProjectRole[]> {
    const response = await fetch(`/api/projects/roles?projectId=${projectId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch roles');
    }

    const data = await response.json();
    return data.roles;
  },

  // Add a user to a project
  async addUser(projectId: string, userId: string, role: string): Promise<IUserProjectRole> {
    const response = await fetch(`/api/projects/roles?projectId=${projectId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ userId, role }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to add user to project');
    }

    const data = await response.json();
    return data.role;
  },

  // Update a user's role
  async updateRole(projectId: string, userId: string, role: string): Promise<IUserProjectRole> {
    const response = await fetch(`/api/projects/roles?projectId=${projectId}&userId=${userId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ role }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update user role');
    }

    const data = await response.json();
    return data.role;
  },

  // Remove a user from a project
  async removeUser(projectId: string, userId: string): Promise<void> {
    const response = await fetch(`/api/projects/roles?projectId=${projectId}&userId=${userId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to remove user from project');
    }
  },
};

// API client for project specs
export const specsApi = {
  // Get all specs for a project
  async getSpecs(projectId: string): Promise<IProjectSpec[]> {
    const response = await fetch(`/api/projects/specs?projectId=${projectId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch specs');
    }

    const data = await response.json();
    return data.specs;
  },

  // Get a specific spec
  async getSpec(projectId: string, specId: string): Promise<IProjectSpec> {
    const response = await fetch(`/api/projects/specs?projectId=${projectId}&specId=${specId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch spec');
    }

    const data = await response.json();
    return data.spec;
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
    }
  ): Promise<IProjectSpec> {
    const response = await fetch(`/api/projects/specs?projectId=${projectId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(spec),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to create spec');
    }

    const data = await response.json();
    return data.spec;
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
    }
  ): Promise<IProjectSpec> {
    const response = await fetch(`/api/projects/specs?projectId=${projectId}&specId=${specId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updates),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to update spec');
    }

    const data = await response.json();
    return data.spec;
  },

  // Delete a spec
  async deleteSpec(projectId: string, specId: string): Promise<void> {
    const response = await fetch(`/api/projects/specs?projectId=${projectId}&specId=${specId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete spec');
    }
  },
};

// API client for spec comments
export const commentsApi = {
  // Get all comments for a spec
  async getComments(projectId: string, specId: string): Promise<ISpecComment[]> {
    const response = await fetch(`/api/projects/specs/comments?projectId=${projectId}&specId=${specId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch comments');
    }

    const data = await response.json();
    return data.comments;
  },

  // Add a comment to a spec
  async addComment(projectId: string, specId: string, content: string): Promise<ISpecComment> {
    const response = await fetch(`/api/projects/specs/comments?projectId=${projectId}&specId=${specId}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ content }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to add comment');
    }

    const data = await response.json();
    return data.comment;
  },

  // Delete a comment
  async deleteComment(projectId: string, specId: string, commentId: string): Promise<void> {
    const response = await fetch(`/api/projects/specs/comments?projectId=${projectId}&specId=${specId}&commentId=${commentId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete comment');
    }
  },
};

// API client for project files
export const filesApi = {
  // Get all files for a project
  async getFiles(projectId: string, specId?: string): Promise<IProjectFile[]> {
    let url = `/api/projects/files?projectId=${projectId}`;
    if (specId) {
      url += `&specId=${specId}`;
    }

    const response = await fetch(url);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch files');
    }

    const data = await response.json();
    return data.files;
  },

  // Get a specific file
  async getFile(projectId: string, fileId: string): Promise<IProjectFile> {
    const response = await fetch(`/api/projects/files?projectId=${projectId}&fileId=${fileId}`);

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to fetch file');
    }

    const data = await response.json();
    return data.file;
  },

  // Upload a file
  async uploadFile(projectId: string, file: File, specId?: string): Promise<IProjectFile> {
    const formData = new FormData();
    formData.append('file', file);
    if (specId) {
      formData.append('specId', specId);
    }

    const response = await fetch(`/api/projects/files?projectId=${projectId}`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to upload file');
    }

    const data = await response.json();
    return data.file;
  },

  // Delete a file
  async deleteFile(projectId: string, fileId: string): Promise<void> {
    const response = await fetch(`/api/projects/files?projectId=${projectId}&fileId=${fileId}`, {
      method: 'DELETE',
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to delete file');
    }
  },
};

// API client for permissions
export const permissionsApi = {
  // Check if a user has access to a project
  async hasAccess(projectId: string, userId?: string): Promise<boolean> {
    let url = `/api/permissions?action=hasAccess&projectId=${projectId}`;
    if (userId) {
      url += `&userId=${userId}`;
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to check project access');
    }
    
    const data = await response.json();
    return data.hasAccess;
  },
  
  // Get a user's role in a project
  async getRole(projectId: string, userId?: string): Promise<string | null> {
    let url = `/api/permissions?action=getRole&projectId=${projectId}`;
    if (userId) {
      url += `&userId=${userId}`;
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to get user role');
    }
    
    const data = await response.json();
    return data.role;
  },
  
  // Check if a user is the owner of a project
  async isOwner(projectId: string, userId?: string): Promise<boolean> {
    let url = `/api/permissions?action=isOwner&projectId=${projectId}`;
    if (userId) {
      url += `&userId=${userId}`;
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to check if user is owner');
    }
    
    const data = await response.json();
    return data.isOwner;
  },
  
  // Check if a user has a specific role in a project
  async hasRole(projectId: string, role: string, userId?: string): Promise<boolean> {
    let url = `/api/permissions?action=hasRole&projectId=${projectId}&role=${role}`;
    if (userId) {
      url += `&userId=${userId}`;
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to check user role');
    }
    
    const data = await response.json();
    return data.hasRole;
  },
  
  // Check if a user has a specific permission in a project
  async hasPermission(
    projectId: string, 
    permission: string, 
    userId?: string,
    resourceOwnerId?: string
  ): Promise<boolean> {
    let url = `/api/permissions?action=hasPermission&projectId=${projectId}&permission=${permission}`;
    
    if (userId) {
      url += `&userId=${userId}`;
    }
    
    if (resourceOwnerId) {
      url += `&resourceOwnerId=${resourceOwnerId}`;
    }
    
    const response = await fetch(url);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Failed to check permission');
    }
    
    const data = await response.json();
    return data.hasPermission;
  }
};