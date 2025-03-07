import { useState, useEffect } from 'react';
import { Button, Label, TextInput, Textarea, Select } from 'flowbite-react';
import { XMarkIcon, PlusIcon } from '@heroicons/react/24/outline';
import { specsApi } from '@/lib/api';
import { IProjectSpec } from '@/types/api-types';

interface SpecFormProps {
  readonly projectId: string;
  readonly initialData?: Partial<IProjectSpec>;
  readonly onSubmit: (data: Omit<IProjectSpec, '_id' | 'projectId' | 'createdAt' | 'updatedAt'>) => void;
  readonly onCancel: () => void;
}

export default function SpecForm({ projectId, initialData, onSubmit, onCancel }: SpecFormProps) {
  const [formData, setFormData] = useState({
    name: initialData?.name ?? '',
    tag: initialData?.tag ?? '',
    location: initialData?.location ?? '',
    status: initialData?.status ?? 'pending',
    dueDate: initialData?.dueDate ? new Date(initialData.dueDate).toISOString().split('T')[0] : '',
    description: initialData?.description ?? '',
    insights: initialData?.insights ?? ''
  });

  const [existingTags, setExistingTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState(initialData?.tag ?? '');
  const [showTagSuggestions, setShowTagSuggestions] = useState(false);

  // Fetch existing tags from specs
  useEffect(() => {
    async function fetchTags() {
      try {
        const specs = await specsApi.getAll(projectId);
        const tags = [...new Set(specs.map((spec: IProjectSpec) => spec.tag).filter(Boolean))];
        setExistingTags(tags);
      } catch (error) {
        console.error('Error fetching tags:', error);
      }
    }
    fetchTags();
  }, [projectId]);

  // Update tag input when initialData changes
  useEffect(() => {
    if (initialData?.tag) {
      setTagInput(initialData.tag);
      setFormData(prev => ({ ...prev, tag: initialData.tag ?? '' }));
    }
  }, [initialData?.tag]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleTagInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setTagInput(value);
    setFormData(prev => ({ ...prev, tag: value }));
    setShowTagSuggestions(true);
  };

  const handleTagSelect = (tag: string) => {
    setTagInput(tag);
    setFormData(prev => ({ ...prev, tag }));
    setShowTagSuggestions(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      ...formData,
      dueDate: new Date(formData.dueDate)
    });
  };

  const filteredTags = existingTags.filter(tag => 
    tag.toLowerCase().includes(tagInput.toLowerCase())
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="name" value="Specification Name" />
        <TextInput
          id="name"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          required
        />
      </div>

      <div className="relative">
        <Label htmlFor="tag" value="Tag" />
        <div className="flex gap-2">
          <TextInput
            id="tag"
            name="tag"
            value={tagInput}
            onChange={handleTagInputChange}
            onFocus={() => setShowTagSuggestions(true)}
            placeholder="Enter or select a tag"
            required
          />
          <Button
            color="gray"
            size="sm"
            onClick={() => {
              if (tagInput && !existingTags.includes(tagInput)) {
                setExistingTags(prev => [...prev, tagInput]);
                handleTagSelect(tagInput);
              }
            }}
            type="button"
          >
            <PlusIcon className="h-4 w-4" />
          </Button>
        </div>
        {showTagSuggestions && filteredTags.length > 0 && (
          <div className="absolute z-10 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg">
            <ul className="py-1">
              {filteredTags.map(tag => (
                <li
                  key={tag}
                  className="px-4 py-2 hover:bg-gray-100 dark:hover:bg-gray-700 cursor-pointer"
                  onClick={() => handleTagSelect(tag)}
                >
                  {tag}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="location" value="Location" />
        <TextInput
          id="location"
          name="location"
          value={formData.location}
          onChange={handleInputChange}
          required
        />
      </div>

      <div>
        <Label htmlFor="status" value="Status" />
        <Select
          id="status"
          name="status"
          value={formData.status}
          onChange={handleInputChange}
          required
        >
          <option value="pending">Pending</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="blocked">Blocked</option>
        </Select>
      </div>

      <div>
        <Label htmlFor="dueDate" value="Due Date (Optional)" />
        <TextInput
          id="dueDate"
          name="dueDate"
          type="date"
          value={formData.dueDate}
          onChange={handleInputChange}
        />
      </div>

      <div>
        <Label htmlFor="description" value="Description (Optional)" />
        <Textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          rows={4}
        />
      </div>

      <div>
        <Label htmlFor="insights" value="Insights (Optional)" />
        <Textarea
          id="insights"
          name="insights"
          value={formData.insights}
          onChange={handleInputChange}
          rows={3}
        />
      </div>

      <div className="flex justify-end space-x-2">
        <Button color="gray" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" color="blue">
          {initialData ? 'Update Specification' : 'Create Specification'}
        </Button>
      </div>
    </form>
  );
} 