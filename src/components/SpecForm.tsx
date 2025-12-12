import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { specsApi } from "@/lib/api";
import { IProjectSpec } from "@/types/api-types";

interface SpecFormProps {
  readonly projectId: string;
  readonly initialData?: Partial<IProjectSpec>;
  readonly onSubmit: (
    data: Omit<IProjectSpec, "_id" | "projectId" | "createdAt" | "updatedAt">
  ) => void;
  readonly onCancel: () => void;
}

export default function SpecForm({
  projectId,
  initialData,
  onSubmit,
  onCancel,
}: SpecFormProps) {
  const [formData, setFormData] = useState({
    name: initialData?.name ?? "",
    tag: initialData?.tag ?? "",
    location: initialData?.location ?? "",
    status: initialData?.status ?? "pending",
    dueDate: initialData?.dueDate
      ? new Date(initialData.dueDate).toISOString().split("T")[0]
      : "",
    description: initialData?.description ?? "",
    insights: initialData?.insights ?? "",
  });

  const [existingTags, setExistingTags] = useState<string[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);

  // Fetch existing tags from specs
  useEffect(() => {
    async function fetchTags() {
      try {
        const specs = await specsApi.getAll(projectId);
        const tags = [
          ...new Set(
            specs.map((spec: IProjectSpec) => spec.tag).filter(Boolean)
          ),
        ];
        setExistingTags(tags);
      } catch (error) {
        console.error("Error fetching tags:", error);
      }
    }
    fetchTags();
  }, [projectId]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      dueDate: new Date(formData.dueDate),
    });
  };

  const filteredTags = existingTags.filter((tag) =>
    tag.toLowerCase().includes(formData.tag.toLowerCase())
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name">Specification Name</Label>
        <Input
          id="name"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="relative">
        <Label htmlFor="tag">Tag</Label>
        <Input
          id="tag"
          name="tag"
          value={formData.tag}
          onChange={handleInputChange}
          onFocus={() => setShowSuggestions(true)}
          onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
          placeholder="Enter or select a tag"
          required
        />
        {showSuggestions && filteredTags.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
            <ul className="py-1">
              {filteredTags.map((tag: string) => (
                <li
                  key={tag}
                  className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                  onClick={() => {
                    setFormData((prev) => ({ ...prev, tag }));
                    setShowSuggestions(false);
                  }}
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="location">Location</Label>
        <Input
          id="location"
          name="location"
          value={formData.location}
          onChange={handleInputChange}
          required
        />
      </div>

      <div>
        <Label htmlFor="status">Status</Label>
        <Select
          value={formData.status}
          onValueChange={(value) => setFormData((prev) => ({ ...prev, status: value }))}
          required
        >
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in_progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
            <SelectItem value="blocked">Blocked</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="dueDate">Due Date (Optional)</Label>
        <Input
          id="dueDate"
          name="dueDate"
          type="date"
          value={formData.dueDate}
          onChange={handleInputChange}
        />
      </div>

      <div>
        <Label htmlFor="description">Description (Optional)</Label>
        <Textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
        />
      </div>

      <div>
        <Label htmlFor="insights">Insights</Label>
        <Textarea
          id="insights"
          name="insights"
          value={formData.insights}
          onChange={handleInputChange}
          disabled
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">
          {initialData ? "Update Specification" : "Create Specification"}
        </Button>
      </div>
    </form>
  );
}
