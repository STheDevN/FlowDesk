import { redirect } from "next/navigation";
import { Workflow } from "lucide-react";
import { getActiveWorkspace, getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { WorkflowsClient, type SerializedWorkflowRule } from "./WorkflowsClient";

export const dynamic = "force-dynamic";

export default async function WorkflowsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { workspace, role } = await getActiveWorkspace(user.id);
  const canManage = role === "OWNER" || role === "ADMIN";

  const rules = await prisma.workflowRule.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
  });

  const serialized: SerializedWorkflowRule[] = rules.map((r) => ({
    id: r.id,
    name: r.name,
    trigger: r.trigger,
    actions: Array.isArray(r.actions)
      ? r.actions.filter((x): x is string => typeof x === "string")
      : [],
    enabled: r.enabled,
    createdAt: r.createdAt.toISOString(),
  }));

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold mb-2 flex items-center gap-2">
          <Workflow className="w-6 h-6 text-primary" />
          Workflow Automation
        </h1>
        <p className="text-gray-400 text-sm">
          Define rules that link meetings, Jira, GitHub, Confluence, Slack, and Microsoft Teams
          through your Approval Queue. Scheduled sync endpoint:{" "}
          <code className="text-xs text-gray-300">POST /api/cron/weekly-sync</code> (authenticated
          with <code className="text-xs text-gray-300">CRON_SECRET</code>).
        </p>
      </div>

      <WorkflowsClient rules={serialized} canManage={canManage} />
    </div>
  );
}
