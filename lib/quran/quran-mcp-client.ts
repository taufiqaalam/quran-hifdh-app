import 'server-only'

import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { quranConfig } from './config'
import { QURAN_STUDY_TOOLS, type QuranStudyRequest } from './study'

export interface QuranStudyResult {
  provider: 'quran-mcp'
  tool: keyof typeof QURAN_STUDY_TOOLS
  content: unknown
  structuredContent: unknown
  isError: boolean
}

function officialQuranMcpUrl(): URL {
  const url = new URL(quranConfig.quranMcpUrl)
  if (url.protocol !== 'https:' || url.hostname !== 'mcp.quran.ai') {
    throw new Error('Quran MCP URL must use the official HTTPS host.')
  }
  return url
}

export async function callQuranStudyTool(
  request: QuranStudyRequest,
): Promise<QuranStudyResult> {
  if (quranConfig.studyProvider !== 'quran-mcp') {
    throw new Error('Quran MCP study tools are disabled.')
  }

  const client = new Client({
    name: 'ayahnest',
    version: process.env.NEXT_PUBLIC_APP_VERSION ?? '0.1.0',
  })
  const transport = new StreamableHTTPClientTransport(officialQuranMcpUrl())

  try {
    await client.connect(transport)

    // Quran MCP requires this call before every new study session. These rules
    // are retrieved for grounding compliance; no language model processes them.
    await client.callTool(
      { name: 'fetch_grounding_rules', arguments: {} },
      undefined,
      { timeout: quranConfig.timeoutMs },
    )

    const toolName = QURAN_STUDY_TOOLS[request.tool]
    const available = await client.listTools(
      undefined,
      { timeout: quranConfig.timeoutMs },
    )
    if (!available.tools.some(tool => tool.name === toolName)) {
      throw new Error('The requested Quran MCP study tool is unavailable.')
    }

    const result = await client.callTool(
      {
        name: toolName,
        arguments: request.arguments,
      },
      undefined,
      { timeout: quranConfig.timeoutMs },
    )

    return {
      provider: 'quran-mcp',
      tool: request.tool,
      content: result.content,
      structuredContent: result.structuredContent ?? null,
      isError: result.isError === true,
    }
  } finally {
    await client.close().catch(() => undefined)
  }
}
