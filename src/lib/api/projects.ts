import { ApiClient } from "./client";
import { IProject } from "@/types/api-types";
import { ProjectRole } from "@/lib/types/permissions";

interface ProjectUser {
  id: string;
  firstName: string;
  lastName: string;
  imageUrl: string;
  emailAddresses: { emailAddress: string }[];
  role: ProjectRole;
}

class ProjectsApi extends ApiClient {
  async create(
    name: string,
    summary: string,
    token?: string
  ): Promise<IProject> {
    return this.request<{ project: IProject }>({
      method: "POST",
      url: "/api/projects",
      data: { name, summary },
      headers: this.getHeaders(token),
      errorMessage: "Failed to create project",
    }).then((data) => data.project);
  }

  async getAll(token?: string): Promise<IProject[]> {
    return this.request<{ projects: IProject[] }>({
      method: "GET",
      url: "/api/projects",
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch projects",
    }).then((data) => data.projects);
  }

  async getOne(id: string, token?: string): Promise<IProject> {
    return this.request<{ project: IProject }>({
      method: "GET",
      url: "/api/projects",
      params: { projectId: id },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch project",
    }).then((data) => data.project);
  }

  async update(
    id: string,
    updates: { name?: string; summary?: string },
    token?: string
  ): Promise<IProject> {
    return this.request<{ project: IProject }>({
      method: "PUT",
      url: "/api/projects",
      params: { projectId: id },
      data: updates,
      headers: this.getHeaders(token),
      errorMessage: "Failed to update project",
    }).then((data) => data.project);
  }

  async delete(id: string, token?: string): Promise<void> {
    return this.request({
      method: "DELETE",
      url: "/api/projects",
      params: { projectId: id },
      headers: this.getHeaders(token),
      errorMessage: "Failed to delete project",
    });
  }

  async share(
    projectId: string,
    targetUserId: string,
    role: ProjectRole,
    token?: string
  ): Promise<void> {
    return this.request({
      method: "POST",
      url: "/api/projects/share",
      data: { projectId, targetUserId, role },
      headers: this.getHeaders(token),
      errorMessage: "Failed to share project",
    });
  }

  async getUsers(projectId: string, token?: string): Promise<ProjectUser[]> {
    return this.request<{ users: ProjectUser[] }>({
      method: "GET",
      url: "/api/projects/users",
      params: { projectId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch project users",
    }).then((data) => data.users);
  }

  async updateUserRole(
    projectId: string,
    userId: string,
    role: ProjectRole,
    token?: string
  ): Promise<void> {
    return this.request({
      method: "PUT",
      url: "/api/projects/users/role",
      params: { projectId, userId },
      data: { role },
      headers: this.getHeaders(token),
      errorMessage: "Failed to update user role",
    });
  }

  async removeUser(
    projectId: string,
    userId: string,
    token?: string
  ): Promise<void> {
    return this.request({
      method: "DELETE",
      url: "/api/projects/users",
      params: { projectId, userId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to remove user from project",
    });
  }
}

export const projectsApi = new ProjectsApi();
