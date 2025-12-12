import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { generateProject, generateProjectSpecs } from "@/lib/openai";
import { projectsApi, specsApi } from "@/lib/api";
import { IProjectSpec } from "@/types/api-types";

export const maxDuration = 60; // Set maximum duration to 60 seconds (Vercel Hobby plan limit)
export const dynamic = "force-dynamic"; // Disable static optimization

export async function POST(request: Request) {
  try {
    const { userId, getToken } = await auth();
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized: Authentication required" },
        { status: 401 }
      );
    }

    const { prompt } = await request.json();
    if (!prompt) {
      return NextResponse.json(
        { error: "Please provide a project description" },
        { status: 400 }
      );
    }

    // Basic input validation
    if (prompt.length < 10) {
      return NextResponse.json(
        { error: "Project description must be at least 10 characters long" },
        { status: 400 }
      );
    }

    if (prompt.length > 2000) {
      return NextResponse.json(
        { error: "Project description must not exceed 2000 characters" },
        { status: 400 }
      );
    }

    // Get the session token
    const token = await getToken();
    if (!token) {
      return NextResponse.json(
        { error: "Failed to get authentication token" },
        { status: 401 }
      );
    }

    // Generate project details with timeout
    let projectDetails;
    try {
      const projectPromise = generateProject(prompt);
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(
          () => reject(new Error("Project generation timed out")),
          25000
        )
      );
      projectDetails = await Promise.race([projectPromise, timeoutPromise]);

      if (!projectDetails?.projectName || !projectDetails?.summary) {
        throw new Error("Invalid project details generated");
      }
    } catch (error: unknown) {
      console.error("Error generating project details:", error);
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Failed to generate project details. Please try again.",
        },
        { status: 500 }
      );
    }

    // Create the project using the API client
    let project;
    try {
      project = await projectsApi.create(
        projectDetails.projectName,
        projectDetails.summary,
        token
      );
    } catch (error: unknown) {
      console.error("Error creating project:", error);
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Failed to create project. Please try again.",
        },
        { status: 500 }
      );
    }

    // Generate specifications with timeout
    let specsResponse;
    try {
      const specsPromise = generateProjectSpecs(prompt);
      const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Specs generation timed out")), 25000)
      );
      specsResponse = await Promise.race([specsPromise, timeoutPromise]);

      if (!specsResponse?.specs?.length) {
        throw new Error("No specifications generated");
      }
    } catch {
      // If specs generation fails, we'll still return the project but with an error message
      return NextResponse.json({
        project,
        error: "Failed to generate specifications. You can add them manually.",
        specs: [],
      });
    }

    // Create specifications in parallel with reduced batch size
    const specs: IProjectSpec[] = [];
    try {
      // Process specs in batches of 3
      const batchSize = 3;
      for (let i = 0; i < specsResponse.specs.length; i += batchSize) {
        const batch = specsResponse.specs.slice(i, i + batchSize);
        const batchResults = await Promise.all(
          batch.map((spec) =>
            specsApi
              .create(
                project._id,
                {
                  name: spec.name,
                  tag: spec.tag,
                  location: spec.location,
                  status: spec.status,
                  dueDate: new Date(spec.dueDate),
                  description: spec.decision ?? "",
                  insights: spec.insights,
                },
                token
              )
              .catch((err) => {
                console.error("Error creating spec:", err);
                return null;
              })
          )
        );
        specs.push(
          ...batchResults.filter((spec): spec is IProjectSpec => spec !== null)
        );
      }
    } catch {
      // If some specs failed to create, return what we have with a warning
      return NextResponse.json({
        project,
        specs,
        warning:
          "Some specifications could not be created. You can add them manually.",
      });
    }

    return NextResponse.json({
      project,
      specs,
    });
  } catch (error: unknown) {
    console.error("Unexpected error processing prompt:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred. Please try again.",
      },
      { status: 500 }
    );
  }
}
