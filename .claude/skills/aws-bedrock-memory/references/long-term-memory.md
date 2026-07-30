---
inclusion: manual
---

# Long-Term Memory (Strategies & Extraction)

Extract persistent insights, preferences, and summaries from conversations.

## How It Works

1. Events are stored in short-term memory
2. Memory strategies asynchronously extract insights
3. Extracted memories are stored in namespaces
4. Memories are retrieved via semantic search

## Memory Strategies

### Built-in Strategies

#### 1. Semantic Strategy

Extracts facts and knowledge mentioned in conversations:

```python
# Extracted example:
# "The customer's company has 500 employees across 3 office locations"
# "User's budget is $50,000 for the project"
```

#### 2. Summary Strategy

Creates running summaries of conversations (session-scoped):

```python
# Extracted example:
# "Customer inquired about enterprise pricing, discussed implementation 
#  timeline requirements, and requested a follow-up demo"
```

#### 3. User Preferences Strategy

Captures user preferences, choices, and styles:

```python
# Extracted example:
# "User prefers detailed technical explanations over high-level summaries"
# "User prefers Python for development work"
```

### Configuring Strategies (via API)

Memory strategies are configured after resource creation:

```python
import boto3

client = boto3.client('bedrock-agentcore-memory')

# Update memory with strategies
client.update_memory(
    memoryId="mem-123",
    memoryStrategies=[
        {
            "semanticMemoryStrategy": {
                "name": "semantic-facts",
                "namespaces": ["/customer/{actorId}/facts"]
            }
        },
        {
            "summaryMemoryStrategy": {
                "name": "conversation-summary",
                "namespaces": ["/customer/{actorId}/{sessionId}/summary"]
            }
        },
        {
            "userPreferenceMemoryStrategy": {
                "name": "user-preferences",
                "namespaces": ["/customer/{actorId}/preferences"]
            }
        }
    ]
)
```

### Custom Strategy

Override extraction prompts for domain-specific needs:

```python
{
    "customMemoryStrategy": {
        "name": "product-interests",
        "namespaces": ["/customer/{actorId}/interests"],
        "modelId": "anthropic.claude-3-sonnet-20240229-v1:0",
        "extractionPrompt": "Extract product interests and purchase intent from the conversation...",
        "consolidationPrompt": "Consolidate and deduplicate product interests..."
    }
}
```

## Namespaces

Hierarchical organization for memories:

### Namespace Patterns

```python
# User preferences (persistent)
"/customer/{actorId}/preferences"

# Session summaries (per conversation)
"/customer/{actorId}/{sessionId}/summary"

# Shared knowledge (accessible to all)
"/shared/product-knowledge"

# Organization-scoped
"/org/{orgId}/user/{actorId}/preferences"

# Agent-specific
"/agent/{agentId}/user/{actorId}/context"
```

### Dynamic Variables

- `{actorId}`: Actor identifier from events
- `{sessionId}`: Session identifier from events
- `{strategyId}`: Strategy identifier

## Retrieving Long-Term Memories

### Semantic Search

```python
# Search for relevant memories
memories = client.retrieve_memory_records(
    memoryId="mem-123",
    namespace="/customer/user-456/preferences",
    searchCriteria={
        "searchQuery": "What are the user's communication preferences?",
        "topK": 5
    }
)

for record in memories['memoryRecords']:
    print(f"Memory: {record['content']}")
    print(f"Score: {record['score']}")
```

### List All in Namespace

```python
# List all memories in a namespace
memories = client.list_memory_records(
    memoryId="mem-123",
    namespace="/customer/user-456/preferences",
    maxResults=20
)
```

### Prefix Search

```python
# Search across all user namespaces
memories = client.retrieve_memory_records(
    memoryId="mem-123",
    namespacePrefix="/customer/user-456/",
    searchCriteria={
        "searchQuery": "user context",
        "topK": 10
    }
)
```

## Context Hydration Pattern

Combine short-term and long-term memory for full context:

```python
def hydrate_context(memory_id: str, actor_id: str, session_id: str, query: str):
    """Load both short-term and long-term context."""
    
    # 1. Get recent conversation (short-term)
    events = client.list_events(
        memoryId=memory_id,
        actorId=actor_id,
        sessionId=session_id,
        maxResults=10
    )
    
    # 2. Get user preferences (long-term)
    preferences = client.retrieve_memory_records(
        memoryId=memory_id,
        namespace=f"/customer/{actor_id}/preferences",
        searchCriteria={"searchQuery": query, "topK": 3}
    )
    
    # 3. Get relevant facts (long-term)
    facts = client.retrieve_memory_records(
        memoryId=memory_id,
        namespace=f"/customer/{actor_id}/facts",
        searchCriteria={"searchQuery": query, "topK": 3}
    )
    
    # 4. Get session summary if exists (long-term)
    summary = client.list_memory_records(
        memoryId=memory_id,
        namespace=f"/customer/{actor_id}/{session_id}/summary",
        maxResults=1
    )
    
    return {
        "conversation": events['events'],
        "preferences": preferences['memoryRecords'],
        "facts": facts['memoryRecords'],
        "summary": summary['memoryRecords']
    }
```

## Manual Memory Records

Create memories directly (without extraction):

```python
# Store a fact directly
client.create_memory_record(
    memoryId="mem-123",
    namespace="/customer/user-456/facts",
    content="User is a premium subscriber since 2023"
)

# Update existing memory
client.update_memory_record(
    memoryId="mem-123",
    memoryRecordId="rec-789",
    content="User upgraded to enterprise plan in 2024"
)

# Delete memory
client.delete_memory_record(
    memoryId="mem-123",
    memoryRecordId="rec-789"
)
```

## Extraction Timing

Long-term memory extraction is **asynchronous**:

- Extraction happens after events are created
- There's a delay before memories appear in long-term storage
- For time-sensitive apps, use short-term events for immediate context
- Use long-term memories for persistent knowledge

## Best Practices

### Namespace Design

```python
# Good: Clear hierarchy
"/org/{orgId}/user/{actorId}/preferences"
"/org/{orgId}/shared/knowledge"

# Bad: Flat structure
"/preferences-user-123"
"/knowledge"
```

### Strategy Selection

| Use Case | Strategy |
|----------|----------|
| User preferences | userPreferenceMemoryStrategy |
| Conversation recap | summaryMemoryStrategy |
| Facts and knowledge | semanticMemoryStrategy |
| Domain-specific | customMemoryStrategy |

### PII Handling

Built-in strategies automatically ignore PII. For custom strategies, include PII filtering in your prompts.
