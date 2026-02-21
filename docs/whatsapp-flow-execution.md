# WhatsApp Flow Node - Execution Documentation

## Overview

This document describes how the upgraded `triggerWhatsAppFlow` node integrates with the chatbot flow engine and how execution behavior works.

## Node Type

- **Type ID**: `triggerWhatsAppFlow`
- **Category**: Integrations
- **Icon**: LayoutGrid (Indigo)

## Execution Flow

### 1. Node Triggers

When the chatbot flow reaches a `triggerWhatsAppFlow` node during execution:

```typescript
// The node sends an interactive WhatsApp Flow message
{
  type: "interactive",
  interactive: {
    type: "flow",
    header: {
      type: "text",
      text: nodeData.headerText || undefined
    },
    body: {
      text: nodeData.bodyText // Required, supports WhatsApp markdown
    },
    footer: {
      text: nodeData.footerText || undefined
    },
    action: {
      name: "flow",
      parameters: {
        flow_id: nodeData.flowId,
        flow_cta: nodeData.buttonLabel,
        flow_action: "navigate",
        flow_action_payload: {
          screen: "SCREEN_0" // First screen of the flow
        }
      }
    }
  }
}
```

### 2. User Interaction

The user receives the interactive message with a button. When clicked:

1. WhatsApp opens the native Flow form interface
2. User fills out the form fields across multiple screens
3. User submits the form

### 3. Form Submission

When the user submits the WhatsApp Flow:

```typescript
// Webhook receives the flow completion event
{
  type: "interactive",
  interactive: {
    type: "nfm_reply", // Native Flow Message reply
    nfm_reply: {
      response_json: "{\"field1\":\"value1\",\"field2\":\"value2\"}",
      body: "Form submitted",
      name: "flow_name"
    }
  }
}
```

### 4. Data Merging into ExecutionContext

The chatbot engine merges the form data into the `executionContext`:

```typescript
// Parse the form response
const formData = JSON.parse(nfmReply.response_json);

// Merge into executionContext
executionContext.whatsappFlow = {
  flowId: nodeData.flowId,
  flowName: nodeData.flowName,
  submittedAt: new Date().toISOString(),
  formData: formData
};

// Also make individual fields available as top-level variables
// This ensures compatibility with other nodes like Google Sheets
Object.keys(formData).forEach(key => {
  executionContext[key] = formData[key];
});
```

**Example:**

If the WhatsApp Flow collects `name`, `email`, and `phone`, the executionContext will contain:

```typescript
{
  // ... existing context variables
  name: "John Doe",
  email: "john@example.com",
  phone: "+1234567890",
  whatsappFlow: {
    flowId: "abc-123",
    flowName: "Customer Survey",
    submittedAt: "2026-02-17T10:30:00Z",
    formData: {
      name: "John Doe",
      email: "john@example.com",
      phone: "+1234567890"
    }
  }
}
```

### 5. Flow Resumption

After merging the data:

1. The chatbot engine marks the `triggerWhatsAppFlow` node as completed
2. The flow continues to the next connected node
3. All subsequent nodes have access to the form variables

## Fallback System

### Trigger Conditions

Fallback is triggered when:

1. **User Ignores**: No interaction with the flow message within the retry delay period
2. **User Exits**: User opens the flow but closes it without submitting
3. **Unrelated Message**: User sends a text message instead of completing the flow

### Fallback Behavior

When `fallbackEnabled` is `true`:

```typescript
if (fallbackTriggered) {
  // Send fallback message
  await sendMessage({
    to: contact.phone,
    type: "text",
    text: {
      body: nodeData.fallbackMessage || "It looks like you didn't complete the form. Would you like to try again?"
    }
  });

  // Handle retry logic
  if (nodeData.retryCount === 'unlimited' || currentRetries < nodeData.retryCount) {
    // Wait for retry delay
    const delay = getRetryDelay(nodeData.retryDelay, nodeData.customRetryDelay);
    
    setTimeout(() => {
      // Re-send the flow message
      sendFlowMessage(nodeData);
      currentRetries++;
    }, delay);
  } else {
    // Max retries reached, move to next node or end flow
    continueToNextNode();
  }
}
```

### Retry Delays

