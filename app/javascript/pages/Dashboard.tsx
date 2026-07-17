import React, { useEffect } from "react";
import { Card, Col, Row, Typography, Spin } from "antd";
import {
  UserOutlined,
  ProjectOutlined,
  FileTextOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/axios";

const { Text, Title } = Typography;

interface DashboardStats {
  profiles: {
    total: number;
    active: number;
    archived: number;
  };
  jobs: {
    total: number;
    by_source: Record<string, number>;
  };
  applications: {
    total: number;
    active_count: number;
  };
}

interface KpiCardProps {
  title: string;
  value: number | string;
  subtitle: string;
  icon: React.ReactNode;
  color: string;
  onClick?: () => void;
}

function KpiCard({ title, value, subtitle, icon, color, onClick }: KpiCardProps) {
  return (
    <Card
      hoverable={!!onClick}
      onClick={onClick}
      style={{ cursor: onClick ? "pointer" : "default" }}
      styles={{ body: { padding: "20px 24px" } }}
    >
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div>
          <Text style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", color: "#888" }}>
            {title}
          </Text>
          <Title level={2} style={{ margin: "6px 0 4px", color, lineHeight: 1 }}>
            {value}
          </Title>
          <Text type="secondary" style={{ fontSize: 12 }}>{subtitle}</Text>
        </div>
        <div
          style={{
            width: 44,
            height: 44,
            borderRadius: 8,
            background: `${color}18`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
            color,
            flexShrink: 0,
          }}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  useEffect(() => { document.title = "Dashboard | WK Marketing"; }, []);

  const { data, isLoading } = useQuery<DashboardStats>({
    queryKey: ["dashboard"],
    queryFn: async () => (await api.get("/dashboard")).data,
  });

  const p = data?.profiles;

  return (
    <div>
      {isLoading ? (
        <div style={{ textAlign: "center", padding: 60 }}>
          <Spin size="large" />
        </div>
      ) : (
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <KpiCard
              title="Total Profiles"
              value={p?.total ?? 0}
              subtitle="All consultant profiles"
              icon={<UserOutlined />}
              color="#002b5e"
              onClick={() => navigate("/profiles")}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <KpiCard
              title="Active Profiles"
              value={p?.active ?? 0}
              subtitle="Currently active"
              icon={<CheckCircleOutlined />}
              color="#52c41a"
              onClick={() => navigate("/profiles?status=active")}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <KpiCard
              title="Active Jobs"
              value={data?.jobs?.total ?? "—"}
              subtitle="Jobs imported from all sources"
              icon={<ProjectOutlined />}
              color="#1890ff"
              onClick={() => navigate("/jobs")}
            />
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <KpiCard
              title="Job Applications"
              value={data?.applications?.total ?? 0}
              subtitle="Total applications tracked"
              icon={<FileTextOutlined />}
              color="#722ed1"
              onClick={() => navigate("/applications")}
            />
          </Col>
        </Row>
      )}
    </div>
  );
}
