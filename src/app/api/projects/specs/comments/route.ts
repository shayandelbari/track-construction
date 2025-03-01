import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import dbConnect from '@/lib/db';
import { SpecComment } from '@/lib/models';
import { 
  hasPermission, 
  Permission, 
  getPermissionError 
} from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get all comments for a spec or a specific comment
export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const specId = searchParams.get('specId');
    const commentId = searchParams.get('commentId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!projectId || !specId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and Spec ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has VIEW_PROJECT permission
    const canView = await hasPermission(projectId, userId, Permission.VIEW_PROJECT);
    
    if (!canView) {
      return NextResponse.json(
        { error: getPermissionError(Permission.VIEW_PROJECT) },
        { status: 403 }
      );
    }

    // If commentId is provided, get specific comment
    if (commentId) {
      if (!isValidObjectId(commentId)) {
        return NextResponse.json(
          { error: 'Bad request: Invalid comment ID' },
          { status: 400 }
        );
      }

      const comment = await SpecComment.findOne({ 
        _id: commentId,
        specId,
        projectId
      });
      
      if (!comment) {
        return NextResponse.json(
          { error: 'Not found: Comment does not exist' },
          { status: 404 }
        );
      }

      return NextResponse.json({ comment }, { status: 200 });
    }
    
    // Get all comments for the spec
    const comments = await SpecComment.find({ 
      specId,
      projectId 
    }).sort({ createdAt: -1 });
    
    return NextResponse.json({ 
      comments,
      permissions: {
        canComment: await hasPermission(projectId, userId, Permission.ADD_COMMENT),
        canDelete: await hasPermission(projectId, userId, Permission.DELETE_COMMENT)
      }
    }, { status: 200 });
  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json(
      { error: 'Failed to fetch comments' },
      { status: 500 }
    );
  }
}

// Add a new comment
export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const specId = searchParams.get('specId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!projectId || !specId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID and Spec ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(specId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has ADD_COMMENT permission
    const canComment = await hasPermission(projectId, userId, Permission.ADD_COMMENT);
    
    if (!canComment) {
      return NextResponse.json(
        { error: getPermissionError(Permission.ADD_COMMENT) },
        { status: 403 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { content } = body;
    
    // Validate content
    if (!content) {
      return NextResponse.json(
        { error: 'Bad request: Comment content is required' },
        { status: 400 }
      );
    }
    
    // Create comment
    const comment = await SpecComment.create({
      projectId,
      specId,
      content,
      authorId: userId,
      createdAt: new Date()
    });
    
    return NextResponse.json({ comment }, { status: 201 });
  } catch (error) {
    console.error('Error creating comment:', error);
    return NextResponse.json(
      { error: 'Failed to create comment' },
      { status: 500 }
    );
  }
}

// Delete a comment
export async function DELETE(req: NextRequest) {
  try {
    const { userId } = await auth();
    const { searchParams } = new URL(req.url);
    const projectId = searchParams.get('projectId');
    const specId = searchParams.get('specId');
    const commentId = searchParams.get('commentId');
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    // Validate required IDs
    if (!projectId || !specId || !commentId) {
      return NextResponse.json(
        { error: 'Bad request: Project ID, Spec ID, and Comment ID are required' },
        { status: 400 }
      );
    }

    // Validate ID formats
    if (!isValidObjectId(projectId) || !isValidObjectId(specId) || !isValidObjectId(commentId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID format' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Check if user has DELETE_COMMENT permission
    const canDelete = await hasPermission(projectId, userId, Permission.DELETE_COMMENT);
    
    if (!canDelete) {
      return NextResponse.json(
        { error: getPermissionError(Permission.DELETE_COMMENT) },
        { status: 403 }
      );
    }
    
    // Delete comment
    const deletedComment = await SpecComment.findOneAndDelete({ 
      _id: commentId,
      specId,
      projectId
    });
    
    if (!deletedComment) {
      return NextResponse.json(
        { error: 'Not found: Comment does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { message: 'Comment deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting comment:', error);
    return NextResponse.json(
      { error: 'Failed to delete comment' },
      { status: 500 }
    );
  }
} 