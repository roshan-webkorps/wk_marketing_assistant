import React, { useState } from "react";
import { Layout as AntLayout, Menu, Button, Avatar, Typography, Space } from "antd";
import {
  DashboardOutlined,
  UserOutlined,
  ProjectOutlined,
  FileTextOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation, Outlet } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser } from "../lib/auth";
import { api } from "../lib/axios";

const { Sider, Header, Content } = AntLayout;
const { Text } = Typography;

const SIDEBAR_BG = "#002b5e";

const navItems = [
  { key: "/dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
  { key: "/profiles", icon: <UserOutlined />, label: "Profiles" },
  { key: "/jobs", icon: <ProjectOutlined />, label: "Jobs" },
  { key: "/applications", icon: <FileTextOutlined />, label: "Applications" },
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: getCurrentUser });

  const handleLogout = async () => {
    await api.delete("/logout");
    queryClient.clear();
    navigate("/sign-in");
  };

  const selectedKey = navItems.find((item) => location.pathname.startsWith(item.key))?.key ?? "/dashboard";

  return (
    <AntLayout style={{ minHeight: "100vh" }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        style={{ background: SIDEBAR_BG }}
        trigger={null}
        width={220}
      >
        <div
          style={{
            padding: collapsed ? "16px 8px" : "16px 20px",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
            marginBottom: 8,
          }}
        >
          {!collapsed && (
            <Text style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>
              WK Marketing
            </Text>
          )}
        </div>

        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          style={{ background: SIDEBAR_BG, borderRight: 0 }}
          theme="dark"
          items={navItems.map((item) => ({
            key: item.key,
            icon: item.icon,
            label: item.label,
            onClick: () => navigate(item.key),
            style: { color: "rgba(255,255,255,0.85)" },
          }))}
        />
      </Sider>

      <AntLayout>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #f0f0f0",
            height: 52,
          }}
        >
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
          />

          <Space>
            <Avatar size="small" icon={<UserOutlined />} style={{ background: SIDEBAR_BG }} />
            {user && (
              <Text style={{ fontSize: 13 }}>
                {user.first_name ?? user.email}
              </Text>
            )}
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} size="small">
              {!collapsed && "Logout"}
            </Button>
          </Space>
        </Header>

        <Content style={{ padding: 24, background: "#f5f7fa", overflowY: "auto" }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
