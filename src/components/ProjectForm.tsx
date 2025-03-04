import { useState } from 'react';
import { Label, TextInput, Textarea } from 'flowbite-react';
import { IProject } from '@/types/api-types';

interface ProjectFormProps {
  initialData?: Partial<IProject>;
  onSubmit: (data: { name: string; summary: string }) => void;
}

export default function ProjectForm({ initialData, onSubmit }: Readonly<ProjectFormProps>) {
  const [formData, setFormData] = useState({
    name: initialData?.name ?? '',
    summary: initialData?.summary ?? ''
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form id="projectForm" className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <Label htmlFor="name" value="Project Name" />
        <TextInput
          id="name"
          name="name"
          placeholder="Enter project name"
          required
          value={formData.name}
          onChange={handleInputChange}
        />
      </div>
      <div>
        <Label htmlFor="summary" value="Summary" />
        <Textarea
          id="summary"
          name="summary"
          placeholder="Brief description of the project"
          required
          rows={4}
          value={formData.summary}
          onChange={handleInputChange}
        />
      </div>
    </form>
  );
} 