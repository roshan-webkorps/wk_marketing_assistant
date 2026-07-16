import React from "react";
import { Table, Typography } from "antd";
import { Link } from "react-router-dom";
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
  const linkState = { from: fromPath, tab: fromTab };

  const profileColumn = {
    title: "Profile",
    key: "profile",
    width: 200,
    render: (_: unknown, r: ApplicationRow) => (
      <Link to={`/profiles/${r.profile.id}`} state={linkState}>{r.profile.name}</Link>
    ),
  };

  const columns = [
    {
      title: "Application",
      key: "id",
      width: 120,
      render: (_: unknown, r: ApplicationRow) => (
        <Link to={`/applications/${r.id}`} state={linkState}>#{r.id}</Link>
      ),
    },
    ...(hideProfileColumn ? [] : [profileColumn]),
    {
      title: "Job",
      key: "job_title",
      width: 240,
      render: (_: unknown, r: ApplicationRow) => <Text>{r.job.title}</Text>,
    },
    {
      title: "Company",
      key: "company",
      width: 200,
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
      scroll={{ x: hideProfileColumn ? 860 : 1060 }}
      columns={columns}
      dataSource={applications}
      rowKey="id"
      loading={loading}
      locale={{ emptyText: emptyText ?? defaultEmpty }}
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
