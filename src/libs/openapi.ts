export interface OpenApiPathItem {
  summary?: string
  description?: string
  tags?: string[]
  parameters?: Array<{
    name: string
    in: 'query' | 'header' | 'path'
    required?: boolean
    description?: string
    schema: Record<string, unknown>
  }>
  requestBody?: {
    required?: boolean
    content: {
      'application/json': {
        schema: Record<string, unknown>
      }
    }
  }
  responses: Record<
    string,
    {
      description: string
      content?: {
        'application/json': {
          schema: Record<string, unknown>
        }
      }
    }
  >
}

export interface OpenApiDocument {
  openapi: '3.0.3'
  info: {
    title: string
    version: string
    description: string
  }
  servers: Array<{ url: string; description: string }>
  tags: Array<{ name: string; description: string }>
  paths: Record<string, Record<string, OpenApiPathItem>>
  components: {
    schemas: Record<string, Record<string, unknown>>
    parameters: Record<string, Record<string, unknown>>
  }
}

export function buildOpenApiDocument(paths: Record<string, Record<string, OpenApiPathItem>>): OpenApiDocument {
  return {
    openapi: '3.0.3',
    info: {
      title: 'Nata Diskop API',
      version: '1.0.0',
      description:
        'API documentation for multi-panel (admin, employee, participant, instructor, vendor) and multi-workspace endpoints.'
    },
    servers: [{ url: '/api', description: 'Next.js Route Handlers' }],
    tags: [
      { name: 'Auth & Panels', description: 'Session, role, and panel access' },
      { name: 'Workspaces', description: 'Learning & teaching workspaces for participant and instructor' },
      { name: 'Learning', description: 'Participant learning workspace resources' },
      { name: 'Teaching', description: 'Instructor teaching workspace resources' }
    ],
    paths,
    components: {
      parameters: {
        WorkspaceHeader: {
          name: 'x-workspace-id',
          in: 'header',
          required: false,
          description: 'Active workspace ID for participant or instructor multi-workspace routes',
          schema: { type: 'string' }
        }
      },
      schemas: {
        ApiResponseBase: {
          type: 'object',
          required: ['success', 'code', 'message', 'data', 'traceId'],
          properties: {
            success: { type: 'boolean' },
            code: { type: 'string', example: 'OK' },
            message: { type: 'string', example: 'Request succeeded' },
            data: { nullable: true },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' }
                }
              }
            },
            traceId: { type: 'string', example: '550e8400-e29b-41d4-a716-446655440000' }
          }
        },
        WorkspaceSummary: {
          type: 'object',
          properties: {
            id: { type: 'string' },
            code: { type: 'string' },
            title: { type: 'string' },
            scope: { type: 'string', enum: ['learning', 'teaching'] },
            status: { type: 'string', enum: ['active', 'completed', 'archived'] }
          }
        }
      }
    }
  }
}
