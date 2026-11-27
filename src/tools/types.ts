export type JsonSchema = Record<string, unknown>;

export interface InputSchema extends Record<string, unknown> {
  type: 'object';
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties: boolean;
}

export interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: InputSchema;
  outputSchema?: InputSchema;
}
