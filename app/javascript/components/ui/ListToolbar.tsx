import React from "react";
import { Input, Space } from "antd";
import { SearchOutlined } from "@ant-design/icons";

interface Props {
  search?: string;
  onSearchChange?: (value: string) => void;
  searchPlaceholder?: string;
  filters?: React.ReactNode;
}

export default function ListToolbar({ search, onSearchChange, searchPlaceholder = "Search…", filters }: Props) {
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
    </div>
  );
}
