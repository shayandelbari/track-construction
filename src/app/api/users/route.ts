import { NextRequest, NextResponse } from "next/server";
import { auth, clerkClient } from "@clerk/nextjs/server";
import type { User } from "@clerk/nextjs/server";

export interface UserData {
  id: string;
  firstName: string | null;
  lastName: string | null;
  imageUrl: string;
  fullName: string;
}

export async function GET(req: NextRequest) {
  try {
    const { userId: currentUserId } = await auth();
    const { searchParams } = new URL(req.url);
    const userIds = searchParams.get("userIds")?.split(",");

    // Check if user is authenticated
    if (!currentUserId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }

    // Validate userIds parameter
    if (!userIds?.length) {
      return NextResponse.json(
        { error: "Bad request: userIds parameter is required" },
        { status: 400 }
      );
    }

    // Initialize Clerk client and fetch users
    const client = await clerkClient();
    const { data: users } = await client.users.getUserList({
      userId: userIds,
    });

    // Map users to simplified data structure
    const userData: UserData[] = users.map((user: User) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      imageUrl: user.imageUrl,
      fullName:
        user.firstName && user.lastName
          ? `${user.firstName} ${user.lastName}`
          : user.firstName || user.lastName || "Anonymous User",
    }));

    return NextResponse.json({ users: userData }, { status: 200 });
  } catch (error) {
    console.error("Error fetching user data:", error);
    return NextResponse.json(
      { error: "Failed to fetch user data" },
      { status: 500 }
    );
  }
}
