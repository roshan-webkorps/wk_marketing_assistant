import React from "react";
import { Typography, Space } from "antd";

const { Title } = Typography;

interface Props {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}

export default function PageHeader({ title, subtitle, actions }: Props) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        marginBottom: 20,
      }}
    >
      <div>
        <Title level={4} style={{ margin: 0 }}>
          {title}
        </Title>
        {subtitle && (
          <p style={{ margin: "4px 0 0", color: "#666", fontSize: 13 }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <Space>{actions}</Space>}
    </div>
  );
}
