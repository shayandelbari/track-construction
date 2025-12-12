import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ProjectRole } from "@/lib/permissions";
import dbConnect from "@/lib/db";
import { UserProjectRole } from "@/lib/models";

export async function POST(req: NextRequest) {
  try {
    // Get the authenticated user
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get request body
    const body = await req.json();
    const { projectId, targetUserId, role } = body;

    if (!projectId || !targetUserId || !role) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Validate role
    if (!Object.values(ProjectRole).includes(role)) {
      return NextResponse.json({ error: "Invalid role" }, { status: 400 });
    }

    // Connect to database
    await dbConnect();

    // Get the project owner's role
    const ownerRole = await UserProjectRole.findOne({
      projectId,
      userId,
    });

    if (!ownerRole || ownerRole.role !== ProjectRole.OWNER) {
      return NextResponse.json(
        { error: "Unauthorized - Only project owners can share projects" },
        { status: 403 }
      );
    }

    // Check if the target user already has access
    const existingPermission = await UserProjectRole.findOne({
      projectId,
      userId: targetUserId,
    });

    if (existingPermission) {
      return NextResponse.json(
        { error: "User already has access to this project" },
        { status: 400 }
      );
    }

    // Create new permission
    await UserProjectRole.create({
      projectId,
      userId: targetUserId,
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    return NextResponse.json(
      { message: "Project shared successfully" },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Error sharing project:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to share project",
      },
      { status: 500 }
    );
  }
}
