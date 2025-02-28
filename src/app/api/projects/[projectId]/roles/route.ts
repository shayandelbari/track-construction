import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { UserProjectRole } from '@/lib/models';
import { isProjectOwner } from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all roles for a project
export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate project ID
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user is the project owner
    const isOwner = await isProjectOwner(projectId, userId);
    
    if (!isOwner) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can view user roles' },
        { status: 403 }
      );
    }
    
    // Get all roles for the project
    const roles = await UserProjectRole.find({ projectId });
    
    return NextResponse.json({ roles }, { status: 200 });
  } catch (error) {
    console.error('Error fetching project roles:', error);
    return NextResponse.json(
      { error: 'Failed to fetch project roles' },
      { status: 500 }
    );
  }
}

// Add a user to a project with a specific role
export async function POST(
  req: NextRequest,
  { params }: { params: { projectId: string } }
) {
  try {
    const { userId: currentUserId } = auth();
    const { projectId } = params;
    
    // Check if user is authenticated
    if (!currentUserId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate project ID
    if (!isValidObjectId(projectId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid project ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user is the project owner
    const isOwner = await isProjectOwner(projectId, currentUserId);
    
    if (!isOwner) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can add users to a project' },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { userId, role } = body;
    
    // Validate required fields
    if (!userId || !role) {
      return NextResponse.json(
        { error: 'Bad request: Missing required fields' },
        { status: 400 }
      );
    }
    
    // Validate role
    const validRoles = ['owner', 'editor', 'viewer'];
    if (!validRoles.includes(role)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid role' },
        { status: 400 }
      );
    }
    
    // Check if user already has a role in this project
    const existingRole = await UserProjectRole.findOne({
      projectId,
      userId
    });
    
    if (existingRole) {
      return NextResponse.json(
        { error: 'Conflict: User already has a role in this project' },
        { status: 409 }
      );
    }
    
    // Create user role
    const userRole = await UserProjectRole.create({
      projectId,
      userId,
      role
    });
    
    return NextResponse.json({ role: userRole }, { status: 201 });
  } catch (error) {
    console.error('Error adding user to project:', error);
    return NextResponse.json(
      { error: 'Failed to add user to project' },
      { status: 500 }
    );
  }
}