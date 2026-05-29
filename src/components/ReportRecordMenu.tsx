"use client";

import { RecordMenu } from "@/components/RecordMenu";
import { deleteReport, renameReport } from "@/app/actions/records";

export function ReportRecordMenu({ reportId, currentTitle }: { reportId: string; currentTitle: string }) {
  return (
    <RecordMenu
      recordId={reportId}
      currentTitle={currentTitle}
      onDelete={deleteReport}
      onRename={renameReport}
    />
  );
}
