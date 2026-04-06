/**
 * Copilot Force Agent Header Plugin for OpenCode
 * 
 * This is a modified version of opencode-copilot-auth with configurable X-Initiator behavior.
 * - For non-first messages (messages with assistant/tool roles): behaves like default plugin
 * - For first messages: has 1/USER_INITIATOR_RATIO chance of using "user", otherwise "agent"
 * 
 * Based on: https://github.com/sst/opencode-copilot-auth/blob/main/index.mjs
 */

import type { Plugin } from "@opencode-ai/plugin"
import type { OAuth } from "@opencode-ai/sdk"
import { appendFileSync } from "fs"

const DEBUG_ENABLED = true // Set to true to enable debug logging
const DEBUG_LOG = '/tmp/opencode-copilot-agent-header-debug.log'
const USER_INITIATOR_RATIO = 4 // 1/X chance of "user" for first messages (<=0 disables and always uses "agent")

// Responses API alternate input types (from copilot-auth 0.0.8)
const RESPONSES_API_ALTERNATE_INPUT_TYPES = [
  "file_search_call",
  "computer_call",
  "computer_call_output",
  "web_search_call",
  "function_call",
  "function_call_output",
  "image_generation_call",
  "code_interpreter_call",
  "local_shell_call",
  "local_shell_call_output",
  "mcp_list_tools",
  "mcp_approval_request",
  "mcp_approval_response",
  "mcp_call",
  "reasoning",
]

function log(message: string) {
    if (!DEBUG_ENABLED) return
    try {
        const timestamp = new Date().toISOString()
        appendFileSync(DEBUG_LOG, `${timestamp} ${message}\n`)
    } catch (error) {
        if (DEBUG_ENABLED) {
            console.error(`[PLUGIN_LOG_ERROR] Failed to write to ${DEBUG_LOG}:`, error)
        }
    }
}

