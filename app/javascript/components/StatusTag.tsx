import React from "react";
import { Tag } from "antd";

const STATUS_COLORS: Record<string, string> = {
  active: "green",
  archived: "default",
  pending: "blue",
  processing: "processing",
  completed: "green",
  failed: "red",
  saved: "default",
  resume_generated: "blue",
  applied: "cyan",
  interview: "purple",
  offer: "green",
  rejected: "red",
  closed: "default",
  inactive: "default",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  archived: "Archived",
  pending: "Pending",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
  saved: "Saved",
  resume_generated: "Resume Generated",
  applied: "Applied",
  interview: "Interview",
  offer: "Offer",
  rejected: "Rejected",
  closed: "Closed",
  inactive: "Inactive",
};

interface Props {
  status: string;
}

export default function StatusTag({ status }: Props) {
  return (
    <Tag color={STATUS_COLORS[status] ?? "default"}>
      {STATUS_LABELS[status] ?? status}
    </Tag>
  );
}
