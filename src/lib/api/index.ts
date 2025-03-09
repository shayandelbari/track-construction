import axios, { AxiosInstance, AxiosRequestConfig } from "axios";

// Get the base URL from environment or use a default
const baseURL = process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

class ApiClient {
  protected api: AxiosInstance;

  constructor() {
    this.api = axios.create({ baseURL });
  }

  protected getHeaders(
    token?: string,
    isFormData: boolean = false
  ): Record<string, string> {
    const headers: Record<string, string> = {};
    if (!isFormData) {
      headers["Content-Type"] = "application/json";
    }
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    return headers;
  }

  protected async request<T>(
    config: AxiosRequestConfig & { errorMessage?: string }
  ): Promise<T> {
    try {
      const { data } = await this.api.request(config);
      return data;
    } catch (error: unknown) {
      if (axios.isAxiosError(error)) {
        throw new Error(
          error.response?.data?.error ??
            config.errorMessage ??
            "API request failed"
        );
      } else {
        throw new Error(config.errorMessage ?? "API request failed");
      }
    }
  }
}

export { projectsApi } from "./projects";
export { permissionsApi } from "./permissions";
export { filesApi } from "./files";
export { specsApi } from "./specs";
export { commentsApi } from "./comments";
export { usersApi } from "./users";
