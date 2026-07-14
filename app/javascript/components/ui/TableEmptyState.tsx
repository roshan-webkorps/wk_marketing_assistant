import React from "react";
import { Empty } from "antd";

interface Props {
  description?: string;
  action?: React.ReactNode;
}

export default function TableEmptyState({ description, action }: Props) {
  return (
    <Empty
      description={description ?? "No data"}
      image={Empty.PRESENTED_IMAGE_SIMPLE}
    >
      {action}
    </Empty>
  );
}
