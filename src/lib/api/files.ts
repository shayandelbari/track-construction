import { ApiClient } from "./client";
import { IProjectFile } from "@/types/api-types";

class FilesApi extends ApiClient {
  async getAll(
    projectId: string,
    specId?: string,
    token?: string
  ): Promise<IProjectFile[]> {
    return this.request<{ files: IProjectFile[] }>({
      method: "GET",
      url: "/api/projects/files",
      params: { projectId, specId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch files",
    }).then((data) => data.files);
  }

  async getOne(
    projectId: string,
    fileId: string,
    token?: string
  ): Promise<IProjectFile> {
    return this.request<{ file: IProjectFile }>({
      method: "GET",
      url: "/api/projects/files",
      params: { projectId, fileId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to fetch file",
    }).then((data) => data.file);
  }

  async upload(
    projectId: string,
    file: File,
    specId?: string,
    token?: string
  ): Promise<IProjectFile> {
    const formData = new FormData();
    formData.append("file", file);
    if (specId) {
      formData.append("specId", specId);
    }

    return this.request<{ file: IProjectFile }>({
      method: "POST",
      url: `/api/projects/files`,
      params: { projectId },
      data: formData,
      headers: this.getHeaders(token, true),
      errorMessage: "Failed to upload file",
    }).then((data) => data.file);
  }

  async delete(
    projectId: string,
    fileId: string,
    token?: string
  ): Promise<void> {
    return this.request({
      method: "DELETE",
      url: "/api/projects/files",
      params: { projectId, fileId },
      headers: this.getHeaders(token),
      errorMessage: "Failed to delete file",
    });
  }
}

export const filesApi = new FilesApi();
