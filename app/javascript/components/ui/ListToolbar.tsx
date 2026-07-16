import React, { useState } from "react";
import { Input, Select, Button, Space, Typography } from "antd";
import { SearchOutlined } from "@ant-design/icons";

const { Text } = Typography;

export interface SearchField {
  value: string;
  label: string;
}

interface Props {
  searchFields?: SearchField[];
  onSearch?: (field: string, term: string) => void;
  filters?: React.ReactNode;
  resultCount?: number;
  resultLabel?: string;
  actions?: React.ReactNode;
}

export default function ListToolbar({
  searchFields,
  onSearch,
  filters,
  resultCount,
  resultLabel = "result",
  actions,
}: Props) {
  const [selectedField, setSelectedField] = useState(searchFields?.[0]?.value ?? "");
  const [searchTerm, setSearchTerm] = useState("");

  const handleSearch = () => {
    onSearch?.(selectedField, searchTerm.trim());
  };

  const handleClear = (newVal: string) => {
    setSearchTerm(newVal);
    if (!newVal) onSearch?.(selectedField, "");
  };

  const handleFieldChange = (field: string) => {
    setSelectedField(field);
    setSearchTerm("");
    if (searchTerm.trim()) onSearch?.(field, "");
  };

  const placeholder = searchFields?.find((f) => f.value === selectedField)?.label?.toLowerCase();

  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, gap: 12, flexWrap: "wrap" }}>
      {/* Left: filters + count */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        {filters && <Space>{filters}</Space>}
        {resultCount !== undefined && (
          <Text type="secondary" style={{ fontSize: 12 }}>
            {resultCount} {resultLabel}{resultCount !== 1 ? "s" : ""}
          </Text>
        )}
      </div>

      {/* Right: column selector + input + search button + actions */}
      <Space>
        {searchFields && onSearch && (
          <Space.Compact>
            <Select
              value={selectedField}
              onChange={handleFieldChange}
              options={searchFields.map((f) => ({ value: f.value, label: f.label }))}
              variant="filled"
              style={{ width: 130 }}
            />
            <Input
              placeholder={placeholder ? `Search by ${placeholder}…` : "Search…"}
              value={searchTerm}
              onChange={(e) => handleClear(e.target.value)}
              onPressEnter={handleSearch}
              style={{ width: 200 }}
              allowClear
            />
            <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch} />
          </Space.Compact>
        )}
        {actions}
      </Space>
    </div>
  );
}
