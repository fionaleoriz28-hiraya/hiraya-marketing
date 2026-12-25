import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CalendarDays, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { BookSpecialistMeetingDialog } from "@/components/BookSpecialistMeetingDialog";
import { ChatThread } from "@/components/chat-thread";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { askAssistant } from "@/lib/ai.functions";
import { friendlyError, toAiBusiness, useBusiness } from "@/lib/business";
import { useMessages, useMyConversation, useSendMessage } from "@/lib/chat";
import { useCanAccess } from "@/lib/entitlements";

export const Route = createFileRoute("/_authenticated/assistant")({
  head: () => ({
    meta: [
      { title: "Marketing assistant — Hiraya Marketing" },
      {
        name: "description",
        content: "Ask Hiraya AI for practical marketing guidance, or book a specialist meeting.",
      },
      { property: "og:title", content: "Marketing assistant — Hiraya Marketing" },
      {
        property: "og:description",
        content: "Practical AI marketing guidance with specialist meetings available.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AssistantPage,
});

const STARTERS = [
  "How do I get more customers from Facebook this month?",
  "What should I post this week to build trust?",
  "My reach dropped. What should I check first?",
  "How much should I spend on ads with a small budget?",
];

function AssistantPage() {
  const { data: business } = useBusiness();
  const bookingAccess = useCanAccess("specialist-meetings");
  const { data: conversation, isLoading } = useMyConversation();
  const { data: messages = [] } = useMessages(conversation?.id);
  const sendMessage = useSendMessage();
  const ask = useServerFn(askAssistant);

  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [meetingOpen, setMeetingOpen] = useState(false);

  async function send(text: string) {
    const question = text.trim();
    if (!question || !conversation) return;
    setInput("");

    try {
      await sendMessage.mutateAsync({
        conversationId: conversation.id,
        sender: "user",
        content: question,
      });
    } catch (error) {
      toast.error(friendlyError(error));
      return;
    }

    setThinking(true);
    try {
      const history = messages
        .filter((message) => message.sender === "user" || message.sender === "ai")
        .slice(-10)
        .map((message) => ({
          role: message.sender === "user" ? ("user" as const) : ("assistant" as const),
          content: message.content,
        }));

      const result = await ask({
        data: { business: toAiBusiness(business), history, question },
      });

      await sendMessage.mutateAsync({
        conversationId: conversation.id,
        sender: "ai",
        content: result.answer,
      });
    } catch (error) {
      toast.error(friendlyError(error));
    } finally {
      setThinking(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Marketing assistant"
        subtitle="Ask Hiraya AI for practical guidance on growing your business."
      />

      <div className="card-soft flex flex-col overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3">
          <div className="flex items-center gap-2 text-sm">
            <Sparkles className="size-4 text-primary" />
            <span>Instant AI answers</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setMeetingOpen(true)}
              disabled={bookingAccess.isLoading || !bookingAccess.allowed}
              title={!bookingAccess.isLoading && !bookingAccess.allowed ? "Available with an active Pro plan" : undefined}
            >
              <CalendarDays className="size-4" /> Book a meeting
            </Button>
            {!bookingAccess.isLoading && !bookingAccess.allowed && (
              <span className="text-xs text-muted-foreground">Available with active Pro</span>
            )}
          </div>
        </div>

        <div className="max-h-[55vh] min-h-[18rem] overflow-y-auto px-5 py-5">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Opening your chat…</p>
          ) : (
            <ChatThread
              messages={messages}
              pending={thinking ? "Thinking…" : null}
              emptyState={
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground">
                    Start with one of these, or type your own question.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {STARTERS.map((starter) => (
                      <button
                        key={starter}
                        type="button"
                        className="rounded-full border border-border px-3 py-1.5 text-left text-xs hover:bg-secondary"
                        onClick={() => void send(starter)}
                      >
                        {starter}
                      </button>
                    ))}
                  </div>
                </div>
              }
            />
          )}
        </div>

        <form
          className="flex items-end gap-2 border-t border-border px-5 py-4"
          onSubmit={(event) => {
            event.preventDefault();
            void send(input);
          }}
        >
          <Textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            rows={2}
            placeholder="Ask a marketing question…"
            className="min-h-[3rem] resize-none"
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void send(input);
              }
            }}
          />
          <Button type="submit" size="icon" disabled={!input.trim() || thinking || isLoading || !conversation} aria-label="Send">
            <Send className="size-4" />
          </Button>
        </form>
      </div>

      <BookSpecialistMeetingDialog open={meetingOpen} onOpenChange={setMeetingOpen} />
    </div>
  );
}
