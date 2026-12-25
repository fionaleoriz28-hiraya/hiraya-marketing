import { useEffect, useRef } from "react";

import type { ChatMessage } from "@/lib/chat";
import { visibleClientMessages } from "@/lib/chatRules";
import { cn } from "@/lib/utils";

function senderLabel(sender: string) {
  if (sender === "user") return "You";
  if (sender === "ai") return "Hiraya AI";
  return "";
}

export function ChatThread({
  messages,
  pending,
  emptyState,
}: {
  messages: ChatMessage[];
  pending?: string | null;
  emptyState?: React.ReactNode;
}) {
  const endRef = useRef<HTMLDivElement>(null);
  const visibleMessages = visibleClientMessages(messages);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [visibleMessages.length, pending]);

  return (
    <div className="space-y-4">
      {visibleMessages.length === 0 && !pending && emptyState}

      {visibleMessages.map((message) => (
          <div
            key={message.id}
            className={cn("flex flex-col gap-1", message.sender === "user" ? "items-end" : "items-start")}
          >
            <span className="text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
              {senderLabel(message.sender)}
            </span>
            <div
              className={cn(
                "max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap",
                message.sender === "user"
                  ? "bg-primary text-primary-foreground"
                  : "bg-secondary text-secondary-foreground",
              )}
            >
              {message.content}
            </div>
          </div>
        ))}

      {pending && (
        <div className="flex flex-col items-start gap-1">
          <span className="text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
            Hiraya AI
          </span>
          <div className="rounded-2xl bg-secondary px-4 py-2.5 text-sm text-muted-foreground">
            {pending}
          </div>
        </div>
      )}

      <div ref={endRef} />
    </div>
  );
}
