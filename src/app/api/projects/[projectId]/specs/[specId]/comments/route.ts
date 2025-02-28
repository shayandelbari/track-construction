import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { SpecComment, ProjectSpec } from '@/lib/models';
import { hasProjectAccess } from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all comments for a spec
export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string; specId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId, specId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate IDs
    if (!isValidObjectId(projectId) || !isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has access to the project
    const hasAccess = await hasProjectAccess(projectId, userId);
    
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have access to this project' },
        { status: 403 }
      );
    }
    
    // Check if spec exists and belongs to the project
    const spec = await ProjectSpec.findOne({
      _id: specId,
      projectId
    });
    
    if (!spec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Get all comments for the spec
    const comments = await SpecComment.find({ specId }).sort({ createdAt: -1 });
    
    return NextResponse.json({ comments }, { status: 200 });
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// Add a comment to a spec
export async function POST(
  req: NextRequest,
  { params }: { params: { projectId: string; specId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId, specId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate IDs
    if (!isValidObjectId(projectId) || !isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has access to the project
    const hasAccess = await hasProjectAccess(projectId, userId);
    
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have access to this project' },
        { status: 403 }
      );
    }
    
    // Check if spec exists and belongs to the project
    const spec = await ProjectSpec.findOne({
      _id: specId,
      projectId
    });
    
    if (!spec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { content } = body;
    
    // Validate required fields
    if (!content) {
      return NextResponse.json(
        { error: 'Bad request: Comment content is required' },
        { status: 400 }
      );
    }
    
    // Create comment
    const comment = await SpecComment.create({
      specId,
      userId,
      content,
      createdAt: new Date()
    });
    
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Error adding comment:', error);
    return NextResponse.json(
      { error: 'Failed to add comment' },
      { status: 500 }
    );
  }
}