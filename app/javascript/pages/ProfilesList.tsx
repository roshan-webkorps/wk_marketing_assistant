import React, { useState, useEffect } from "react";
import { Table, Button, Select, Card, Typography, Skeleton } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/axios";
import ListToolbar from "../components/ui/ListToolbar";
import StatusTag from "../components/StatusTag";
import TableEmptyState from "../components/ui/TableEmptyState";
import ProfileNewModal from "../components/ProfileNewModal";

const { Text } = Typography;

interface Profile {
  id: number;
  name: string;
  email: string;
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
  const [searchField, setSearchField] = useState("name");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [newModalOpen, setNewModalOpen] = useState(false);

  useEffect(() => { document.title = "Profiles | WK Marketing"; }, []);

  const { data, isLoading } = useQuery<ProfilesResponse>({
    queryKey: ["profiles", { searchField, searchTerm, status: statusFilter, page }],
    queryFn: async () => {
      const params: Record<string, string | number> = { page };
      if (searchTerm) { params.q = searchTerm; params.search_field = searchField; }
      if (statusFilter) params.status = statusFilter;
      const res = await api.get("/profiles", { params });
      return res.data;
    },
  });

  const columns = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (name: string, record: Profile) => (
        <Link to={`/profiles/${record.id}`}>
          {name || <Text type="secondary">Unnamed</Text>}
        </Link>
      ),
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
      render: (v: string) => v || <Text type="secondary">—</Text>,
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
      title: "Created",
      dataIndex: "created_at",
      key: "created_at",
      width: 120,
      render: (v: string) => new Date(v).toLocaleDateString(),
    },
  ];

  return (
    <div>
      <ProfileNewModal open={newModalOpen} onClose={() => setNewModalOpen(false)} />

      <Card style={{ borderRadius: 8 }}>
        <ListToolbar
          searchFields={[
            { value: "name", label: "Name" },
            { value: "email", label: "Email" },
            { value: "primary_skill", label: "Skill" },
            { value: "location", label: "Location" },
          ]}
          onSearch={(field, term) => { setSearchField(field); setSearchTerm(term); setPage(1); }}
          actions={
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setNewModalOpen(true)}>
              New Profile
            </Button>
          }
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


        {isLoading && !data ? (
          <Skeleton active paragraph={{ rows: 8 }} style={{ padding: "16px 0" }} />
        ) : (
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
                  <Button type="primary" icon={<PlusOutlined />} onClick={() => setNewModalOpen(true)}>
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
        )}
      </Card>
    </div>
  );
}
