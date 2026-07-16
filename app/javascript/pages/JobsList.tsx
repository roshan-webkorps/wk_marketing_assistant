import React, { useState } from "react";
import {
  Table,
  Button,
  Select,
  Space,
  Tag,
  Typography,
  Drawer,
  Descriptions,
  Divider,
} from "antd";
import { LinkOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/axios";
import PageHeader from "../components/ui/PageHeader";
import ListToolbar from "../components/ui/ListToolbar";
import TableEmptyState from "../components/ui/TableEmptyState";

const { Text, Paragraph } = Typography;

const DESCRIPTION_LABELS = [
  "Title",
  "Location",
  "Duration",
  "About the Role",
  "About the Company",
  "About Us",
  "Responsibilities",
  "Key Responsibilities",
  "Requirements",
  "Qualifications",
  "Skills",
  "Benefits",
  "Compensation",
  "Salary",
  "Pay Range",
  "Experience",
  "Education",
  "Employment Type",
  "Job Type",
  "Remote",
  "Overview",
  "Summary",
];

function parseDescription(text: string): Array<{ label: string | null; content: string }> {
  if (!text) return [];
  const pattern = new RegExp(`(${DESCRIPTION_LABELS.join("|")})\\s*:`, "gi");
  const matches = [...text.matchAll(pattern)];
  if (matches.length === 0) return [{ label: null, content: text }];

  const sections: Array<{ label: string | null; content: string }> = [];
  if ((matches[0].index ?? 0) > 0) {
    const before = text.slice(0, matches[0].index).trim();
    if (before) sections.push({ label: null, content: before });
  }
  for (let i = 0; i < matches.length; i++) {
    const m = matches[i];
    const start = (m.index ?? 0) + m[0].length;
    const end = i + 1 < matches.length ? (matches[i + 1].index ?? text.length) : text.length;
    sections.push({ label: m[1], content: text.slice(start, end).trim() });
  }
  return sections;
}

interface Job {
  id: number;
  source: string;
  title: string;
  company: string;
  location: string;
  description: string;
  apply_url: string;
  employment_type: string;
  remote_type: string;
  posted_at: string | null;
  status: string;
}

interface JobsResponse {
  jobs: Job[];
  meta: { total: number; page: number; per_page: number };
}

const SOURCE_COLORS: Record<string, string> = {
  adzuna: "blue",
  jsearch: "purple",
  dice: "cyan",
};

const REMOTE_COLORS: Record<string, string> = {
  remote: "green",
  hybrid: "gold",
  onsite: "default",
};

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  contract_to_hire: "C2H",
};

