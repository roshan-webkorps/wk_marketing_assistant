import React from "react";
import { Card, Col, Row, Statistic, Typography } from "antd";
import {
  UserOutlined,
  ProjectOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import PageHeader from "../components/ui/PageHeader";

const { Text } = Typography;

export default function Dashboard() {
  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Overview of your marketing assistant activity"
      />

      <Row gutter={[16, 16]}>
        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Profiles"
              value="—"
              prefix={<UserOutlined style={{ color: "#002b5e" }} />}
              valueStyle={{ color: "#002b5e" }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Consultant profiles created
            </Text>
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Active Jobs"
              value="—"
              prefix={<ProjectOutlined style={{ color: "#1890ff" }} />}
              valueStyle={{ color: "#1890ff" }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Jobs imported from all sources
            </Text>
          </Card>
        </Col>

        <Col xs={24} sm={8}>
          <Card>
            <Statistic
              title="Applications"
              value="—"
              prefix={<FileTextOutlined style={{ color: "#52c41a" }} />}
              valueStyle={{ color: "#52c41a" }}
            />
            <Text type="secondary" style={{ fontSize: 12 }}>
              Total applications tracked
            </Text>
          </Card>
        </Col>
      </Row>
    </div>
  );
}
