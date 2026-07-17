import React, { useState } from "react";
import { Layout as AntLayout, Menu, Button, Avatar, Typography, Space, Badge } from "antd";
import {
  DashboardOutlined,
  UserOutlined,
  ProjectOutlined,
  FileTextOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from "@ant-design/icons";
import { useNavigate, useLocation, Outlet, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { getCurrentUser } from "../lib/auth";
import { api } from "../lib/axios";

const { Sider, Header, Content } = AntLayout;
const { Text } = Typography;

const SIDEBAR_BG = "#002b5e";

const NAV_ITEMS = [
  { key: "/dashboard", icon: <DashboardOutlined />, label: "Dashboard" },
  { key: "/profiles", icon: <UserOutlined />, label: "Profiles" },
  { key: "/jobs", icon: <ProjectOutlined />, label: "Jobs" },
  { key: "/applications", icon: <FileTextOutlined />, label: "Job Applications" },
];

export default function Layout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { data: user } = useQuery({ queryKey: ["currentUser"], queryFn: getCurrentUser });
  const { data: dashboardData } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => api.get("/dashboard").then((r) => r.data),
    refetchInterval: 60_000,
  });
  const activeAppCount: number = dashboardData?.applications?.active_count ?? 0;

  const handleLogout = async () => {
    await api.delete("/logout");
    queryClient.clear();
    navigate("/sign-in");
  };

  const currentPage = NAV_ITEMS.find((item) => location.pathname.startsWith(item.key));
  const selectedKey = currentPage?.key ?? "/dashboard";
  const pageTitle = currentPage?.label ?? "";

  return (
    <AntLayout style={{ height: "100vh", overflow: "hidden" }}>
      <Sider
        collapsed={collapsed}
        collapsedWidth={64}
        style={{ background: SIDEBAR_BG, overflow: "hidden", flexShrink: 0 }}
        trigger={null}
        width={260}
      >
        <div style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          {/* Logo */}
          <div
            style={{
              padding: collapsed ? "16px 8px" : "20px 24px",
              borderBottom: "1px solid rgba(255,255,255,0.1)",
              marginBottom: 8,
              flexShrink: 0,
            }}
          >
            {!collapsed && (
              <Link to="/dashboard" style={{ textDecoration: "none", display: "block" }}>
                <Text style={{ color: "#fff", fontWeight: 700, fontSize: 20, lineHeight: "28px" }}>
                  WK Marketing
                </Text>
              </Link>
            )}
          </div>

          {/* Nav */}
          <div style={{ flex: 1 }}>
            <Menu
              mode="inline"
              selectedKeys={[selectedKey]}
              style={{ background: SIDEBAR_BG, borderRight: 0 }}
              theme="dark"
              items={NAV_ITEMS.map((item) => {
                const isApplications = item.key === "/applications";
                const labelNode = isApplications && activeAppCount > 0 ? (
                  <Link to={item.key} style={{ color: "inherit", display: "flex", alignItems: "center", gap: 8 }}>
                    {item.label}
                    <Badge count={activeAppCount} size="small" style={{ backgroundColor: "#fa8c16" }} />
                  </Link>
                ) : (
                  <Link to={item.key} style={{ color: "inherit" }}>{item.label}</Link>
                );
                return {
                  key: item.key,
                  icon: item.icon,
                  label: labelNode,
                  style: { color: "rgba(255,255,255,0.85)" },
                };
              })}
            />
          </div>

          {/* Footer: collapse toggle */}
          <div
            style={{
              borderTop: "1px solid rgba(255,255,255,0.1)",
              padding: "10px 12px",
              flexShrink: 0,
            }}
          >
            <Button
              type="text"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed(!collapsed)}
              block
              style={{ color: "rgba(255,255,255,0.6)", textAlign: "left" }}
            >
              {!collapsed && "Collapse"}
            </Button>
          </div>
        </div>
      </Sider>

      <AntLayout style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
        <Header
          style={{
            background: "#fff",
            padding: "0 24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottom: "1px solid #f0f0f0",
            height: 52,
            flexShrink: 0,
          }}
        >
          <Text style={{ fontSize: 25, fontWeight: 700, color: "#002b5e" }}>
            {pageTitle}
          </Text>

          <Space>
            <Avatar size="small" icon={<UserOutlined />} style={{ background: SIDEBAR_BG }} />
            {user && (
              <Text style={{ fontSize: 13 }}>
                {user.first_name ?? user.email}
              </Text>
            )}
            <Button type="text" icon={<LogoutOutlined />} onClick={handleLogout} size="small">
              Logout
            </Button>
          </Space>
        </Header>

        <Content style={{ flex: 1, overflowY: "auto", padding: 24, background: "#f5f7fa" }}>
          <Outlet />
        </Content>
      </AntLayout>
    </AntLayout>
  );
}
