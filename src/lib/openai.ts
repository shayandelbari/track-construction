import OpenAI from "openai";
import { PROJECT_PROMPT, SPECS_PROMPT, aiConfig } from "./aiConfig";
import { ChatCompletionMessageParam } from "openai/resources/chat/completions";

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  throw new Error("Please define the GEMINI_API_KEY environment variable");
}

const client = new OpenAI({
  apiKey: GEMINI_API_KEY,
  baseURL: aiConfig.baseUrl,
  defaultHeaders: {
    "Content-Type": "application/json",
  },
});

interface Project {
  projectName: string;
  summary: string;
}

interface SpecsResponse {
  specs: {
    name: string;
    tag: string;
    location: string;
    status: string;
    dueDate: string;
    decision?: string;
    insights: string;
  }[];
}

export const generateProject = async (prompt: string): Promise<Project> => {
  try {
    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: PROJECT_PROMPT },
      { role: "user", content: prompt },
    ];

    const response = await client.chat.completions.create({
      model: aiConfig.model,
      messages,
      temperature: aiConfig.temperature,
      max_tokens: aiConfig.maxTokens,
      response_format: aiConfig.responseFormat,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content in response");
    }

    return JSON.parse(content) as Project;
  } catch (error: unknown) {
    console.error("Error calling Gemini API:", error);
    if (error instanceof Error) {
      throw new Error(error.message);
    } else {
      throw new Error("Failed to generate project");
    }
  }
};

export const generateProjectSpecs = async (
  prompt: string
): Promise<SpecsResponse> => {
  try {
    const messages: ChatCompletionMessageParam[] = [
      { role: "system", content: SPECS_PROMPT },
      { role: "user", content: prompt },
    ];

    const response = await client.chat.completions.create({
      model: aiConfig.model,
      messages,
      temperature: aiConfig.temperature,
      max_tokens: aiConfig.maxTokens,
      response_format: aiConfig.responseFormat,
    });

    const content = response.choices[0].message.content;
    if (!content) {
      throw new Error("No content in response");
    }

    return JSON.parse(content) as SpecsResponse;
  } catch (error: unknown) {
    console.error("Error calling Gemini API:", error);
    throw new Error(
      error instanceof Error
        ? error.message
        : "Failed to generate project specifications"
    );
  }
};
