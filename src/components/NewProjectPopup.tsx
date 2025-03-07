import React, { useState } from 'react';
import { Modal, Button, Textarea, Spinner } from 'flowbite-react';
import { useToast } from '@/components/ToastContainer';
import axios from 'axios';

interface NewProjectPopupProps {
    onClose: () => void;
    onProjectCreated: () => void;
}

const NewProjectPopup: React.FC<NewProjectPopupProps> = ({ onClose, onProjectCreated }) => {
    const [userPrompt, setUserPrompt] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const { showSuccessToast, showErrorToast } = useToast();

    const MAX_PROMPT_LENGTH = 2000; // Reasonable limit for AI context

    const validatePrompt = (prompt: string): string | null => {
        const trimmedPrompt = prompt.trim();
        if (!trimmedPrompt) {
            return 'Please enter a construction project prompt';
        }
        if (trimmedPrompt.length < 50) {
            return 'Please provide more details about your construction project (minimum 50 characters)';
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
            const response = await axios.post('/api/projects/handle-prompt', { 
                prompt: userPrompt.trim() 
            });
            
            if (response.data.error) {
                throw new Error(response.data.error);
            }

            showSuccessToast('Project created successfully!');
            onProjectCreated();
            onClose();
        } catch (error: any) {
            console.error('Error sending prompt to API:', error);
            const errorMessage = error.response?.data?.error ?? 
                               error.message ?? 
                               'Failed to create project. Please try again.';
            showErrorToast(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    const remainingChars = MAX_PROMPT_LENGTH - userPrompt.length;

    return (
        <Modal show={true} onClose={onClose} size="xl">
            <Modal.Header>Create New Construction Project</Modal.Header>
            <Modal.Body>
                <div className="space-y-4">
                    <div>
                        <h3 className="text-sm font-medium text-gray-900 dark:text-white mb-2">Project Prompt</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            Describe your construction project in detail. Include information about the type of construction, materials, timeline, special requirements, and any specific features or challenges.
                        </p>
                    </div>
                    <form onSubmit={handleSubmit}>
                        <div className="space-y-2">
                            <Textarea
                                value={userPrompt}
                                onChange={(e) => setUserPrompt(e.target.value)}
                                placeholder="Example: Build a two-story residential house with 3 bedrooms and 2 bathrooms. The construction should use sustainable materials, include solar panel installation, and meet local energy efficiency standards. Special features include a basement foundation, open-concept living area, and smart home integration. Timeline expected to be 6 months with particular attention to weatherproofing due to local climate conditions..."
                                required
                                disabled={isSubmitting}
                                rows={12}
                                className="font-mono text-sm leading-relaxed"
                                helperText={`${remainingChars} characters remaining`}
                            />
                            <div className="text-xs text-gray-500 dark:text-gray-400 text-right">
                                {userPrompt.length} / {MAX_PROMPT_LENGTH} characters
                            </div>
                        </div>
                        <div className="flex justify-end space-x-2 mt-4">
                            <Button 
                                color="gray" 
                                onClick={onClose}
                                disabled={isSubmitting}
                            >
                                Cancel
                            </Button>
                            <Button 
                                type="submit" 
                                color="blue"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? (
                                    <>
                                        <Spinner size="sm" className="mr-2" />
                                        Creating Project...
                                    </>
                                ) : 'Create Project'}
                            </Button>
                        </div>
                    </form>
                </div>
            </Modal.Body>
        </Modal>
    );
};

export default NewProjectPopup; 