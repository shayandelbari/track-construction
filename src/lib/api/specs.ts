import { ApiClient } from "./client";
import { IProjectSpec } from "@/types/api-types";

interface SpecData {
  name: string;
  tag: string;
  location: string;
  status: string;
  dueDate?: string | Date;
  description?: string;
  insights?: string;
}

class SpecsApi extends ApiClient {
  async getAll(projectId: string, token?: string): Promise<IProjectSpec[]> {
    return this.request<{ specs: IProjectSpec[] }>({
      method: "GET",
      url: "/api/projects/specs",
      params: { projectId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch specs",
    }).then((data) => data.specs);
  }

  async getOne(
    projectId: string,
    specId: string,
    token?: string
  ): Promise<IProjectSpec> {
    return this.request<{ spec: IProjectSpec }>({
      method: "GET",
      url: "/api/projects/specs",
      params: { projectId, specId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch spec",
    }).then((data) => data.spec);
  }

  async create(
    projectId: string,
    spec: SpecData,
    token?: string
  ): Promise<IProjectSpec> {
    return this.request<{ spec: IProjectSpec }>({
      method: "POST",
      url: "/api/projects/specs",
      params: { projectId },
      data: spec,
      headers: this.getHeaders(token),
      errorMessage: "Failed to create spec",
    }).then((data) => data.spec);
  }

  async update(
    projectId: string,
    specId: string,
    updates: Partial<SpecData>,
    token?: string
  ): Promise<IProjectSpec> {
    return this.request<{ spec: IProjectSpec }>({
      method: "PUT",
      url: "/api/projects/specs",
      params: { projectId, specId },
      data: updates,
      headers: this.getHeaders(token),
      errorMessage: "Failed to update spec",
    }).then((data) => data.spec);
  }

  async delete(
    projectId: string,
    specId: string,
    token?: string
  ): Promise<void> {
    return this.request({
      method: "DELETE",
      url: "/api/projects/specs",
      params: { projectId, specId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to delete spec",
    });
  }
}

export const specsApi = new SpecsApi();
