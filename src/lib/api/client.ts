import axios, { AxiosInstance, AxiosRequestConfig } from "axios";

const isBrowser = typeof window !== "undefined";

// Keep browser requests relative so Clerk session cookies remain same-origin.
const baseURL = isBrowser
  ? undefined
  : process.env.NEXT_PUBLIC_BASE_URL ?? "http://localhost:3000";

export class ApiClient {
  protected api: AxiosInstance;

  constructor() {
    this.api = axios.create({
      baseURL,
      withCredentials: true,
    });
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
