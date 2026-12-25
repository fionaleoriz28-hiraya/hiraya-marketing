import type { ChatMessage } from "./chat";

export function visibleClientMessages(messages: ChatMessage[]): ChatMessage[] {
  return messages.filter((message) => message.sender === "user" || message.sender === "ai");
}