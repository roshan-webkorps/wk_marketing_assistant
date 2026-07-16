import React, { useState } from "react";
import { Table, Button, Select, Popconfirm, Space, Typography } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/axios";
import PageHeader from "../components/ui/PageHeader";
import ListToolbar from "../components/ui/ListToolbar";
import StatusTag from "../components/StatusTag";
import TableEmptyState from "../components/ui/TableEmptyState";

const { Text } = Typography;

interface Profile {
  id: number;
  name: string;
  primary_skill: string;
  experience_years: number;
  location: string;
  status: string;
  parse_status: string;
  created_at: string;
}

interface ProfilesResponse {
  profiles: Profile[];
  meta: { total: number; page: number; per_page: number };
}

export default function ProfilesList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery<ProfilesResponse>({
    queryKey: ["profiles", { search, status: statusFilter, page }],
    queryFn: async () => {
      const params: Record<string, string | number> = { page };
      if (search) params.search = search;
      if (statusFilter) params.status = statusFilter;
      const res = await api.get("/profiles", { params });
      return res.data;
    },
  });

  const archiveMutation = useMutation({
    mutationFn: (id: number) => api.patch(`/profiles/${id}/archive`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["profiles"] }),
  });

  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name: string, record: Profile) => (
        <Button type="link" style={{ padding: 0 }} onClick={() => navigate(`/profiles/${record.id}`)}>
          {name || <Text type="secondary">Unnamed</Text>}
        </Button>
      ),
    },
    {
      title: "Primary Skill",
      dataIndex: "primary_skill",
      key: "primary_skill",
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: "Experience",
      dataIndex: "experience_years",
      key: "experience_years",
      width: 110,
      render: (v: number) => v ? `${v} yrs` : <Text type="secondary">—</Text>,
    },
    {
      title: "Location",
      dataIndex: "location",
      key: "location",
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (v: string) => <StatusTag status={v} />,
    },
    {
      title: "Parse",
      dataIndex: "parse_status",
      key: "parse_status",
      width: 120,
      render: (v: string) => <StatusTag status={v} />,
    },
    {
      title: "Created",
      dataIndex: "created_at",
      key: "created_at",
      width: 120,
      render: (v: string) => new Date(v).toLocaleDateString(),
    },
    {
      title: "",
      key: "actions",
      width: 140,
      render: (_: unknown, record: Profile) => (
        <Space>
          <Button size="small" onClick={() => navigate(`/profiles/${record.id}`)}>
            View
          </Button>
          {record.status === "active" && (
            <Popconfirm
              title="Archive this profile?"
              onConfirm={() => archiveMutation.mutate(record.id)}
              okText="Archive"
              okButtonProps={{ danger: true }}
            >
              <Button size="small" danger>
                Archive
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Profiles"
        subtitle="Manage consultant profiles"
        actions={
          <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/profiles/new")}>
            New Profile
          </Button>
        }
      />

      <ListToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); setPage(1); }}
        searchPlaceholder="Search name, skill, location…"
        filters={
          <Select
            placeholder="All statuses"
            allowClear
            style={{ width: 140 }}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            options={[
              { label: "Active", value: "active" },
              { label: "Archived", value: "archived" },
            ]}
          />
        }
        resultCount={data?.meta?.total}
        resultLabel="profile"
      />

      <Table
        size="small"
        columns={columns}
        dataSource={data?.profiles ?? []}
        rowKey="id"
        loading={isLoading}
        locale={{
          emptyText: (
            <TableEmptyState
              description="No profiles yet"
              action={
                <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/profiles/new")}>
                  Upload First Resume
                </Button>
              }
            />
          ),
        }}
        pagination={{
          current: page,
          pageSize: 25,
          total: data?.meta?.total ?? 0,
          onChange: setPage,
          showSizeChanger: false,
        }}
      />
    </div>
  );
}
