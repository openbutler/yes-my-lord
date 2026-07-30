---
inclusion: manual
---

# Short-Term Memory (Events)

Store and retrieve raw conversation events within sessions.

## Concepts

- **memoryId**: Unique identifier for the memory resource
- **actorId**: Identifies entities (users, agents, projects)
- **sessionId**: Groups related events together
- **Events**: Immutable records of interactions

## Event Types

### Conversational Events

Used for messages between users and agents:

```python
payload = [{
    "conversational": {
        "content": {"text": "I'm looking for a waterproof camera under $300"},
        "role": "USER"  # USER, ASSISTANT, TOOL, SYSTEM
    }
}]
```

### Blob Events

Used for binary data, checkpoints, or agent state (ignored for long-term extraction):

```python
payload = [{
    "blob": {
        "content": base64_encoded_data,
        "mimeType": "application/json"
    }
}]
```

## Creating Events

### Python SDK

```python
import boto3
import time

client = boto3.client('bedrock-agentcore-memory')

# Store user message
response = client.create_event(
    memoryId="mem-123abcd",
    actorId="customer-456",
    sessionId="session-789",
    eventTimestamp=int(time.time() * 1000),
    payload=[{
        "conversational": {
            "content": {"text": "I need help with my order"},
            "role": "USER"
        }
    }]
)

event_id = response['eventId']

# Store assistant response
client.create_event(
    memoryId="mem-123abcd",
    actorId="customer-456",
    sessionId="session-789",
    eventTimestamp=int(time.time() * 1000),
    payload=[{
        "conversational": {
            "content": {"text": "I'd be happy to help! What's your order number?"},
            "role": "ASSISTANT"
        }
    }]
)
```

### TypeScript SDK

```typescript
import { BedrockAgentCoreMemoryClient, CreateEventCommand } from "@aws-sdk/client-bedrock-agentcore-memory"

const client = new BedrockAgentCoreMemoryClient({ region: "us-east-1" })

await client.send(new CreateEventCommand({
  memoryId: "mem-123abcd",
  actorId: "customer-456",
  sessionId: "session-789",
  eventTimestamp: Date.now(),
  payload: [{
    conversational: {
      content: { text: "I need help with my order" },
      role: "USER"
    }
  }]
}))
```

## Retrieving Events

### List Recent Events

```python
# Get last 10 events in session
events = client.list_events(
    memoryId="mem-123abcd",
    actorId="customer-456",
    sessionId="session-789",
    maxResults=10
)

for event in events['events']:
    print(f"{event['payload'][0]['conversational']['role']}: {event['payload'][0]['conversational']['content']['text']}")
```

### Get Specific Event

```python
event = client.get_event(
    memoryId="mem-123abcd",
    eventId="evt-67890"
)
```

## Branching (Alternative Paths)

Create alternative conversation paths from a specific point:

```python
# Create a branch from an existing event
client.create_event(
    memoryId="mem-123abcd",
    actorId="customer-456",
    sessionId="session-789",
    eventTimestamp=int(time.time() * 1000),
    payload=[{
        "conversational": {
            "content": {"text": "Actually, I want a different product"},
            "role": "USER"
        }
    }],
    branch={
        "name": "edited-conversation",
        "rootEventId": "evt-67890"  # Branch from this event
    }
)
```

### Use Cases for Branching

- **Message editing**: User edits a previous message
- **What-if scenarios**: Explore different paths
- **Alternative approaches**: Compare different solutions

## Checkpointing

Save agent state for later resumption:

```python
import json
import base64

# Save checkpoint
checkpoint_data = {
    "step": 3,
    "collected_info": {"name": "John", "order_id": "ORD-123"},
    "next_action": "confirm_details"
}

client.create_event(
    memoryId="mem-123abcd",
    actorId="customer-456/checkpoints",  # Different actor for isolation
    sessionId="session-789",
    eventTimestamp=int(time.time() * 1000),
    payload=[{
        "blob": {
            "content": base64.b64encode(json.dumps(checkpoint_data).encode()).decode(),
            "mimeType": "application/json"
        }
    }]
)
```

## Actor ID Patterns

Structure actor IDs for organization:

```python
# User-specific
actorId = "user-123"

# Agent + User combination
actorId = "support-agent/user-123"

# Organization + User
actorId = "org-456/user-123"

# Checkpoints (separate from conversation)
actorId = "user-123/checkpoints"
```

## Session Management

### New Session per Conversation

```python
import uuid

session_id = f"session-{uuid.uuid4()}"
```

### Persistent Session (e.g., daily)

```python
from datetime import date

session_id = f"session-{date.today().isoformat()}"
```

## Context Hydration Pattern

Load recent context before generating response:

```python
def get_conversation_context(memory_id: str, actor_id: str, session_id: str, max_events: int = 20):
    """Load recent conversation for context."""
    events = client.list_events(
        memoryId=memory_id,
        actorId=actor_id,
        sessionId=session_id,
        maxResults=max_events
    )
    
    messages = []
    for event in events['events']:
        conv = event['payload'][0].get('conversational')
        if conv:
            messages.append({
                "role": conv['role'].lower(),
                "content": conv['content']['text']
            })
    
    return messages
```
