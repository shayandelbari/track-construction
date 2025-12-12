import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import dbConnect from "@/lib/db";
import { UserProjectRole } from "@/lib/models";
import {
  Permission,
  getPermissionError,
  getAllProjectPermissions,
} from "@/lib/permissions";
import { isValidObjectId } from "mongoose";

// Get all users with access to a project
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get("projectId");

    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }

    // Validate projectId is provided
    if (!projectId) {
      return NextResponse.json(
        { error: "Bad request: Project ID is required" },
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

    if (!hasAccess || !permissions.view_project) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // Get all user roles for the project
    const userRoles = await UserProjectRole.find({ projectId });

    // Get user details from Clerk
    const users = await Promise.all(
      userRoles.map(async (userRole) => {
        try {
          const client = await clerkClient();
          const user = await client.users.getUser(userRole.userId);
          return {
            id: user.id,
            firstName: user.firstName,
            lastName: user.lastName,
            imageUrl: user.imageUrl,
            emailAddresses: user.emailAddresses,
            role: userRole.role,
          };
        } catch (error) {
          console.error(`Error fetching user ${userRole.userId}:`, error);
          return null;
        }
      })
    );

    // Filter out any null values from failed user fetches
    const validUsers = users.filter(
      (user): user is NonNullable<typeof user> => user !== null
    );

    return NextResponse.json({ users: validUsers }, { status: 200 });
  } catch (error) {
    console.error("Error fetching project users:", error);
    return NextResponse.json(
      { error: "Failed to fetch project users" },
      { status: 500 }
    );
  }
}

// Remove a user from a project
export async function DELETE(req: NextRequest) {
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

    // Check if target user is the owner
    const targetUserRole = await UserProjectRole.findOne({
      projectId,
      userId: targetUserId,
    });
    if (targetUserRole?.role === "owner") {
      return NextResponse.json(
        { error: "Cannot remove the project owner" },
        { status: 403 }
      );
    }

    // Remove user's role
    await UserProjectRole.findOneAndDelete({ projectId, userId: targetUserId });

    return NextResponse.json(
      { message: "User removed from project successfully" },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error removing user from project:", error);
    return NextResponse.json(
      { error: "Failed to remove user from project" },
      { status: 500 }
    );
  }
}
