import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/db";
import { UserProjectRole } from "@/lib/models";
import { ProjectRole, roleHierarchy } from "@/lib/types/permissions";

const permissionRequirements: Record<string, number> = {
  view_project: roleHierarchy[ProjectRole.VIEWER],
  edit_project: roleHierarchy[ProjectRole.OWNER],
  delete_project: roleHierarchy[ProjectRole.OWNER],
  manage_roles: roleHierarchy[ProjectRole.OWNER],
  create_spec: roleHierarchy[ProjectRole.EDITOR],
  edit_spec: roleHierarchy[ProjectRole.EDITOR],
  delete_spec: roleHierarchy[ProjectRole.OWNER],
  add_comment: roleHierarchy[ProjectRole.VIEWER],
  delete_comment: roleHierarchy[ProjectRole.EDITOR],
  upload_file: roleHierarchy[ProjectRole.EDITOR],
  delete_file: roleHierarchy[ProjectRole.EDITOR],
};

async function getUserRole(projectId: string, userId: string) {
  return UserProjectRole.findOne({ projectId, userId });
}

async function checkResourceOwnership(
  permission: string,
  resourceOwnerId: string | null,
  targetUserId: string
) {
  if (
    (permission === "delete_comment" || permission === "delete_file") &&
    resourceOwnerId &&
    resourceOwnerId === targetUserId
  ) {
    return true;
  }
  return false;
}

async function getAllPermissionsForRole(userRole: { role: ProjectRole }) {
  if (!userRole) {
    return {
      role: null,
      permissions: {},
      hasAccess: false,
    };
  }

  const userRoleLevel = roleHierarchy[userRole.role as ProjectRole] || 0;

  const permissions: Record<string, boolean> = {
    view_project: userRoleLevel >= roleHierarchy[ProjectRole.VIEWER],
    edit_project: userRoleLevel >= roleHierarchy[ProjectRole.OWNER],
    delete_project: userRoleLevel >= roleHierarchy[ProjectRole.OWNER],
    manage_roles: userRoleLevel >= roleHierarchy[ProjectRole.OWNER],
    create_spec: userRoleLevel >= roleHierarchy[ProjectRole.EDITOR],
    edit_spec: userRoleLevel >= roleHierarchy[ProjectRole.EDITOR],
    delete_spec: userRoleLevel >= roleHierarchy[ProjectRole.OWNER],
    add_comment: userRoleLevel >= roleHierarchy[ProjectRole.VIEWER],
    delete_comment: userRoleLevel >= roleHierarchy[ProjectRole.EDITOR],
    upload_file: userRoleLevel >= roleHierarchy[ProjectRole.EDITOR],
    delete_file: userRoleLevel >= roleHierarchy[ProjectRole.EDITOR],
  };

  return {
    role: userRole.role,
    permissions,
    hasAccess: true,
  };
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const action = searchParams.get("action");
  const projectId = searchParams.get("projectId");
  const targetUserId = searchParams.get("userId");
  const role = searchParams.get("role");
  const permissionParam = searchParams.get("permission");
  const resourceOwnerId = searchParams.get("resourceOwnerId");

  if (!projectId) {
    return NextResponse.json(
      { error: "Project ID is required" },
      { status: 400 }
    );
  }

  try {
    await dbConnect();
    const userRole = await getUserRole(projectId, targetUserId ?? "");
    let userRoleLevel, requiredLevel;

    switch (action) {
      case "hasAccess":
        return NextResponse.json({ hasAccess: !!userRole });

      case "getRole":
        return NextResponse.json({ role: userRole ? userRole.role : null });

      case "isOwner":
        return NextResponse.json({
          isOwner: userRole?.role === ProjectRole.OWNER,
        });

      case "hasRole":
        return NextResponse.json({ hasRole: userRole?.role === role });

      case "hasPermission":
        if (!permissionParam) break;
        if (
          await checkResourceOwnership(
            permissionParam,
            resourceOwnerId,
            targetUserId || ""
          )
        ) {
          return NextResponse.json({ hasPermission: true });
        }
        if (!userRole) return NextResponse.json({ hasPermission: false });

        userRoleLevel = roleHierarchy[userRole.role as ProjectRole] ?? 0;
        requiredLevel = permissionRequirements[permissionParam] ?? Infinity;
        return NextResponse.json({
          hasPermission: userRoleLevel >= requiredLevel,
        });

      case "getAllPermissions":
        return NextResponse.json(await getAllPermissionsForRole(userRole));
    }

    return NextResponse.json(
      { error: "Invalid action or missing parameters" },
      { status: 400 }
    );
  } catch (error: unknown) {
    console.error("Permissions API error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Failed to check permissions",
      },
      { status: 500 }
    );
  }
}
