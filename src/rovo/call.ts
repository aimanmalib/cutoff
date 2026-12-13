// Reads a Rovo action invocation: inputs are the payload's own keys, the chat's work item is payload.context.jira, the
// user is the invocation context's principal (inputs are written by the model, so they never decide who is asking).
import type { RovoCall } from './answers.js';

interface ActionPayload {
  context?: { jira?: { issueKey?: unknown }; accountId?: unknown };
  [input: string]: unknown;
}
interface InvocationContext {
  principal?: { accountId?: unknown };
  accountId?: unknown;
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

export function rovoCall(payload: unknown, context: unknown): RovoCall {
  const p = (payload && typeof payload === 'object' ? payload : {}) as ActionPayload;
  const c = (context && typeof context === 'object' ? context : {}) as InvocationContext;
  const { context: chat, ...inputs } = p;
  return {
    inputs,
    issueKey: text(chat?.jira?.issueKey),
    accountId: text(c.principal?.accountId) ?? text(c.accountId) ?? text(chat?.accountId),
  };
}
