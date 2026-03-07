---
inclusion: manual
---

# SDK Usage Patterns

Python and TypeScript patterns for Bedrock AgentCore Memory.

## Python SDK

### Setup

```python
import boto3
import time
from typing import Optional, List, Dict, Any

client = boto3.client('bedrock-agentcore-memory', region_name='us-east-1')
```

### Memory Client Wrapper

```python
class MemoryClient:
    def __init__(self, memory_id: str, region: str = "us-east-1"):
        self.memory_id = memory_id
        self.client = boto3.client('bedrock-agentcore-memory', region_name=region)
    
    # Short-term memory
    def store_message(self, actor_id: str, session_id: str, role: str, content: str) -> str:
        """Store a conversation message."""
        response = self.client.create_event(
            memoryId=self.memory_id,
            actorId=actor_id,
            sessionId=session_id,
            eventTimestamp=int(time.time() * 1000),
            payload=[{
                "conversational": {
                    "content": {"text": content},
                    "role": role  # USER, ASSISTANT, TOOL, SYSTEM
                }
            }]
        )
        return response['eventId']
    
    def get_conversation(self, actor_id: str, session_id: str, limit: int = 20) -> List[Dict]:
        """Get recent conversation history."""
        response = self.client.list_events(
            memoryId=self.memory_id,
            actorId=actor_id,
            sessionId=session_id,
            maxResults=limit
        )
        
        messages = []
        for event in response.get('events', []):
            conv = event['payload'][0].get('conversational')
            if conv:
                messages.append({
                    "role": conv['role'].lower(),
                    "content": conv['content']['text'],
                    "timestamp": event['eventTimestamp']
                })
        return messages
    
    # Long-term memory
    def search_memories(self, namespace: str, query: str, top_k: int = 5) -> List[Dict]:
        """Search long-term memories."""
        response = self.client.retrieve_memory_records(
            memoryId=self.memory_id,
            namespace=namespace,
            searchCriteria={
                "searchQuery": query,
                "topK": top_k
            }
        )
        return response.get('memoryRecords', [])
    
    def get_user_preferences(self, actor_id: str, query: str = "user preferences") -> List[Dict]:
        """Get user preferences."""
        return self.search_memories(
            namespace=f"/customer/{actor_id}/preferences",
            query=query
        )
    
    def get_user_facts(self, actor_id: str, query: str) -> List[Dict]:
        """Get relevant facts about user."""
        return self.search_memories(
            namespace=f"/customer/{actor_id}/facts",
            query=query
        )
    
    def store_fact(self, namespace: str, content: str) -> str:
        """Store a fact directly."""
        response = self.client.create_memory_record(
            memoryId=self.memory_id,
            namespace=namespace,
            content=content
        )
        return response['memoryRecordId']
```

### Usage Example

```python
# Initialize
memory = MemoryClient(memory_id="mem-123abcd")

# Store conversation
memory.store_message(
    actor_id="user-456",
    session_id="session-789",
    role="USER",
    content="I prefer detailed technical explanations"
)

memory.store_message(
    actor_id="user-456",
    session_id="session-789",
    role="ASSISTANT",
    content="Got it! I'll provide detailed technical explanations."
)

# Get conversation history
messages = memory.get_conversation("user-456", "session-789")

# Search preferences
preferences = memory.get_user_preferences("user-456")

# Search facts
facts = memory.get_user_facts("user-456", "budget and timeline")
```

## TypeScript SDK

### Setup

```typescript
import { 
  BedrockAgentCoreMemoryClient,
  CreateEventCommand,
  ListEventsCommand,
  RetrieveMemoryRecordsCommand,
  CreateMemoryRecordCommand
} from "@aws-sdk/client-bedrock-agentcore-memory"

const client = new BedrockAgentCoreMemoryClient({ region: "us-east-1" })
```

### Memory Client Wrapper