export default function JobsList() {
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string | undefined>(undefined);
  const [employmentFilter, setEmploymentFilter] = useState<string | undefined>(undefined);
  const [remoteFilter, setRemoteFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);

  const { data, isLoading } = useQuery<JobsResponse>({
    queryKey: ["jobs", { search, source: sourceFilter, employment_type: employmentFilter, remote_type: remoteFilter, page }],
    queryFn: async () => {
      const params: Record<string, string | number> = { page };
      if (search) params.q = search;
      if (sourceFilter) params.source = sourceFilter;
      if (employmentFilter) params.employment_type = employmentFilter;
      if (remoteFilter) params.remote_type = remoteFilter;
      const res = await api.get("/jobs", { params });
      return res.data;
    },
  });

  const resetPage = () => setPage(1);

  const columns = [
    {
      title: "Title",
      dataIndex: "title",
      key: "title",
      render: (title: string, record: Job) => (
        <Button type="link" style={{ padding: 0, textAlign: "left", height: "auto", whiteSpace: "normal" }} onClick={() => setSelectedJob(record)}>
          {title}
        </Button>
      ),
    },
    {
      title: "Company",
      dataIndex: "company",
      key: "company",
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: "Location",
      dataIndex: "location",
      key: "location",
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: "Remote",
      dataIndex: "remote_type",
      key: "remote_type",
      width: 90,
      render: (v: string) => (
        <Tag color={REMOTE_COLORS[v] ?? "default"}>{v ?? "—"}</Tag>
      ),
    },
    {
      title: "Type",
      dataIndex: "employment_type",
      key: "employment_type",
      width: 110,
      render: (v: string) => (
        <Tag>{EMPLOYMENT_LABELS[v] ?? v ?? "—"}</Tag>
      ),
    },
    {
      title: "Source",
      dataIndex: "source",
      key: "source",
      width: 90,
      render: (v: string) => (
        <Tag color={SOURCE_COLORS[v] ?? "default"}>{v}</Tag>
      ),
    },
    {
      title: "Posted",
      dataIndex: "posted_at",
      key: "posted_at",
      width: 110,
      render: (v: string) => v ? new Date(v).toLocaleDateString() : <Text type="secondary">—</Text>,
    },
    {
      title: "",
      key: "actions",
      width: 70,
      render: (_: unknown, record: Job) => (
        <Button size="small" onClick={() => setSelectedJob(record)}>View</Button>
      ),
    },
  ];

  return (
    <div>
      <PageHeader title="Jobs" subtitle="Imported job listings from all sources" />

      <ListToolbar
        search={search}
        onSearchChange={(v) => { setSearch(v); resetPage(); }}
        searchPlaceholder="Search title, company, location…"
        filters={
          <Space>
            <Select
              placeholder="All sources"
              allowClear
              style={{ width: 130 }}
              value={sourceFilter}
              onChange={(v) => { setSourceFilter(v); resetPage(); }}
              options={[
                { label: "Adzuna", value: "adzuna" },
                { label: "JSearch", value: "jsearch" },
                { label: "Dice", value: "dice" },
              ]}
            />
            <Select
              placeholder="Employment type"
              allowClear
              style={{ width: 150 }}
              value={employmentFilter}
              onChange={(v) => { setEmploymentFilter(v); resetPage(); }}
              options={[
                { label: "Full Time", value: "full_time" },
                { label: "Part Time", value: "part_time" },
                { label: "Contract", value: "contract" },
                { label: "Contract to Hire", value: "contract_to_hire" },
              ]}
            />
            <Select
              placeholder="Remote type"
              allowClear
              style={{ width: 130 }}
              value={remoteFilter}
              onChange={(v) => { setRemoteFilter(v); resetPage(); }}
              options={[
                { label: "Remote", value: "remote" },
                { label: "Hybrid", value: "hybrid" },
                { label: "Onsite", value: "onsite" },
              ]}
            />
          </Space>
        }
        resultCount={data?.meta?.total}
        resultLabel="job"
      />

      <Table
        size="small"
        columns={columns}
        dataSource={data?.jobs ?? []}
        rowKey="id"
        loading={isLoading}
        locale={{
          emptyText: (
            <TableEmptyState
              description="No jobs imported yet"
              action={
                <Text type="secondary" style={{ fontSize: 12 }}>
                  Run <code>rails jobs:import_all</code> to pull from all sources
                </Text>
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

      <Drawer
        title={selectedJob?.title ?? ""}
        placement="right"
        styles={{
          wrapper: { width: 600 },
          body: { padding: 0, display: "flex", flexDirection: "column", overflow: "hidden" },
        }}
        open={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        extra={
          selectedJob?.apply_url ? (
            <Button
              type="primary"
              icon={<LinkOutlined />}
              href={selectedJob.apply_url}
              target="_blank"
            >
              Apply
            </Button>
          ) : null
        }
      >
        {selectedJob && (
          <div style={{ flex: 1, overflowY: "auto", padding: 24, minHeight: 0 }}>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Company">{selectedJob.company || "—"}</Descriptions.Item>
              <Descriptions.Item label="Location">{selectedJob.location || "—"}</Descriptions.Item>
              <Descriptions.Item label="Remote">
                <Tag color={REMOTE_COLORS[selectedJob.remote_type] ?? "default"}>{selectedJob.remote_type ?? "—"}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Employment Type">
                <Tag>{EMPLOYMENT_LABELS[selectedJob.employment_type] ?? selectedJob.employment_type ?? "—"}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Source">
                <Tag color={SOURCE_COLORS[selectedJob.source] ?? "default"}>{selectedJob.source}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Posted">
                {selectedJob.posted_at ? new Date(selectedJob.posted_at).toLocaleDateString() : "—"}
              </Descriptions.Item>
            </Descriptions>

            <Divider>
              <Text style={{ fontSize: 12, fontWeight: 600, color: "#888" }}>Description</Text>
            </Divider>

            {!selectedJob.description ? (
              <Text type="secondary">No description available.</Text>
            ) : (
              parseDescription(selectedJob.description).map((section, idx) => (
                <div key={idx} style={{ marginBottom: 16 }}>
                  {section.label && (
                    <Text style={{
                      display: "block",
                      fontSize: 11,
                      fontWeight: 700,
                      textTransform: "uppercase",
                      letterSpacing: "0.06em",
                      color: "#1890ff",
                      marginBottom: 4,
                    }}>
                      {section.label}
                    </Text>
                  )}
                  <Paragraph style={{
                    fontSize: 13,
                    lineHeight: 1.75,
                    color: "#333",
                    marginBottom: 0,
                    whiteSpace: "pre-wrap",
                  }}>
                    {section.content}
                  </Paragraph>
                </div>
              ))
            )}
          </div>
        )}
      </Drawer>
    </div>
  );
}
