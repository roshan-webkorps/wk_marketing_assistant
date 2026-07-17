import React from "react";
import { Table, Typography } from "antd";
import { useNavigate } from "react-router-dom";
import StatusTag from "../StatusTag";
import TableEmptyState from "./TableEmptyState";

const { Text } = Typography;

export interface ApplicationRow {
  id: number;
  status: string;
  applied_at: string | null;
  created_at: string;
  profile: { id: number; name: string; primary_skill: string };
  job: { id: number; title: string; company: string };
}

interface Props {
  applications: ApplicationRow[];
  loading: boolean;
  total: number;
  page: number;
  onPageChange: (page: number) => void;
  emptyText?: React.ReactNode;
  hideProfileColumn?: boolean;
  fromPath?: string;
  fromTab?: string;
}

export default function ApplicationsTable({
  applications,
  loading,
  total,
  page,
  onPageChange,
  emptyText,
  hideProfileColumn,
  fromPath,
  fromTab,
}: Props) {
  const navigate = useNavigate();
  const rowState = { from: fromPath, tab: fromTab };

  const profileColumn = {
    title: "Profile",
    key: "profile",
    width: 200,
    render: (_: unknown, r: ApplicationRow) => <Text>{r.profile.name}</Text>,
  };

  const columns = [
    ...(hideProfileColumn ? [] : [profileColumn]),
    {
      title: "Job",
      key: "job_title",
      width: 280,
      render: (_: unknown, r: ApplicationRow) => <Text>{r.job.title}</Text>,
    },
    {
      title: "Company",
      key: "company",
      width: 180,
      render: (_: unknown, r: ApplicationRow) =>
        r.job.company || <Text type="secondary">—</Text>,
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      width: 180,
      render: (v: string) => <StatusTag status={v} />,
    },
    {
      title: "Applied",
      dataIndex: "applied_at",
      key: "applied_at",
      width: 120,
      render: (v: string | null) =>
        v ? new Date(v).toLocaleDateString() : <Text type="secondary">—</Text>,
    },
  ];

  const defaultEmpty = (
    <TableEmptyState description="No job applications yet. Open a profile, find a matching job, and click Apply." />
  );

  return (
    <Table
      size="small"
      scroll={{ x: hideProfileColumn ? 760 : 960 }}
      columns={columns}
      dataSource={applications}
      rowKey="id"
      loading={loading}
      locale={{ emptyText: emptyText ?? defaultEmpty }}
      onRow={(r) => ({
        onClick: () => navigate(`/applications/${r.id}`, { state: rowState }),
        style: { cursor: "pointer" },
      })}
      pagination={{
        current: page,
        pageSize: 25,
        total,
        onChange: onPageChange,
        showSizeChanger: false,
      }}
    />
  );
}
