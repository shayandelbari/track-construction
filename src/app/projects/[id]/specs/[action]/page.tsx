"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useUser, useAuth } from "@clerk/nextjs";
import { Spinner } from "flowbite-react";
import { ExclamationCircleIcon } from "@heroicons/react/24/outline";
import { specsApi } from "@/lib/api/specs";
import { IProjectSpec } from "@/types/api-types";
import { useToast } from "@/components/ToastContainer";
import { mapApiErrorToToast, ToastType, createToast } from "@/lib/toasts";
import SpecForm from "@/components/SpecForm";

export default function SpecPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [spec, setSpec] = useState<IProjectSpec | null>(null);

  const isEdit = params.action === "edit";
  const projectId = params.id as string;
  const specId = isEdit ? searchParams.get("specId") : undefined;

  useEffect(() => {
    async function fetchSpec() {
      if (isSignedIn && isEdit && specId) {
        try {
          setLoading(true);
          const token = await getToken();
          if (!token) {
            throw new Error("Failed to get authentication token");
          }
          const data = await specsApi.getOne(projectId, specId, token);
          setSpec(data);
        } catch (err: unknown) {
          showToast(mapApiErrorToToast(err));
          console.error("Error fetching spec:", err);
        } finally {
          setLoading(false);
        }
      } else {
        setLoading(false);
      }
    }

    if (isLoaded) {
      fetchSpec();
    }
  }, [isLoaded, isSignedIn, isEdit, projectId, specId, showToast, getToken]);

  const handleSubmit = async (
    formData: Omit<
      IProjectSpec,
      "_id" | "projectId" | "createdAt" | "updatedAt"
    >
  ) => {
    try {
      const token = await getToken();
      if (!token) {
        throw new Error("Failed to get authentication token");
      }

      if (isEdit && spec) {
        await specsApi.update(projectId, spec._id.toString(), formData, token);
        showToast(
          createToast(ToastType.SUCCESS, "Specification updated successfully")
        );
      } else {
        await specsApi.create(projectId, formData, token);
        showToast(
          createToast(ToastType.SUCCESS, "Specification created successfully")
        );
      }

      router.push(`/projects/${projectId}`);
    } catch (err: unknown) {
      showToast(mapApiErrorToToast(err));
      console.error("Error saving spec:", err);
    }
  };

  const handleCancel = () => {
    router.push(`/projects/${projectId}`);
  };

  if (!isLoaded) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="xl" />
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-yellow-50 dark:bg-yellow-900 border border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200 p-4 rounded-lg flex items-center">
          <ExclamationCircleIcon className="h-5 w-5 mr-2" />
          <p>Please sign in to {isEdit ? "edit" : "create"} specifications.</p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <Spinner size="xl" />
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">
        {isEdit ? "Edit Specification" : "Create New Specification"}
      </h1>

      <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow">
        <SpecForm
          projectId={projectId}
          initialData={spec || undefined}
          onSubmit={handleSubmit}
          onCancel={handleCancel}
        />
      </div>
    </div>
  );
}
