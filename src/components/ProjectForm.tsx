import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { IProject } from "@/types/api-types";

interface ProjectFormProps {
  readonly initialData?: Partial<IProject>;
  readonly onSubmit: (data: { name: string; summary: string }) => void;
}

export default function ProjectForm({
  initialData,
  onSubmit,
}: Readonly<ProjectFormProps>) {
  const [formData, setFormData] = useState({
    name: initialData?.name ?? "",
    summary: initialData?.summary ?? "",
  });

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit(formData);
  };

  return (
    <form id="projectForm" className="space-y-4" onSubmit={handleSubmit}>
      <div>
        <Label htmlFor="name">Project Name</Label>
        <Input
          id="name"
          name="name"
          placeholder="Give your project a clear, descriptive name"
          required
          value={formData.name}
          onChange={handleInputChange}
        />
      </div>
      <div>
        <Label htmlFor="summary">Project Summary</Label>
        <div className="mb-2 text-sm text-muted-foreground">
          Provide a detailed description of your project
        </div>
        <Textarea
          id="summary"
          name="summary"
          placeholder="Example: Track construction of a new residential complex on Main Street, including foundation work, structural framing, electrical installations, and interior finishing. Project involves coordination between contractors, regular progress updates, and compliance with local building codes..."
          required
          className="font-mono text-sm leading-relaxed"
          value={formData.summary}
          onChange={handleInputChange}
        />
      </div>
    </form>
  );
}
