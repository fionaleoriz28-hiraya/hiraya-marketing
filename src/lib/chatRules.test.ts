// @ts-expect-error Bun provides this test module at runtime; Bun types are not included in the app's TypeScript config.
import { describe, expect, test } from "bun:test";
import { visibleClientMessages } from "./chatRules";

describe("client-visible chat history", () => {
  test("keeps AI and client messages while hiding specialist replies and handoff notices", () => {
    const messages = [
      { id: "1", conversation_id: "c1", sender: "user", sender_id: null, content: "Question", created_at: "1" },
      { id: "2", conversation_id: "c1", sender: "system", sender_id: null, content: "Handoff", created_at: "2" },
      { id: "3", conversation_id: "c1", sender: "agent", sender_id: "a1", content: "Reply", created_at: "3" },
      { id: "4", conversation_id: "c1", sender: "ai", sender_id: null, content: "AI answer", created_at: "4" },
    ];

    expect(visibleClientMessages(messages).map((message) => message.id)).toEqual(["1", "4"]);
  });
});