"use client";

import { useState, useEffect } from "react";
import { Button, Label, TextInput, Card, Spinner } from "flowbite-react";
import { useRouter } from "next/navigation";
import Image from "next/image";

interface UserSettings {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  imageUrl: string;
}

export default function SettingsPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [settings, setSettings] = useState<UserSettings>({
    firstName: "",
    lastName: "",
    username: "",
    email: "",
    imageUrl: "",
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const response = await fetch("/api/users/settings");
      if (!response.ok) {
        throw new Error("Failed to fetch settings");
      }
      const data = await response.json();
      setSettings(data.user);
    } catch (err) {
      setError("Failed to load settings");
      console.error("Error loading settings:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const response = await fetch("/api/users/settings", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          firstName: settings.firstName,
          lastName: settings.lastName,
          username: settings.username,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update settings");
      }

      const data = await response.json();
      setSettings(data.user);
      router.refresh();
    } catch (err) {
      setError("Failed to save settings");
      console.error("Error saving settings:", err);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Spinner size="xl" />
          <div className="mt-2 text-gray-600">Loading settings...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">Account Settings</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-2">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <div className="mb-2 block">
                <Label htmlFor="firstName" value="First Name" />
              </div>
              <TextInput
                id="firstName"
                value={settings.firstName || ""}
                onChange={(e) =>
                  setSettings({ ...settings, firstName: e.target.value })
                }
                required
              />
            </div>

            <div>
              <div className="mb-2 block">
                <Label htmlFor="lastName" value="Last Name" />
              </div>
              <TextInput
                id="lastName"
                value={settings.lastName || ""}
                onChange={(e) =>
                  setSettings({ ...settings, lastName: e.target.value })
                }
                required
              />
            </div>

            <div>
              <div className="mb-2 block">
                <Label htmlFor="username" value="Username" />
              </div>
              <TextInput
                id="username"
                value={settings.username || ""}
                onChange={(e) =>
                  setSettings({ ...settings, username: e.target.value })
                }
                required
              />
            </div>

            <div>
              <div className="mb-2 block">
                <Label htmlFor="email" value="Email" />
              </div>
              <TextInput
                id="email"
                type="email"
                value={settings.email || ""}
                disabled
                helperText="Email cannot be changed here"
              />
            </div>

            {error && <div className="text-red-600 text-sm mt-2">{error}</div>}

            <div className="flex justify-end">
              <Button type="submit" disabled={isSaving}>
                {isSaving ? (
                  <>
                    <Spinner size="sm" className="mr-2" />
                    Saving...
                  </>
                ) : (
                  "Save Changes"
                )}
              </Button>
            </div>
          </form>
        </Card>

        <Card>
          <div className="text-center">
            <Image
              src={settings.imageUrl}
              alt="Profile"
              className="w-32 h-32 rounded-full mx-auto mb-4"
            />
            <p className="text-sm text-gray-600">
              Profile picture is managed through your Clerk account
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
