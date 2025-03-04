import { permissionsApi } from './api';

// User roles and their hierarchy
export enum ProjectRole {
  OWNER = 'owner',
  EDITOR = 'editor',
  VIEWER = 'viewer'
}

// Role hierarchy for permission checks (higher roles include permissions of lower roles)
const roleHierarchy = {
  [ProjectRole.OWNER]: 3,  // Can do everything
  [ProjectRole.EDITOR]: 2, // Can edit but not delete projects
  [ProjectRole.VIEWER]: 1  // Can only view
};

// Permission types
export enum Permission {
  VIEW_PROJECT = 'view_project',
  EDIT_PROJECT = 'edit_project',
  DELETE_PROJECT = 'delete_project',
  MANAGE_ROLES = 'manage_roles',
  CREATE_SPEC = 'create_spec',
  EDIT_SPEC = 'edit_spec',
  DELETE_SPEC = 'delete_spec',
  ADD_COMMENT = 'add_comment',
  DELETE_COMMENT = 'delete_comment',
  UPLOAD_FILE = 'upload_file',
  DELETE_FILE = 'delete_file'
}

// Map permissions to minimum required role level
const permissionRequirements = {
  [Permission.VIEW_PROJECT]: roleHierarchy[ProjectRole.VIEWER],
  [Permission.EDIT_PROJECT]: roleHierarchy[ProjectRole.OWNER],
  [Permission.DELETE_PROJECT]: roleHierarchy[ProjectRole.OWNER],
  [Permission.MANAGE_ROLES]: roleHierarchy[ProjectRole.OWNER],
  [Permission.CREATE_SPEC]: roleHierarchy[ProjectRole.EDITOR],
  [Permission.EDIT_SPEC]: roleHierarchy[ProjectRole.EDITOR],
  [Permission.DELETE_SPEC]: roleHierarchy[ProjectRole.OWNER],
  [Permission.ADD_COMMENT]: roleHierarchy[ProjectRole.VIEWER],
  [Permission.DELETE_COMMENT]: roleHierarchy[ProjectRole.EDITOR], // Users can delete their own comments regardless of role
  [Permission.UPLOAD_FILE]: roleHierarchy[ProjectRole.EDITOR],
  [Permission.DELETE_FILE]: roleHierarchy[ProjectRole.EDITOR]  // Owners and uploaders can delete files
};

/**
 * Checks if a user has access to a project (any role)
 * @param projectId - The project ID
 * @param userId - The user ID
 * @returns A boolean indicating if the user has access
 */
export async function hasProjectAccess(projectId: string, userId: string): Promise<boolean> {
  if (!projectId || !userId) return false;
  
  try {
    return await permissionsApi.hasAccess(projectId, userId);
  } catch (error) {
    console.error('Error checking project access:', error);
    return false;
  }
}

/**
 * Gets a user's role in a project
 * @param projectId - The project ID
 * @param userId - The user ID
 * @returns The user's role or null if they don't have access
 */
export async function getUserProjectRole(projectId: string, userId: string): Promise<string | null> {
  if (!projectId || !userId) return null;
  
  try {
    return await permissionsApi.getRole(projectId, userId);
  } catch (error) {
    console.error('Error getting user role:', error);
    return null;
  }
}

/**
 * Checks if a user is the owner of a project
 * @param projectId - The project ID
 * @param userId - The user ID
 * @returns A boolean indicating if the user is the owner
 */
export async function isProjectOwner(projectId: string, userId: string): Promise<boolean> {
  if (!projectId || !userId) return false;
  
  try {
    const { role } = await permissionsApi.getAllPermissions(projectId, userId);
    return role === ProjectRole.OWNER;
  } catch (error) {
    console.error('Error checking if user is owner:', error);
    return false;
  }
}

/**
 * Checks if a user has a specific role in a project
 * @param projectId - The project ID
 * @param userId - The user ID
 * @param role - The role to check
 * @returns A boolean indicating if the user has the specified role
 */
export async function hasProjectRole(projectId: string, userId: string, role: string): Promise<boolean> {
  if (!projectId || !userId || !role) return false;
  
  try {
    const { role: userRole } = await permissionsApi.getAllPermissions(projectId, userId);
    return userRole === role;
  } catch (error) {
    console.error('Error checking user role:', error);
    return false;
  }
}

/**
 * Checks if a user has a specific permission in a project
 * @param projectId - The project ID
 * @param userId - The user ID
 * @param permission - The permission to check
 * @param resourceOwnerId - Optional owner ID for specific permission checks
 * @returns A boolean indicating if the user has the permission
 */
export async function hasPermission(
  projectId: string, 
  userId: string, 
  permission: Permission,
  resourceOwnerId?: string
): Promise<boolean> {
  if (!projectId || !userId) return false;
  
  try {
    return await permissionsApi.hasPermission(projectId, permission, userId, resourceOwnerId);
  } catch (error) {
    console.error('Error checking permission:', error);
    return false;
  }
}

/**
 * Checks if a user's role meets the minimum required level
 * @param userRole - The user's role
 * @param minimumRole - The minimum required role
 * @returns A boolean indicating if the user's role is sufficient
 */
export function meetsMinimumRole(userRole: string, minimumRole: ProjectRole): boolean {
  const userRoleLevel = roleHierarchy[userRole as ProjectRole] || 0;
  const requiredLevel = roleHierarchy[minimumRole] || 0;
  
  return userRoleLevel >= requiredLevel;
}

/**
 * Gets permission-related error messages
 * @param permission - The permission that was denied
 * @returns An error message
 */
export function getPermissionError(permission: Permission): string {
  const errorMessages = {
    [Permission.VIEW_PROJECT]: 'You do not have permission to view this project',
    [Permission.EDIT_PROJECT]: 'Only project owners can edit project details',
    [Permission.DELETE_PROJECT]: 'Only project owners can delete projects',
    [Permission.MANAGE_ROLES]: 'Only project owners can manage user roles',
    [Permission.CREATE_SPEC]: 'You need editor or owner role to create specs',
    [Permission.EDIT_SPEC]: 'You need editor or owner role to edit specs',
    [Permission.DELETE_SPEC]: 'Only project owners can delete specs',
    [Permission.ADD_COMMENT]: 'You need access to this project to add comments',
    [Permission.DELETE_COMMENT]: 'You can only delete your own comments',
    [Permission.UPLOAD_FILE]: 'You need editor or owner role to upload files',
    [Permission.DELETE_FILE]: 'You can only delete files you uploaded or if you are the project owner'
  };
  
  return errorMessages[permission] || 'You do not have permission to perform this action';
}

/**
 * Gets all permissions for a user in a project
 * @param projectId - The project ID
 * @param userId - The user ID
 * @returns Object containing role, permissions map, and access status
 */
export async function getAllProjectPermissions(projectId: string, userId: string) {
  if (!projectId || !userId) {
    return {
      role: null,
      permissions: {},
      hasAccess: false
    };
  }
  
  try {
    return await permissionsApi.getAllPermissions(projectId, userId);
  } catch (error) {
    console.error('Error getting all permissions:', error);
    return {
      role: null,
      permissions: {},
      hasAccess: false
    };
  }
}