import React from "react";
import { Input, Space, Typography } from "antd";
import { SearchOutlined } from "@ant-design/icons";

const { Text } = Typography;

interface Props {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
  resultCount?: number;
  resultLabel?: string;
}

export default function ListToolbar({
  search,
  onSearchChange,
  searchPlaceholder = "Search…",
  filters,
  resultCount,
  resultLabel = "result",
}: Props) {
  return (
    <div style={{ display: "flex", gap: 12, marginBottom: 16, alignItems: "center" }}>
      {onSearchChange && (
        <Input
          prefix={<SearchOutlined />}
          placeholder={searchPlaceholder}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          style={{ width: 260 }}
          allowClear
        />
      )}
      {filters && <Space>{filters}</Space>}
      {resultCount !== undefined && (
        <Text type="secondary" style={{ fontSize: 12, marginLeft: "auto" }}>
          {resultCount} {resultLabel}{resultCount !== 1 ? "s" : ""}
        </Text>
      )}
    </div>
  );
}
