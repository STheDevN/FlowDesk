"use client";

import { RecordMenu } from "@/components/RecordMenu";
import { deleteMeeting, renameMeeting } from "@/app/actions/records";

export function MeetingRecordMenu({ meetingId, currentTitle }: { meetingId: string; currentTitle: string }) {
  return (
    <RecordMenu
      recordId={meetingId}
      currentTitle={currentTitle}
      onDelete={deleteMeeting}
      onRename={renameMeeting}
    />
  );
}