```typescript
interface Message {
  role: string
  content: string
  timestamp?: number
}

interface MemoryRecord {
  content: string
  score?: number
}

class MemoryClient {
  private client: BedrockAgentCoreMemoryClient
  private memoryId: string

  constructor(memoryId: string, region: string = "us-east-1") {
    this.memoryId = memoryId
    this.client = new BedrockAgentCoreMemoryClient({ region })
  }

  // Short-term memory
  async storeMessage(
    actorId: string,
    sessionId: string,
    role: "USER" | "ASSISTANT" | "TOOL" | "SYSTEM",
    content: string
  ): Promise<string> {
    const response = await this.client.send(new CreateEventCommand({
      memoryId: this.memoryId,
      actorId,
      sessionId,
      eventTimestamp: Date.now(),
      payload: [{
        conversational: {
          content: { text: content },
          role
        }
      }]
    }))
    return response.eventId!
  }

  async getConversation(
    actorId: string,
    sessionId: string,
    limit: number = 20
  ): Promise<Message[]> {
    const response = await this.client.send(new ListEventsCommand({
      memoryId: this.memoryId,
      actorId,
      sessionId,
      maxResults: limit
    }))

    return (response.events || []).map(event => {
      const conv = event.payload?.[0]?.conversational
      return {
        role: conv?.role?.toLowerCase() || "unknown",
        content: conv?.content?.text || "",
        timestamp: event.eventTimestamp
      }
    })
  }

  // Long-term memory
  async searchMemories(
    namespace: string,
    query: string,
    topK: number = 5
  ): Promise<MemoryRecord[]> {
    const response = await this.client.send(new RetrieveMemoryRecordsCommand({
      memoryId: this.memoryId,
      namespace,
      searchCriteria: {
        searchQuery: query,
        topK
      }
    }))
    return response.memoryRecords || []
  }

  async getUserPreferences(actorId: string): Promise<MemoryRecord[]> {
    return this.searchMemories(
      `/customer/${actorId}/preferences`,
      "user preferences"
    )
  }

  async storeFact(namespace: string, content: string): Promise<string> {
    const response = await this.client.send(new CreateMemoryRecordCommand({
      memoryId: this.memoryId,
      namespace,
      content
    }))
    return response.memoryRecordId!
  }
}
```

### Usage with SST Resource

```typescript
import { Resource } from "sst"

// Get memory ID from SST linkable
const memoryId = Resource.AppMemory.memoryId
const region = Resource.AppMemory.region

const memory = new MemoryClient(memoryId, region)

// Store and retrieve
await memory.storeMessage("user-456", "session-789", "USER", "Hello!")
const messages = await memory.getConversation("user-456", "session-789")
const preferences = await memory.getUserPreferences("user-456")
```

## Full Context Hydration

### Python

```python
def hydrate_full_context(
    memory: MemoryClient,
    actor_id: str,
    session_id: str,
    user_query: str
) -> Dict[str, Any]:
    """Load complete context for agent response."""
    
    # Recent conversation
    conversation = memory.get_conversation(actor_id, session_id, limit=10)
    
    # User preferences
    preferences = memory.get_user_preferences(actor_id)
    
    # Relevant facts
    facts = memory.get_user_facts(actor_id, user_query)
    
    # Build context string
    context_parts = []
    
    if preferences:
        prefs_text = "\n".join([p['content'] for p in preferences])
        context_parts.append(f"User Preferences:\n{prefs_text}")
    
    if facts:
        facts_text = "\n".join([f['content'] for f in facts])
        context_parts.append(f"Relevant Facts:\n{facts_text}")
    
    return {
        "conversation": conversation,
        "context": "\n\n".join(context_parts),
        "preferences": preferences,
        "facts": facts
    }
```

### TypeScript

```typescript
async function hydrateFullContext(
  memory: MemoryClient,
  actorId: string,
  sessionId: string,
  userQuery: string
) {
  const [conversation, preferences, facts] = await Promise.all([
    memory.getConversation(actorId, sessionId, 10),
    memory.getUserPreferences(actorId),
    memory.searchMemories(`/customer/${actorId}/facts`, userQuery)
  ])

  const contextParts: string[] = []

  if (preferences.length > 0) {
    const prefsText = preferences.map(p => p.content).join("\n")
    contextParts.push(`User Preferences:\n${prefsText}`)
  }

  if (facts.length > 0) {
    const factsText = facts.map(f => f.content).join("\n")
    contextParts.push(`Relevant Facts:\n${factsText}`)
  }

  return {
    conversation,
    context: contextParts.join("\n\n"),
    preferences,
    facts
  }
}
```
