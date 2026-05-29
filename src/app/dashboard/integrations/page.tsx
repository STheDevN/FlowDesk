import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { Layout, Hash, Plus, X, Users, GitBranch } from "lucide-react";
import { toggleIntegration } from "@/app/actions/integrations";
import { revalidatePath } from "next/cache";
import { MockConnectButton } from "./MockConnectButton";

export default async function IntegrationsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const integrations = await prisma.integration.findMany({
    where: { userId: user.id }
  });

  const jiraConnected = integrations.some(i => i.provider === "JIRA");
  const slackConnected = integrations.some(i => i.provider === "SLACK");
  const teamsConnected = integrations.some(i => i.provider === "TEAMS");
  const githubConnected = integrations.some(i => i.provider === "GITHUB");

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-2">Integrations</h1>
        <p className="text-gray-400">Connect your workspace tools to export AI-generated reports and tickets directly.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Jira Integration */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-6 flex flex-col h-full">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#0052CC]/10 rounded-xl flex items-center justify-center border border-[#0052CC]/20">
                <Layout className="w-6 h-6 text-[#0052CC]" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Jira Software</h3>
                <p className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full w-fit">Official</p>
              </div>
            </div>
            <div className="text-xs font-bold px-3 py-1 rounded-full border border-white/10 bg-white/5 text-gray-300">
              {jiraConnected ? "Connected" : "Disconnected"}
            </div>
          </div>
          
          <p className="text-sm text-gray-400 leading-relaxed flex-1 mb-6">
            Push AI-generated technical tickets and bugs directly to your Jira backlog with a single click.
          </p>

          {jiraConnected ? (
            <form action={async () => {
              "use server";
              await toggleIntegration(user.id, "JIRA", false);
              revalidatePath("/dashboard/integrations");
            }}>
              <button 
                type="submit"
                className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
              >
                <X className="w-4 h-4" /> Disconnect Jira
              </button>
            </form>
          ) : (
            <MockConnectButton appName="Jira" />
          )}
        </div>

        {/* Slack Integration */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-6 flex flex-col h-full">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#E01E5A]/10 rounded-xl flex items-center justify-center border border-[#E01E5A]/20">
                <Hash className="w-6 h-6 text-[#E01E5A]" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Slack</h3>
                <p className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full w-fit">Official</p>
              </div>
            </div>
            <div className="text-xs font-bold px-3 py-1 rounded-full border border-white/10 bg-white/5 text-gray-300">
              {slackConnected ? "Connected" : "Disconnected"}
            </div>
          </div>
          
          <p className="text-sm text-gray-400 leading-relaxed flex-1 mb-6">
            Automatically broadcast your generated standup updates to your team's #dev channel.
          </p>

          {slackConnected ? (
            <form action={async () => {
              "use server";
              await toggleIntegration(user.id, "SLACK", false);
              revalidatePath("/dashboard/integrations");
            }}>
              <button 
                type="submit"
                className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
              >
                <X className="w-4 h-4" /> Disconnect Slack
              </button>
            </form>
          ) : (
            <MockConnectButton appName="Slack" />
          )}
        </div>

        {/* Microsoft Teams Integration */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-6 flex flex-col h-full">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[#6264A7]/10 rounded-xl flex items-center justify-center border border-[#6264A7]/20">
                <Users className="w-6 h-6 text-[#6264A7]" />
              </div>
              <div>
                <h3 className="font-bold text-lg">Microsoft Teams</h3>
                <p className="text-xs font-semibold text-blue-500 bg-blue-500/10 px-2 py-0.5 rounded-full w-fit">Enterprise</p>
              </div>
            </div>
            <div className="text-xs font-bold px-3 py-1 rounded-full border border-white/10 bg-white/5 text-gray-300">
              {teamsConnected ? "Connected" : "Disconnected"}
            </div>
          </div>
          
          <p className="text-sm text-gray-400 leading-relaxed flex-1 mb-6">
            Broadcast impact reports and executive summaries directly to your team's channel.
          </p>

          {teamsConnected ? (
            <form action={async () => {
              "use server";
              await toggleIntegration(user.id, "TEAMS", false);
              revalidatePath("/dashboard/integrations");
            }}>
              <button 
                type="submit"
                className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
              >
                <X className="w-4 h-4" /> Disconnect Teams
              </button>
            </form>
          ) : (
            <MockConnectButton appName="Teams" />
          )}
        </div>

        {/* GitHub Integration */}
        <div className="bg-card-bg border border-white/5 rounded-2xl p-6 flex flex-col h-full">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gray-500/10 rounded-xl flex items-center justify-center border border-gray-500/20">
                <GitBranch className="w-6 h-6 text-gray-300" />
              </div>
              <div>
                <h3 className="font-bold text-lg">GitHub</h3>
                <p className="text-xs font-semibold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-full w-fit">Official</p>
              </div>
            </div>
            <div className="text-xs font-bold px-3 py-1 rounded-full border border-white/10 bg-white/5 text-gray-300">
              {githubConnected ? "Connected" : "Disconnected"}
            </div>
          </div>
          
          <p className="text-sm text-gray-400 leading-relaxed flex-1 mb-6">
            Push AI-generated technical tickets as GitHub Issues directly to your repository.
          </p>

          {githubConnected ? (
            <form action={async () => {
              "use server";
              await toggleIntegration(user.id, "GITHUB", false);
              revalidatePath("/dashboard/integrations");
            }}>
              <button 
                type="submit"
                className="w-full py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/20"
              >
                <X className="w-4 h-4" /> Disconnect GitHub
              </button>
            </form>
          ) : (
            <MockConnectButton appName="GitHub" />
          )}
        </div>
      </div>
    </div>
  );
}
