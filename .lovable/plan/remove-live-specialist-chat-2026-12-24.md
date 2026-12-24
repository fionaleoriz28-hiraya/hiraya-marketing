# Remove live specialist chat

## Goal and scope

Remove live human-chat handoff, specialist inbox/replies, and chat notifications. Keep the Ask Hiraya AI assistant and specialist meeting bookings. Keep existing conversation records; do not delete stored messages or replace shared chat storage. Keep administrator metrics and specialist access management. Do not publish unless requested.

## User-facing changes

1. Keep the floating assistant and `/assistant` as AI-only support. Rename the floating “Live chat” entry to “Ask Hiraya”; remove “Talk to a person,” live-agent request forms, mode handoff controls, and human-chat wording. Keep a direct “Book a meeting” action.
2. Make the existing meeting dialog booking-only. Preserve the current calendar booking flow and its Pro eligibility rule.
3. Remove the `/agent` specialist inbox and its “Live Rep” navigation entry. Keep `/specialist` as a meetings-only dashboard, including booked meetings and calendar access; remove its waiting-chat panel.
4. Remove chat assignment, client-chat lists, and live-agent request lists from the administrator screen. Preserve platform metrics and specialist-access management.
5. Remove the specialist-reply notification. In the AI customer view, retain AI/user messages but hide old specialist replies and handoff notices; keep the underlying records.

## Technical details

- `conversations` and `chat_messages` are shared by AI and specialist conversations, so keep both tables and all existing rows. Do not drop shared tables or delete past messages.
- Before changing Cloud policies or routines, inspect their live definitions. Disable specialist-only chat operations—handoff to agent mode, inbox reads, claiming, specialist replies, and administrator assignment—while preserving authenticated clients’ own AI conversations and the specialist calendar role.
- Stop creating new specialist handoff requests and remove their chat-specific display path; preserve any existing request rows.
- Remove the `live-agent` entitlement and related “Live Rep” plan wording, without changing prices or the existing Pro booking gate.
- Keep specialist meeting functions, calendar access, user roles, business inquiry forms, and administrator specialist controls.

## Verification

- Confirm a signed-in client can still send and receive AI messages in the pop-up and full assistant, and can open the meeting booking flow.
- Confirm no live-agent handoff, inbox, assignment, or reply-notification controls remain; `/agent` is unavailable; specialists still see booked meetings only.
- Check administrator metrics and specialist access management remain available, and specialist chat access is denied by the backend while clients retain only their own AI chat access.
- Run the relevant tests and type/build checks, then verify the affected client, specialist, and administrator screens in the preview. Do not publish.