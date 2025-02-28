import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { ProjectFile } from '@/lib/models';
import { hasProjectAccess, hasProjectRole } from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get a specific file
export async function GET(
  req: NextRequest,
  { params }: { params: { projectId: string; fileId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId, fileId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate IDs
    if (!isValidObjectId(projectId) || !isValidObjectId(fileId)) {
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
    
    // Get the file
    const file = await ProjectFile.findOne({
      _id: fileId,
      projectId
    });
    
    if (!file) {
      return NextResponse.json(
        { error: 'Not found: File does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ file }, { status: 200 });
  } catch (error) {
    console.error('Error fetching file:', error);
    return NextResponse.json(
      { error: 'Failed to fetch file' },
      { status: 500 }
    );
  }
}

// Delete a file
export async function DELETE(
  req: NextRequest,
  { params }: { params: { projectId: string; fileId: string } }
) {
  try {
    const { userId } = auth();
    const { projectId, fileId } = params;
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }
    
    // Validate IDs
    if (!isValidObjectId(projectId) || !isValidObjectId(fileId)) {
      return NextResponse.json(
        { error: 'Bad request: Invalid ID' },
        { status: 400 }
      );
    }
    
    // Connect to database
    await dbConnect();
    
    // Get the file
    const file = await ProjectFile.findOne({
      _id: fileId,
      projectId
    });
    
    if (!file) {
      return NextResponse.json(
        { error: 'Not found: File does not exist' },
        { status: 404 }
      );
    }
    
    // Check if user has permission to delete the file
    // Only the user who uploaded the file or a project owner can delete it
    const isOwner = await hasProjectRole(projectId, userId, 'owner');
    const isUploader = file.uploadedBy === userId;
    
    if (!isOwner && !isUploader) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to delete this file' },
        { status: 403 }
      );
    }
    
    // In a real implementation, you would delete the file from storage service
    
    // Delete the file record
    await ProjectFile.findByIdAndDelete(fileId);
    
    return NextResponse.json(
      { message: 'File deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file' },
      { status: 500 }
    );
  }
}