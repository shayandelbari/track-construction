import React, { useState } from 'react';
import { Modal, Button, Textarea } from 'flowbite-react';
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

    const validatePrompt = (prompt: string): string | null => {
        if (!prompt.trim()) {
            return 'Please enter a project description';
        }
        if (prompt.length < 10) {
            return 'Project description must be at least 10 characters long';
        }
        if (prompt.length > 1000) {
            return 'Project description must not exceed 1000 characters';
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
            const response = await axios.post('/api/projects/handlePrompt', { 
                prompt: userPrompt.trim() 
            });
            
            if (response.data.error) {
                throw new Error(response.data.error);
            }

            showSuccessToast('Project created successfully!');
            onProjectCreated(); // Refresh the projects list
            onClose(); // Close the popup after successful submission
        } catch (error: any) {
            console.error('Error sending prompt to API:', error);
            const errorMessage = error.response?.data?.error || 
                               error.message || 
                               'Failed to create project. Please try again.';
            showErrorToast(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <Modal show={true} onClose={onClose}>
            <Modal.Header>Create New Project</Modal.Header>
            <Modal.Body>
                <form onSubmit={handleSubmit}>
                    <Textarea
                        value={userPrompt}
                        onChange={(e) => setUserPrompt(e.target.value)}
                        placeholder="Enter your project description here..."
                        required
                        disabled={isSubmitting}
                        className="min-h-[150px]"
                    />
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
                            {isSubmitting ? 'Creating...' : 'Create Project'}
                        </Button>
                    </div>
                </form>
            </Modal.Body>
        </Modal>
    );
};

export default NewProjectPopup; 