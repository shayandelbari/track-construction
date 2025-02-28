import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs';
import dbConnect from '@/lib/db';
import { ProjectSpec } from '@/lib/models';
import { hasProjectAccess, hasProjectRole } from '@/lib/permissions';
import { isValidObjectId } from 'mongoose';

// Get a specific spec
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
    
    // Get the spec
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
    
    return NextResponse.json({ spec }, { status: 200 });
  } catch (error) {
    console.error('Error fetching spec:', error);
    return NextResponse.json(
      { error: 'Failed to fetch spec' },
      { status: 500 }
    );
  }
}

// Update a spec
export async function PUT(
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
    
    // Check if user has edit access to the project (owner or editor)
    const canEdit = await hasProjectRole(projectId, userId, 'editor') || 
                    await hasProjectRole(projectId, userId, 'owner');
    
    if (!canEdit) {
      return NextResponse.json(
        { error: 'Forbidden: You do not have permission to update specs' },
        { status: 403 }
      );
    }
    
    // Check if spec exists
    const existingSpec = await ProjectSpec.findOne({
      _id: specId,
      projectId
    });
    
    if (!existingSpec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const body = await req.json();
    const { name, tag, location, status, dueDate, description, insights } = body;
    
    // Create update object with only provided fields
    const updateData: any = { updatedAt: new Date() };
    if (name !== undefined) updateData.name = name;
    if (tag !== undefined) updateData.tag = tag;
    if (location !== undefined) updateData.location = location;
    if (status !== undefined) updateData.status = status;
    if (dueDate !== undefined) updateData.dueDate = new Date(dueDate);
    if (description !== undefined) updateData.description = description;
    if (insights !== undefined) updateData.insights = insights;
    
    // Update spec
    const updatedSpec = await ProjectSpec.findByIdAndUpdate(
      specId,
      updateData,
      { new: true }
    );
    
    return NextResponse.json({ spec: updatedSpec }, { status: 200 });
  } catch (error) {
    console.error('Error updating spec:', error);
    return NextResponse.json(
      { error: 'Failed to update spec' },
      { status: 500 }
    );
  }
}

// Delete a spec
export async function DELETE(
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
    
    // Check if user has owner access to the project
    const isOwner = await hasProjectRole(projectId, userId, 'owner');
    
    if (!isOwner) {
      return NextResponse.json(
        { error: 'Forbidden: Only project owners can delete specs' },
        { status: 403 }
      );
    }
    
    // Delete the spec
    const deletedSpec = await ProjectSpec.findOneAndDelete({
      _id: specId,
      projectId
    });
    
    if (!deletedSpec) {
      return NextResponse.json(
        { error: 'Not found: Spec does not exist' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(
      { message: 'Spec deleted successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting spec:', error);
    return NextResponse.json(
      { error: 'Failed to delete spec' },
      { status: 500 }
    );
  }
}