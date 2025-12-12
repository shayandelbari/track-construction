'use client';

import { useEffect } from 'react';
import { SignedIn, SignedOut, SignInButton, SignUpButton, useUser } from '@clerk/nextjs';
import { useRouter } from 'next/navigation';
import { Button } from 'flowbite-react';
import Link from 'next/link';

export default function Home() {
  const { isLoaded, isSignedIn } = useUser();
  const router = useRouter();

  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (isLoaded && isSignedIn) {
      router.push('/dashboard');
    }
  }, [isLoaded, isSignedIn, router]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <div className="max-w-4xl w-full text-center">
        <h1 className="text-4xl font-bold tracking-tight mb-4">
          Track Construction
        </h1>
        <p className="text-xl mb-8">
          Manage construction projects efficiently with real-time tracking and collaboration
        </p>

        <SignedOut>
          <div className="flex flex-col items-center gap-4">
            <p className="mb-4">
              Sign in to access your projects or create a new one
            </p>
            <div className="flex gap-4">
              <SignInButton>
                <Button color="blue">
                  Sign In
                </Button>
              </SignInButton>
              <SignUpButton>
                <Button color="gray">
                  Sign Up
                </Button>
              </SignUpButton>
            </div>
          </div>
        </SignedOut>
        
        <SignedIn>
          <div className="mt-8">
            <Link href="/dashboard">
              <Button color="blue" size="lg">
                Go to Dashboard
              </Button>
            </Link>
          </div>
        </SignedIn>
      </div>
    </main>
  );
}