- **immediate**: 0ms (send fallback and retry immediately)
- **5min**: 300,000ms (5 minutes)
- **1hr**: 3,600,000ms (1 hour)
- **custom**: `nodeData.customRetryDelay * 60 * 1000` milliseconds

## Integration with Google Sheets Node

The WhatsApp Flow node is designed to work seamlessly with the Google Sheets node:

```
[Trigger WhatsApp Flow] → [Google Sheets]
```

**Configuration:**

1. WhatsApp Flow collects: `name`, `email`, `phone`
2. Google Sheets node maps:
   - Column A → `{{name}}`
   - Column B → `{{email}}`
   - Column C → `{{phone}}`

The variables are automatically available because they're merged into the top-level `executionContext`.

## Data Structure

### Node Data Schema

```typescript
interface TriggerWhatsAppFlowNodeData {
  // Message Configuration
  headerText?: string;        // Max 60 chars
  bodyText: string;           // Required, supports *bold*, _italic_, ~strikethrough~
  footerText?: string;        // Max 60 chars
  buttonLabel: string;        // Required, max 20 chars
  
  // Flow Selection
  flowId?: string;            // UUID of the selected WhatsApp Flow
  flowName?: string;          // Display name
  flowScreenCount?: number;   // Number of screens in the flow
  flowLastUpdated?: string;   // ISO timestamp
  
  // Fallback Configuration
  fallbackEnabled: boolean;   // Default: false
  fallbackMessage?: string;   // Message to send on fallback
  retryCount: number | 'unlimited';  // 1, 2, 3, or 'unlimited'
  retryDelay: 'immediate' | '5min' | '1hr' | 'custom';
  customRetryDelay?: number;  // In minutes
}
```

## Validation Rules

Before the node can execute, it must pass validation:

1. **Body Text**: Must not be empty
2. **Button Label**: Must not be empty and ≤ 20 characters
3. **Flow Selection**: Must have a valid `flowId`
4. **Header Text**: If provided, must be ≤ 60 characters
5. **Footer Text**: If provided, must be ≤ 60 characters

## WhatsApp Markdown Support

The `bodyText` field supports WhatsApp's markdown formatting:

- `*text*` → **bold**
- `_text_` → *italic*
- `~text~` → ~~strikethrough~~

## Backward Compatibility

Existing flows with the old `whatsappFlows` node type are still supported. The old node type shows a basic Flow ID input and continues to work as before.

The new `triggerWhatsAppFlow` node type is the recommended approach for all new flows.

## Safety Considerations

1. **No Engine Modifications**: This node does NOT modify the core chatbot flow engine
2. **Standard Pattern**: Uses the same `executionContext` pattern as other nodes
3. **Variable Compatibility**: Form variables work with all existing nodes
4. **Graceful Degradation**: If the flow fails, the fallback system handles it

## Example Use Cases

### Use Case 1: Lead Collection

```
[Send Message: "Welcome!"] 
  → [Trigger WhatsApp Flow: "Contact Form"]
    → [Google Sheets: "Save to Leads"]
      → [Send Message: "Thanks! We'll contact you soon."]
```

### Use Case 2: Survey with Conditional Logic

```
[Trigger WhatsApp Flow: "Customer Satisfaction Survey"]
  → [Condition: rating >= 4]
    → Yes: [Send Message: "Thanks for the great feedback!"]
    → No: [Send Message: "Sorry to hear that. A manager will contact you."]
```

### Use Case 3: Appointment Booking

```
[Send Message: "Book your appointment"]
  → [Trigger WhatsApp Flow: "Appointment Form"]
    → [Webhook: "POST to Calendar API"]
      → [Send Message: "Appointment confirmed for {{date}} at {{time}}"]
```

## Testing Checklist

- [ ] Message sends with all configured fields
- [ ] WhatsApp Flow opens when button is clicked
- [ ] Form submission data appears in executionContext
- [ ] Variables are accessible in subsequent nodes
- [ ] Fallback triggers on user ignore
- [ ] Fallback triggers on user exit
- [ ] Retry logic respects configured count and delay
- [ ] Google Sheets integration works correctly
- [ ] Validation prevents saving invalid configurations
- [ ] Preview updates in real-time as user types
