import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { generateProject, generateProjectSpecs } from '@/lib/openai';
import { projectsApi, specsApi } from '@/lib/api';

export async function POST(request: Request) {
    try {
        const { userId, getToken } = await auth();
        if (!userId) {
            return NextResponse.json(
                { error: 'Unauthorized: Authentication required' },
                { status: 401 }
            );
        }

        const { prompt } = await request.json();
        if (!prompt) {
            return NextResponse.json(
                { error: 'Please provide a project description' },
                { status: 400 }
            );
        }

        // Basic input validation
        if (prompt.length < 10) {
            return NextResponse.json(
                { error: 'Project description must be at least 10 characters long' },
                { status: 400 }
            );
        }

        if (prompt.length > 1000) {
            return NextResponse.json(
                { error: 'Project description must not exceed 1000 characters' },
                { status: 400 }
            );
        }

        // Get the session token
        const token = await getToken();
        if (!token) {
            return NextResponse.json(
                { error: 'Failed to get authentication token' },
                { status: 401 }
            );
        }

        // Generate project details
        let projectDetails;
        try {
            projectDetails = await generateProject(prompt);
            if (!projectDetails?.projectName || !projectDetails?.summary) {
                throw new Error('Invalid project details generated');
            }
        } catch (error: any) {
            console.error('Error generating project details:', error);
            return NextResponse.json(
                { error: error.message || 'Failed to generate project details. Please try again.' },
                { status: 500 }
            );
        }
        
        // Create the project using the API client
        let project;
        try {
            project = await projectsApi.createProject(
                projectDetails.projectName,
                projectDetails.summary,
                token
            );
        } catch (error: any) {
            console.error('Error creating project:', error);
            return NextResponse.json(
                { error: error.message || 'Failed to create project. Please try again.' },
                { status: 500 }
            );
        }

        // Generate specifications
        let specsResponse;
        try {
            specsResponse = await generateProjectSpecs(prompt);
            if (!specsResponse?.specs?.length) {
                throw new Error('No specifications generated');
            }
        } catch (error: any) {
            console.error('Error generating specifications:', error);
            return NextResponse.json(
                { error: error.message || 'Failed to generate specifications. Please try again.' },
                { status: 500 }
            );
        }

        // Create all specifications using the API client
        let specs;
        try {
            specs = await Promise.all(
                specsResponse.specs.map(spec => 
                    specsApi.createSpec(
                        project._id,
                        {
                            name: spec.name,
                            tag: spec.tag,
                            location: spec.location,
                            status: spec.status,
                            dueDate: new Date(spec.dueDate),
                            description: spec.decision || '',
                            insights: spec.insights
                        },
                        token
                    )
                )
            );
        } catch (error: any) {
            console.error('Error creating specifications:', error);
            return NextResponse.json(
                { error: error.message || 'Failed to create specifications. Please try again.' },
                { status: 500 }
            );
        }

        return NextResponse.json({ 
            project,
            specs
        });
    } catch (error: any) {
        console.error('Unexpected error processing prompt:', error);
        return NextResponse.json(
            { error: error.message || 'An unexpected error occurred. Please try again.' },
            { status: 500 }
        );
    }
} 