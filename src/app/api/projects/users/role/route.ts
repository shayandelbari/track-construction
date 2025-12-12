import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/lib/db";
import { UserProjectRole } from "@/lib/models";
import {
  Permission,
  getPermissionError,
  getAllProjectPermissions,
} from "@/lib/permissions";
import { isValidObjectId } from "mongoose";

export async function PUT(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");
    const targetUserId = searchParams.get("userId");

    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }

    // Validate required parameters
    if (!projectId || !targetUserId) {
      return NextResponse.json(
        { error: "Bad request: Project ID and User ID are required" },
        { status: 400 }
      );
    }

    // Validate project ID format
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: "Bad request: Invalid project ID" },
        { status: 400 }
      );
    }

    // Connect to database
    await dbConnect();

    // Get all permissions at once
    const { permissions, hasAccess } = await getAllProjectPermissions(
      projectId,
      userId
    );

    if (!hasAccess || !permissions.manage_roles) {
      return NextResponse.json(
        { error: getPermissionError(Permission.MANAGE_ROLES) },
        { status: 403 }
      );
    }

    // Parse request body
    const body = await req.json();
    const { role: newRole } = body;

    // Validate role
    if (!newRole || !["viewer", "editor"].includes(newRole)) {
      return NextResponse.json(
        { error: "Bad request: Invalid role" },
        { status: 400 }
      );
    }

    // Check if target user is the owner
    const targetUserRole = await UserProjectRole.findOne({
      projectId,
      userId: targetUserId,
    });
    if (targetUserRole?.role === "owner") {
      return NextResponse.json(
        { error: "Cannot modify the project owner's role" },
        { status: 403 }
      );
    }

    // Update user's role
    await UserProjectRole.findOneAndUpdate(
      { projectId, userId: targetUserId },
      { role: newRole }
    );

    return NextResponse.json(
      { message: "User role updated successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error updating user role:", error);
    return NextResponse.json(
      { error: "Failed to update user role" },
      { status: 500 }
    );
  }
}
