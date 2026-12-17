import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { Activity, BarChart3, BriefcaseBusiness, Megaphone, MessageSquareText, Search, Users } from "lucide-react";

import { EmptyState, PageHeader, StatCard } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { assignAdminChat, getAdminOverview, setSpecialistAccess } from "@/lib/admin.functions";
import { useIsAdmin } from "@/lib/chat";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Administrator overview — Hiraya Marketing" },
      { name: "description", content: "Review Hiraya inquiries, marketing metrics and specialist access." },
      { property: "og:title", content: "Administrator overview — Hiraya Marketing" },
      { property: "og:description", content: "Review inquiries, marketing metrics and specialist access." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

function formatNumber(value: number) {
  return new Intl.NumberFormat("en-PH", { maximumFractionDigits: 2 }).format(value);
}

function formatDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleString("en-PH", { timeZone: "Asia/Manila", dateStyle: "medium", timeStyle: "short" });
}

function AdminPage() {
  const { data: isAdmin, isLoading: isCheckingRole, isError: roleCheckFailed } = useIsAdmin();
  const queryClient = useQueryClient();
  const fetchOverview = useServerFn(getAdminOverview);
  const updateSpecialist = useServerFn(setSpecialistAccess);
  const updateAssignment = useServerFn(assignAdminChat);
  const [actionError, setActionError] = useState<string | null>(null);

  const overview = useQuery({
    queryKey: ["admin-overview"],
    queryFn: () => fetchOverview(),
    enabled: isAdmin === true,
    refetchInterval: 30_000,
  });

  const specialistMutation = useMutation({
    mutationFn: (data: { userId: string; enabled: boolean }) => updateSpecialist({ data }),
    onMutate: () => setActionError(null),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
    onError: () => setActionError("We couldn't update specialist access. Please try again."),
  });

  const assignmentMutation = useMutation({
    mutationFn: (data: { chatId: string; specialistId: string | null }) => updateAssignment({ data }),
    onMutate: () => setActionError(null),
    onSuccess: async () => queryClient.invalidateQueries({ queryKey: ["admin-overview"] }),
    onError: () => setActionError("We couldn't update this chat assignment. Please try again."),
  });

  if (isCheckingRole) return <p className="text-sm text-muted-foreground">Checking administrator access…</p>;
  if (roleCheckFailed) return <EmptyState>We couldn't verify administrator access. Please refresh and try again.</EmptyState>;
  if (!isAdmin) return <EmptyState>Administrator access is required to view this workspace.</EmptyState>;
  if (overview.isPending) return <p className="text-sm text-muted-foreground">Loading administrator overview…</p>;
  if (overview.isError || !overview.data) {
    return <EmptyState>We couldn't load the administrator overview. Please refresh and try again.</EmptyState>;
  }

  const { accounts, conversations, requests, metrics } = overview.data;
  const staff = accounts.filter((account) => account.isAgent || account.isAdmin);
  const accountById = new Map(accounts.map((account) => [account.id, account]));

  return (
    <div className="space-y-7">
      <PageHeader title="Administrator overview" subtitle="Inquiries, specialist access and marketing activity across Hiraya." />

      {actionError && <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive" role="alert">{actionError}</p>}

      <section aria-label="Platform metrics">
        <div className="mb-3 flex items-center gap-2">
          <BarChart3 className="size-4 text-primary" />
          <h2 className="font-display text-lg font-semibold">Platform metrics</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Businesses" value={formatNumber(metrics.businesses)} icon={<BriefcaseBusiness />} />
          <StatCard label="Brand audits" value={formatNumber(metrics.audits)} icon={<Search />} />
          <StatCard label="Average audit score" value={`${formatNumber(metrics.averageAuditScore)}/100`} />
          <StatCard label="Posts logged" value={formatNumber(metrics.posts)} icon={<MessageSquareText />} />
          <StatCard label="Combined reach" value={formatNumber(metrics.reach)} icon={<Activity />} />
          <StatCard label="Engagement rate" value={`${formatNumber(metrics.engagementRate)}%`} />
          <StatCard label="Content plans" value={formatNumber(metrics.contentItems)} />
          <StatCard label="Ad campaigns" value={formatNumber(metrics.campaigns)} icon={<Megaphone />} />
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Users className="size-4 text-primary" />
          <h2 className="font-display text-lg font-semibold">Specialist access</h2>
        </div>
        <div className="divide-y divide-border border-y border-border">
          {accounts.map((account) => {
            const label = account.name || account.email || "Hiraya account";
            const locked = account.isAdmin && account.isAgent;
            return (
              <div key={account.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{label}</p>
                  {account.email && <p className="truncate text-xs text-muted-foreground">{account.email}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {account.isAdmin && <Badge variant="outline">Administrator</Badge>}
                  <span className="text-xs text-muted-foreground">{account.isAgent ? "Specialist" : "No specialist access"}</span>
                  <Switch
                    checked={account.isAgent}
                    disabled={locked || specialistMutation.isPending}
                    aria-label={`Specialist access for ${label}`}
                    onCheckedChange={(enabled) => specialistMutation.mutate({ userId: account.id, enabled })}
                  />
                </div>
              </div>
            );
          })}
          {accounts.length === 0 && <p className="py-4 text-sm text-muted-foreground">No accounts are available yet.</p>}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Client chats <span className="text-sm font-normal text-muted-foreground">({conversations.length})</span></h2>
          <span className="text-xs text-muted-foreground">Refreshes every 30 seconds</span>
        </div>
        {conversations.length === 0 ? (
          <EmptyState>There are no client chats yet.</EmptyState>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {conversations.map((conversation) => {
              const client = accountById.get(conversation.user_id);
              const specialist = conversation.agent_id ? accountById.get(conversation.agent_id) : null;
              const clientLabel = client?.name || client?.email || "Client";
              return (
                <div key={conversation.id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_12rem_13rem] md:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold">{conversation.subject}</p>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{clientLabel}{client?.email && client.name ? ` · ${client.email}` : ""}</p>
                    <p className="mt-1 text-xs text-muted-foreground">Last activity {formatDate(conversation.last_message_at)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={conversation.status === "open" ? "secondary" : "outline"}>{conversation.status}</Badge>
                    <span className="text-xs text-muted-foreground">{conversation.mode === "agent" ? "Live specialist" : "AI"}</span>
                  </div>
                  <Select
                    value={conversation.agent_id ?? "unassigned"}
                    onValueChange={(value) => assignmentMutation.mutate({ chatId: conversation.id, specialistId: value === "unassigned" ? null : value })}
                    disabled={assignmentMutation.isPending || staff.length === 0}
                  >
                    <SelectTrigger aria-label={`Assign specialist for ${conversation.subject}`}>
                      <SelectValue placeholder="Choose specialist" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="unassigned">Unassigned</SelectItem>
                      {staff.map((member) => (
                        <SelectItem key={member.id} value={member.id}>{member.name || member.email || "Hiraya specialist"}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {specialist && <p className="text-xs text-muted-foreground md:col-start-3">Assigned to {specialist.name || specialist.email || "specialist"}</p>}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold">Specialist requests <span className="text-sm font-normal text-muted-foreground">({requests.length})</span></h2>
        </div>
        {requests.length === 0 ? (
          <EmptyState>There are no specialist requests yet.</EmptyState>
        ) : (
          <div className="divide-y divide-border border-y border-border">
            {requests.map((request) => {
              const client = accountById.get(request.user_id);
              return (
                <article key={request.id} className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-semibold">{request.topic}</h3>
                    <Badge variant={request.status === "pending" ? "secondary" : "outline"}>{request.status}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">{client?.name || "Client"} · {request.contact}{request.preferred_time ? ` · Preferred: ${request.preferred_time}` : ""}</p>
                  {request.details && <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{request.details}</p>}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}