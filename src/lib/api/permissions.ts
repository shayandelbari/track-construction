import { ApiClient } from "./client";
import { ProjectRole } from "@/lib/types/permissions";

interface PermissionsData {
  role: string | null;
  permissions: Record<string, boolean>;
  hasAccess: boolean;
  view_project?: boolean;
  edit_project?: boolean;
  delete_project?: boolean;
  manage_roles?: boolean;
  create_spec?: boolean;
  edit_spec?: boolean;
  delete_spec?: boolean;
  add_comment?: boolean;
  delete_comment?: boolean;
  upload_file?: boolean;
  delete_file?: boolean;
}

interface CacheEntry {
  data: PermissionsData;
  timestamp: number;
}

class PermissionsApi extends ApiClient {
  private readonly _permissionsCache = new Map<string, CacheEntry>();
  private readonly CACHE_EXPIRATION = 5 * 60 * 1000; // 5 minutes

  private _getCacheKey(projectId: string, userId?: string): string {
    return `${projectId}:${userId ?? ""}`;
  }

  clearCache(projectId: string, userId?: string): void {
    this._permissionsCache.delete(this._getCacheKey(projectId, userId));
  }

  async getAllPermissions(
    projectId: string,
    userId?: string
  ): Promise<PermissionsData> {
    const cacheKey = this._getCacheKey(projectId, userId);
    const cached = this._permissionsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_EXPIRATION) {
      return cached.data;
    }

    const data = await this.request<PermissionsData>({
      method: "GET",
      url: "/api/permissions",
      params: { action: "getAllPermissions", projectId, userId },
      errorMessage: "Failed to get permissions",
    });

    // Ensure all permission fields are directly accessible
    const enhancedData = {
      ...data,
      view_project: data.permissions.view_project ?? false,
      edit_project: data.permissions.edit_project ?? false,
      delete_project: data.permissions.delete_project ?? false,
      manage_roles: data.permissions.manage_roles ?? false,
      create_spec: data.permissions.create_spec ?? false,
      edit_spec: data.permissions.edit_spec ?? false,
      delete_spec: data.permissions.delete_spec ?? false,
      add_comment: data.permissions.add_comment ?? false,
      delete_comment: data.permissions.delete_comment ?? false,
      upload_file: data.permissions.upload_file ?? false,
      delete_file: data.permissions.delete_file ?? false,
    };

    this._permissionsCache.set(cacheKey, {
      data: enhancedData,
      timestamp: Date.now(),
    });

    return enhancedData;
  }

  async hasAccess(projectId: string, userId?: string): Promise<boolean> {
    const { hasAccess } = await this.getAllPermissions(projectId, userId);
    return hasAccess;
  }

  async getRole(projectId: string, userId?: string): Promise<string | null> {
    const { role } = await this.getAllPermissions(projectId, userId);
    return role;
  }

  async hasPermission(
    projectId: string,
    permission: string,
    userId?: string,
    resourceOwnerId?: string
  ): Promise<boolean> {
    // Special case: User can always delete their own comments or files
    if (
      (permission === "delete_comment" || permission === "delete_file") &&
      resourceOwnerId &&
      resourceOwnerId === userId
    ) {
      return true;
    }

    const data = await this.getAllPermissions(projectId, userId);
    // First check if permission exists as a direct property
    if (
      permission in data &&
      typeof data[permission as keyof PermissionsData] === "boolean"
    ) {
      return data[permission as keyof PermissionsData] as boolean;
    }
    // Fallback to permissions object
    return data.permissions[permission] ?? false;
  }

  async isOwner(projectId: string, userId?: string): Promise<boolean> {
    const { role } = await this.getAllPermissions(projectId, userId);
    return role === ProjectRole.OWNER;
  }

  async hasRole(
    projectId: string,
    role: ProjectRole,
    userId?: string
  ): Promise<boolean> {
    const { role: userRole } = await this.getAllPermissions(projectId, userId);
    return userRole === role;
  }
}

// Create a singleton instance
export const permissionsApi = new PermissionsApi();
