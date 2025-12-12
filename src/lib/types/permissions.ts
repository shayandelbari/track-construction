// User roles and their hierarchy
export enum ProjectRole {
  OWNER = "owner",
  EDITOR = "editor",
  VIEWER = "viewer",
}

// Permission types
export enum Permission {
  VIEW_PROJECT = "view_project",
  EDIT_PROJECT = "edit_project",
  DELETE_PROJECT = "delete_project",
  MANAGE_ROLES = "manage_roles",
  CREATE_SPEC = "create_spec",
  EDIT_SPEC = "edit_spec",
  DELETE_SPEC = "delete_spec",
  ADD_COMMENT = "add_comment",
  DELETE_COMMENT = "delete_comment",
  UPLOAD_FILE = "upload_file",
  DELETE_FILE = "delete_file",
}

// Role hierarchy for permission checks (higher roles include permissions of lower roles)
export const roleHierarchy = {
  [ProjectRole.OWNER]: 3, // Can do everything
  [ProjectRole.EDITOR]: 2, // Can edit but not delete projects
  [ProjectRole.VIEWER]: 1, // Can only view
};