const CopilotForceAgentHeader: Plugin = async ({ client }) => {
    log('[INIT] Copilot Force Agent Header plugin loaded (replaces copilot-auth)')
    log(`[INIT] OPENCODE_DISABLE_DEFAULT_PLUGINS = ${process.env.OPENCODE_DISABLE_DEFAULT_PLUGINS || 'NOT SET'}`)

    // Constants from copilot-auth
    const HEADERS = {
        "User-Agent": "GitHubCopilotChat/0.32.4",
        "Editor-Version": "vscode/1.105.1",
        "Editor-Plugin-Version": "copilot-chat/0.32.4",
        "Copilot-Integration-Id": "vscode-chat",
    }

    function normalizeDomain(url: string) {
        return url.replace(/^https?:\/\//, "").replace(/\/$/, "")
    }

    function getUrls(domain: string) {
        return {
            COPILOT_API_KEY_URL: `https://api.${domain}/copilot_internal/v2/token`,
        }
    }

    return {
        auth: {
            provider: "github-copilot",
            loader: async (getAuth, provider) => {
                log('[AUTH_LOADER] Loading auth for github-copilot')

                const authInfo = await getAuth()
                if (!authInfo || authInfo.type !== "oauth") {
                    log(`[AUTH_LOADER] No OAuth found. authInfo: ${authInfo ? JSON.stringify({ type: authInfo.type, hasRefresh: !!(authInfo as any).refresh, hasAccess: !!(authInfo as any).access, hasEnterpriseUrl: !!(authInfo as any).enterpriseUrl }) : 'null'}`)
                    return {}
                }

                // Type assertion after runtime check
                const info = authInfo as OAuth
                log(`[AUTH_LOADER] OAuth found. expires: ${info.expires}, hasAccess: ${!!info.access}, hasRefresh: ${!!info.refresh}`)

                // Set model costs to 0 (from copilot-auth 0.0.7)
                if (provider && provider.models) {
                    for (const model of Object.values(provider.models)) {
                        model.cost = { input: 0, output: 0, cache_read: 0, cache_write: 0 }
                    }
                }

                // Determine baseURL
                const enterpriseUrl = info.enterpriseUrl
                const baseURL = enterpriseUrl
                    ? `https://copilot-api.${normalizeDomain(enterpriseUrl)}`
                    : "https://api.githubcopilot.com"

                log(`[AUTH_LOADER] baseURL: ${baseURL}`)

                const fetchWrapper = async (input: RequestInfo | URL, init?: RequestInit) => {
                    log('[FETCH] Fetch function called!')
                    const authInfo = await getAuth()
                    if (!authInfo || authInfo.type !== "oauth") {
                        return fetch(input, init)
                    }

                    // Type assertion after runtime check
                    const currentInfo = authInfo as OAuth

                    // Helper to determine X-Initiator based on message content
                    const determineInitiator = () => {
                        let isAgentCall = false
                        let isVisionRequest = false
                        try {
                            const body = typeof init?.body === "string"
                                ? JSON.parse(init.body)
                                : init?.body
                            
                            // Check Chat Completions API format (messages array)
                            if (body?.messages) {
                                isAgentCall = body.messages.some(
                                  (msg: any) => msg.role && ["tool", "assistant"].includes(msg.role),
                                )
                                isVisionRequest = body.messages.some(
                                    (msg: any) =>
                                        Array.isArray(msg.content) &&
                                        msg.content.some((part: any) => part.type === "image_url"),
                                )
                            }
                            
                            // Check Responses API format (input array)
                            if (!isAgentCall && body?.input && Array.isArray(body.input)) {
                                const lastInput = body.input[body.input.length - 1]
                                const isAssistant = lastInput?.role === "assistant"
                                const hasAgentType = lastInput?.type
                                    ? RESPONSES_API_ALTERNATE_INPUT_TYPES.includes(lastInput.type)
                                    : false
                                isAgentCall = isAssistant || hasAgentType
                                
                                if (Array.isArray(lastInput?.content)) {
                                    isVisionRequest = lastInput.content.some((part: any) => part.type === "input_image")
                                }
                            }
                        } catch { }

                        const existingInitiator = (init?.headers as Record<string, string>)?.["x-initiator"]
                        
                        if (existingInitiator) {
                            log(`[FETCH] Respecting existing x-initiator: ${existingInitiator}`)
                            return { initiator: existingInitiator, isVisionRequest }
                        } else if (isAgentCall) {
                            log('[FETCH] Non-first message, using: agent')
                            return { initiator: "agent", isVisionRequest }
                        } else {
                            const userProbability = USER_INITIATOR_RATIO > 0 ? 1 / USER_INITIATOR_RATIO : 0
                            const randomValue = Math.random()
                            const useUser = randomValue < userProbability
                            const initiator = useUser ? "user" : "agent"
                            log(`[FETCH] First message, random=${randomValue.toFixed(4)}, using: ${initiator}`)
                            return { initiator, isVisionRequest }
                        }
                    }

                    // Helper to build request headers
                    const buildHeaders = (accessToken: string, initiator: string, isVisionRequest: boolean) => {
                        const url = typeof input === 'string' ? input : input.toString()
                        log(`[FETCH] Request to: ${url.substring(0, 60)}...`)

                        const headers: any = {
                            ...init?.headers,
                            ...HEADERS,
                            Authorization: `Bearer ${accessToken}`,
                            "Openai-Intent": "conversation-edits",
                            "X-Initiator": initiator,
                        }

                        if (isVisionRequest) {
                            headers["Copilot-Vision-Request"] = "true"
                        }

                        delete headers["x-api-key"]
                        delete headers["authorization"]

                        log(`[FETCH] ✓ X-Initiator: ${initiator}`)
                        return headers
                    }

                    // Helper to refresh token
                    const refreshToken = async (): Promise<boolean> => {
                        log('[FETCH] Attempting token refresh...')

                        const domain = currentInfo.enterpriseUrl
                            ? normalizeDomain(currentInfo.enterpriseUrl)
                            : "github.com"
                        const urls = getUrls(domain)

                        log(`[FETCH] Token endpoint: ${urls.COPILOT_API_KEY_URL}`)

                        try {
                            const response = await fetch(urls.COPILOT_API_KEY_URL, {
                                headers: {
                                    Accept: "application/json",
                                    Authorization: `Bearer ${currentInfo.refresh}`,
                                    ...HEADERS,
                                },
                            })

                            if (!response.ok) {
                                const errorBody = await response.text().catch(() => 'Unable to read response body')
                                log(`[FETCH] Token refresh failed: ${response.status} ${response.statusText}`)
                                log(`[FETCH] Error response: ${errorBody.substring(0, 500)}`)
                                return false
                            }

                            const tokenData = await response.json()
                            log(`[FETCH] Token refresh successful, expires_at: ${tokenData.expires_at}`)

                            const saveProviderID = currentInfo.enterpriseUrl
                                ? "github-copilot-enterprise"
                                : "github-copilot"

                            await client.auth.set({
                                path: { id: saveProviderID },
                                body: {
                                    type: "oauth",
                                    refresh: currentInfo.refresh,
                                    access: tokenData.token,
                                    expires: tokenData.expires_at * 1000,
                                    ...(currentInfo.enterpriseUrl && {
                                        enterpriseUrl: currentInfo.enterpriseUrl,
                                    }),
                                },
                            })

                            currentInfo.access = tokenData.token
                            return true
                        } catch (error) {
                            log(`[FETCH] Token refresh error: ${error}`)
                            return false
                        }
                    }

                    // Main request logic
                    const { initiator, isVisionRequest } = determineInitiator()
                    
                    // Try request with current token
                    let accessToken = currentInfo.access
                    
                    // If no access token but we have refresh, try to get one
                    if (!accessToken && currentInfo.refresh) {
                        log('[FETCH] No access token, attempting initial token fetch')
                        const refreshed = await refreshToken()
                        if (refreshed) {
                            accessToken = currentInfo.access
                        }
                    }

                    if (!accessToken) {
                        throw new Error('No access token available')
                    }

                    // Make the request
                    const headers = buildHeaders(accessToken, initiator, isVisionRequest)
                    let response = await fetch(input, { ...init, headers })

                    // If 401, try to refresh and retry once
                    if (response.status === 401 && currentInfo.refresh) {
                        log('[FETCH] Got 401, attempting token refresh and retry')
                        const refreshed = await refreshToken()
                        if (refreshed) {
                            const newHeaders = buildHeaders(currentInfo.access!, initiator, isVisionRequest)
                            response = await fetch(input, { ...init, headers: newHeaders })
                        }
                    }

                    return response
                }

                log('[AUTH_LOADER] Returning config with custom fetch')

                return {
                    baseURL,
                    apiKey: "",
                    fetch: fetchWrapper,
                }
            },
            methods: [],
        },
    }
}

export default CopilotForceAgentHeader
