import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Loader2 } from "lucide-react";
import { useToast } from "@/components/ToastContainer";
import axios from "axios";

interface NewProjectPopupProps {
  onClose: () => void;
  onProjectCreated: () => void;
}

const NewProjectPopup: React.FC<NewProjectPopupProps> = ({
  onClose,
  onProjectCreated,
}) => {
  const [userPrompt, setUserPrompt] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { showSuccessToast, showErrorToast } = useToast();

  const MAX_PROMPT_LENGTH = 2000; // Reasonable limit for AI context

  const validatePrompt = (prompt: string): string | null => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      return "Please enter a construction project prompt";
    }
    if (trimmedPrompt.length < 50) {
      return "Please provide more details about your construction project (minimum 50 characters)";
    }
    if (trimmedPrompt.length > MAX_PROMPT_LENGTH) {
      return `Project prompt is too long (maximum ${MAX_PROMPT_LENGTH} characters)`;
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate prompt
    const validationError = validatePrompt(userPrompt);
    if (validationError) {
      showErrorToast(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      // Send the prompt to the backend API
      const response = await axios.post("/api/projects/handle-prompt", {
        prompt: userPrompt.trim(),
      });

      if (response.data.error) {
        throw new Error(response.data.error);
      }

      showSuccessToast("Project created successfully!");
      onProjectCreated();
      onClose();
    } catch (error: unknown) {
      console.error("Error sending prompt to API:", error);
      const errorMessage =
        axios.isAxiosError(error) && error.response?.data?.error
          ? error.response.data.error
          : error instanceof Error
          ? error.message
          : "Failed to create project. Please try again.";
      showErrorToast(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const remainingChars = MAX_PROMPT_LENGTH - userPrompt.length;

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Create New Construction Project</DialogTitle>
          <DialogDescription>
            Describe your construction project in detail. Include information
            about the type of construction, materials, timeline, special
            requirements, and any specific features or challenges.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="space-y-4">
            <Textarea
              value={userPrompt}
              onChange={(e) => setUserPrompt(e.target.value)}
              placeholder="Example: Build a two-story residential house with 3 bedrooms and 2 bathrooms. The construction should use sustainable materials, include solar panel installation, and meet local energy efficiency standards. Special features include a basement foundation, open-concept living area, and smart home integration. Timeline expected to be 6 months with particular attention to weatherproofing due to local climate conditions..."
              required
              disabled={isSubmitting}
              className="font-mono text-sm leading-relaxed min-h-[300px]"
            />
            <div className="text-xs text-muted-foreground text-right">
              {userPrompt.length} / {MAX_PROMPT_LENGTH} characters
            </div>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating Project...
                </>
              ) : (
                "Create Project"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default NewProjectPopup;
