import { NextRequest, NextResponse } from 'next/server';
import { auth, clerkClient, User, EmailAddress } from '@clerk/nextjs/server';

export async function GET(req: NextRequest) {
  try {
    const { userId } = await auth();
    
    // Check if user is authenticated
    if (!userId) {
      return NextResponse.json(
        { error: 'Unauthorized: Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const query = searchParams.get('query');

    if (!query) {
      return NextResponse.json(
        { error: 'Bad request: Search query is required' },
        { status: 400 }
      );
    }

    // Initialize the Clerk client
    const client = await clerkClient();
    const response = await client.users.getUserList({
      query: query,
      limit: 5
    });

    // Format the users data from the paginated response
    const formattedUsers = response.data.map((user: User) => ({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      imageUrl: user.imageUrl,
      emailAddresses: user.emailAddresses.map((email: EmailAddress) => ({ emailAddress: email.emailAddress })),
      username: user.username
    }));

    return NextResponse.json({ users: formattedUsers });
  } catch (error) {
    console.error('Error searching users:', error);
    return NextResponse.json(
      { error: 'Failed to search users' },
      { status: 500 }
    );
  }
} 