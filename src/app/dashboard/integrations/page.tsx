import { redirect } from "next/navigation";
import type { IntegrationProvider } from "@prisma/client";
import {
  Layout,
  Hash,
  X,
  Users,
  GitBranch,
  BookOpen,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { disconnectIntegration } from "@/app/actions/integrations";
import { getGitHubMetadata } from "@/lib/integrations/github";
import { getJiraMetadata } from "@/lib/integrations/jira";
import { getSlackMetadata } from "@/lib/integrations/slack";
import { getConfluenceMetadata } from "@/lib/integrations/confluence";
import { getTeamsMetadata } from "@/lib/integrations/teams";
import { GitHubControls } from "./GitHubControls";
import { JiraControls } from "./JiraControls";
import { SlackControls } from "./SlackControls";
import { ConfluenceControls } from "./ConfluenceControls";
import { TeamsControls } from "./TeamsControls";

export const dynamic = "force-dynamic";

interface ProviderCardConfig {
  provider: IntegrationProvider;
  name: string;
  badge: string;
  badgeClass: string;
  description: string;
  connectHref: string;
  iconBg: string;
  icon: typeof GitBranch;
  iconClass: string;
  envConfigured: boolean;
  comingSoon?: boolean;
  footnote?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  invalid_oauth_state: "OAuth state verification failed (CSRF protection). Please try connecting again.",
  missing_code: "Authorization was cancelled or no code was returned.",
  github_not_configured: "GitHub OAuth is not configured. Set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET.",
  jira_not_configured: "Atlassian OAuth is not configured. Set ATLASSIAN_CLIENT_ID and ATLASSIAN_CLIENT_SECRET.",
  confluence_not_configured: "Atlassian OAuth is not configured. Set ATLASSIAN_CLIENT_ID and ATLASSIAN_CLIENT_SECRET.",
  slack_not_configured: "Slack OAuth is not configured. Set SLACK_CLIENT_ID and SLACK_CLIENT_SECRET.",
  teams_not_configured: "Microsoft Teams OAuth is not configured. Set TEAMS_CLIENT_ID and TEAMS_CLIENT_SECRET.",
};

export default async function IntegrationsPage({
  searchParams,
}: {
  searchParams: Promise<{ success?: string; error?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const { workspace, role } = await getActiveWorkspace(user.id);
  const canManage = role === "OWNER" || role === "ADMIN";

  const integrations = await prisma.integration.findMany({
    where: { workspaceId: workspace.id },
    select: {
      provider: true,
      status: true,
      externalAccountName: true,
      workspaceExternalId: true,
      metadata: true,
      lastSyncedAt: true,
    },
  });

  const byProvider = new Map(integrations.map((i) => [i.provider, i]));
  const hasAtlassian = Boolean(process.env.ATLASSIAN_CLIENT_ID || process.env.JIRA_CLIENT_ID);

  const cards: ProviderCardConfig[] = [
    {
      provider: "GITHUB",
      name: "GitHub",
      badge: "Priority 1 · Free",
      badgeClass: "text-emerald-400 bg-emerald-500/10",
      description:
        "Sync commits, PRs, and issues from your repositories and create real GitHub Issues after approval.",
      connectHref: "/api/integrations/github/connect",
      iconBg: "bg-gray-500/10 border-gray-500/20",
      icon: GitBranch,
      iconClass: "text-gray-200",
      envConfigured: Boolean(process.env.GITHUB_CLIENT_ID),
    },
    {
      provider: "JIRA",
      name: "Jira Cloud",
      badge: "Priority 2 · Free Dev",
      badgeClass: "text-sky-400 bg-sky-500/10",
      description:
        "Discover your Atlassian cloudId and push human-approved tickets straight to Jira via REST API v3.",
      connectHref: "/api/integrations/jira/connect",
      iconBg: "bg-[#0052CC]/10 border-[#0052CC]/20",
      icon: Layout,
      iconClass: "text-[#4C9AFF]",
      envConfigured: hasAtlassian,
    },
    {
      provider: "SLACK",
      name: "Slack",
      badge: "Priority 3 · Free Tier",
      badgeClass: "text-pink-400 bg-pink-500/10",
      description:
        "Send standup updates, meeting summaries, and blocker alerts via real Block Kit webhooks and bot scopes.",
      connectHref: "/api/integrations/slack/connect",
      iconBg: "bg-[#E01E5A]/10 border-[#E01E5A]/20",
      icon: Hash,
      iconClass: "text-[#E01E5A]",
      envConfigured: Boolean(process.env.SLACK_CLIENT_ID),
    },
    {
      provider: "CONFLUENCE",
      name: "Confluence Cloud",
      badge: "Priority 4 · Free Dev",
      badgeClass: "text-blue-400 bg-blue-500/10",
      description:
        "Publish approved meeting minutes, decision logs, and weekly engineering reports to Confluence REST v2.",
      connectHref: "/api/integrations/confluence/connect",
      iconBg: "bg-blue-500/10 border-blue-500/20",
      icon: BookOpen,
      iconClass: "text-blue-400",
      envConfigured: hasAtlassian,
      footnote: "Shares the same Atlassian OAuth 2.0 (3LO) app as Jira.",
    },
    {
      provider: "TEAMS",
      name: "Microsoft Teams",
      badge: "Future Development",
      badgeClass: "text-gray-300 bg-white/10",
      description:
        "Planned for future development. Requires an eligible Microsoft 365 organization tenant and license for Graph channel notifications and meeting transcripts.",
      connectHref: "/api/integrations/teams/connect",
      iconBg: "bg-[#6264A7]/10 border-[#6264A7]/20",
      icon: Users,
      iconClass: "text-[#8B8DD4]",
      envConfigured: false,
      comingSoon: true,
      footnote: "Use Slack for notifications and Paste / Whisper Audio Upload for meetings on the ₹0 tier.",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Integrations</h1>
        <p className="text-gray-400 text-sm">
          Connect tools for <span className="text-white font-medium">{workspace.name}</span>. All
          OAuth tokens are encrypted at rest (AES-256-GCM) and protected with CSRF state validation.
        </p>
      </div>

      {params.success && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>Connected {params.success.toUpperCase()} successfully.</span>
        </div>
      )}

      {params.error && (
        <div className="flex items-center gap-2.5 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-300 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{ERROR_MESSAGES[params.error] || `Connection error: ${params.error}`}</span>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        {cards.map((card) => {
          const record = byProvider.get(card.provider);
          const connected = Boolean(record);
          const Icon = card.icon;

          return (
            <div
              key={card.provider}
              className="bg-card-bg border border-white/5 rounded-2xl p-6 flex flex-col h-full"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center border ${card.iconBg}`}
                  >
                    <Icon className={`w-6 h-6 ${card.iconClass}`} />
                  </div>
                  <div>
                    <h3 className="font-bold text-lg">{card.name}</h3>
                    <p
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full w-fit ${card.badgeClass}`}
                    >
                      {card.badge}
                    </p>
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold px-3 py-1 rounded-full border ${
                    card.comingSoon
                      ? "border-white/10 bg-white/5 text-gray-400"
                      : connected
                      ? record?.status === "REAUTH_REQUIRED"
                        ? "border-amber-500/30 bg-amber-500/10 text-amber-300"
                        : "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                      : "border-white/10 bg-white/5 text-gray-400"
                  }`}
                >
                  {card.comingSoon
                    ? "Planned"
                    : connected
                    ? record?.status === "REAUTH_REQUIRED"
                      ? "Reconnect"
                      : "Connected"
                    : "Disconnected"}
                </span>
              </div>

              <p className="text-sm text-gray-400 leading-relaxed flex-1 mb-4">
                {card.description}
              </p>

              {connected && record?.externalAccountName && (
                <div className="mb-4 text-xs text-gray-400 bg-black/30 border border-white/5 rounded-lg px-3 py-2">
                  Connected as:{" "}
                  <span className="text-gray-200 font-medium">{record.externalAccountName}</span>
                </div>
              )}

              {connected && card.provider === "GITHUB" && record && (
                <div className="mb-4">
                  <GitHubControls
                    initialSelected={getGitHubMetadata(record.metadata).selectedRepos || []}
                    initialDefault={getGitHubMetadata(record.metadata).defaultRepo}
                    canManage={canManage}
                    lastSyncedAt={record.lastSyncedAt?.toISOString() || null}
                  />
                </div>
              )}

              {connected && card.provider === "JIRA" && record && (
                <div className="mb-4">
                  <JiraControls
                    initialProjectKey={getJiraMetadata(record.metadata).defaultProjectKey}
                    initialProjectName={getJiraMetadata(record.metadata).defaultProjectName}
                    initialIssueType={getJiraMetadata(record.metadata).defaultIssueType}
                    siteUrl={getJiraMetadata(record.metadata).siteUrl}
                    canManage={canManage}
                    lastSyncedAt={record.lastSyncedAt?.toISOString() || null}
                  />
                </div>
              )}

              {connected && card.provider === "SLACK" && record && (
                <div className="mb-4">
                  <SlackControls
                    initialChannelId={getSlackMetadata(record.metadata).defaultChannelId}
                    initialChannelName={getSlackMetadata(record.metadata).defaultChannelName}
                    canManage={canManage}
                  />
                </div>
              )}

              {connected && card.provider === "CONFLUENCE" && record && (
                <div className="mb-4">
                  <ConfluenceControls
                    initialSpaceId={getConfluenceMetadata(record.metadata).defaultSpaceId}
                    initialSpaceKey={getConfluenceMetadata(record.metadata).defaultSpaceKey}
                    initialSpaceName={getConfluenceMetadata(record.metadata).defaultSpaceName}
                    siteUrl={getConfluenceMetadata(record.metadata).siteUrl}
                    canManage={canManage}
                  />
                </div>
              )}

              {connected && card.provider === "TEAMS" && record && (
                <div className="mb-4">
                  <TeamsControls
                    initialTeamId={getTeamsMetadata(record.metadata).defaultTeamId}
                    initialTeamName={getTeamsMetadata(record.metadata).defaultTeamName}
                    initialChannelId={getTeamsMetadata(record.metadata).defaultChannelId}
                    initialChannelName={getTeamsMetadata(record.metadata).defaultChannelName}
                    canManage={canManage}
                  />
                </div>
              )}

              {card.footnote && (
                <p className="text-[11px] text-gray-500 mb-4">{card.footnote}</p>
              )}

              {!connected && !card.comingSoon && !card.envConfigured && (
                <p className="text-[11px] text-amber-400/90 bg-amber-500/5 border border-amber-500/15 rounded-lg px-3 py-2 mb-4">
                  OAuth env vars not configured yet. See <code>.env.example</code>.
                </p>
              )}

              {card.comingSoon ? (
                <button
                  type="button"
                  disabled
                  className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 bg-white/5 text-gray-400 border border-white/10 cursor-not-allowed"
                >
                  Planned for Future Development
                </button>
              ) : connected ? (
                canManage ? (
                  <form
                    action={async () => {
                      "use server";
                      await disconnectIntegration(card.provider);
                    }}
                  >
                    <button
                      type="submit"
                      className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20 cursor-pointer"
                    >
                      <X className="w-4 h-4" /> Disconnect {card.name}
                    </button>
                  </form>
                ) : (
                  <div className="text-xs text-gray-500 text-center py-2">
                    Ask a workspace admin to manage this connection.
                  </div>
                )
              ) : (
                <a
                  href={card.connectHref}
                  className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-white text-black hover:bg-gray-200"
                >
                  <ExternalLink className="w-4 h-4" /> Connect {card.name}
                </a>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
