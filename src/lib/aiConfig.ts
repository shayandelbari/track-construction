export interface AIConfig {
  model: string;
  baseUrl: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat: {
    type: "json_object";
  };
}

export const aiConfig: AIConfig = {
  model: "gemini-2.0-flash",
  baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai/",
  temperature: 1.0,
  maxTokens: 2000,
  responseFormat: {
    type: "json_object",
  },
};

export const PROJECT_PROMPT = `
The user will provide a project description. Please analyze it and generate a project in JSON format.

EXAMPLE INPUT:
I want to build a modern home with sustainable materials.

EXAMPLE JSON OUTPUT:
{
    "projectName": "Eco-Friendly Modern Home",
    "summary": "A sustainable residential construction project featuring modern design elements and environmentally conscious materials"
}
`;

export const SPECS_PROMPT = `
The user will provide a project description. Please analyze it and generate a list of detailed specifications in JSON format. Each specification should be a concrete construction task or requirement that needs to be completed.

EXAMPLE INPUT:
I want to build a modern home with sustainable materials, focusing on energy efficiency and smart home features.

EXAMPLE JSON OUTPUT:
{
    "specs": [
        {
            "name": "Foundation and Base Structure",
            "tag": "Foundation",
            "location": "Ground Level",
            "status": "Pending",
            "dueDate": "2024-04-15",
            "decision": "Use insulated concrete forms (ICF) for superior thermal performance",
            "insights": "Materials needed: ICF blocks, concrete mix, steel rebar, waterproofing membrane, and insulation panels"
        },
        {
            "name": "Smart Home Infrastructure",
            "tag": "Electrical",
            "location": "Throughout House",
            "status": "Pending",
            "insights": "Required materials: Cat6 ethernet cables, smart switches, motion sensors, and a central control hub. Consider using energy-efficient LED fixtures throughout"
        },
        {
            "name": "Solar Panel Installation",
            "tag": "Renewable Energy",
            "location": "Roof",
            "status": "Pending",
            "dueDate": "2024-04-25",
            "insights": "Materials needed: High-efficiency solar panels, mounting brackets, microinverters, and weatherproof connectors. Ensure roof structure can support the weight"
        }
    ]
}

Each specification must include:
- name: A clear, descriptive title of the construction task
- tag: A category or type of construction work
- location: Specific area or zone where the work needs to be done
- status: Current status (Pending, In Progress, Completed, etc.)
- dueDate: (Optional) When the task should be completed (YYYY-MM-DD format). Only include if a specific timeline is mentioned or can be reasonably inferred.
- decision: (Optional) Specific decisions or requirements mentioned by the user that affect this task
- insights: Detailed list of required materials, tools, and technical considerations for the task

Note: The 'decision' field should only be included if the user has specifically mentioned a decision or requirement that affects this particular task. The 'insights' field should focus on practical construction materials, tools, and technical considerations needed to complete the task. The 'dueDate' field is optional and should only be included if a specific timeline is mentioned or can be reasonably inferred from the project description.
`;
