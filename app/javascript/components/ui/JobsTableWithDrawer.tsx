import React, { useState } from "react";
import {
  Table,
  Drawer,
  Descriptions,
  Divider,
  Tag,
  Tooltip,
  Typography,
  Button,
  Spin,
} from "antd";
import { LinkOutlined, SendOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { api } from "../../lib/axios";

const { Text, Paragraph } = Typography;

export interface SharedJob {
  id: number;
  source: string;
  title: string;
  company: string;
  location?: string;
  description?: string;
  full_description?: string;
  apply_url?: string;
  employment_type: string;
  employment_type_label?: string | null;
  remote_type?: string;
  posted_at?: string | null;
  status?: string;
  match_score?: number;
  match_reasons?: string[];
}

interface Props {
  jobs: SharedJob[];
  loading: boolean;
  total: number;
  page: number;
  onPageChange: (page: number) => void;
  emptyText?: React.ReactNode;
  onApply?: (job: SharedJob) => void;
  applyLoading?: boolean;
}

const SOURCE_LABELS: Record<string, string> = { dice: "Dice" };
const SOURCE_COLORS: Record<string, string> = { dice: "cyan" };

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  contract_to_hire: "C2H",
};

function displayType(job: SharedJob): string {
  return job.employment_type_label ?? EMPLOYMENT_LABELS[job.employment_type] ?? job.employment_type ?? "—";
}

export default function JobsTableWithDrawer({ jobs, loading, total, page, onPageChange, emptyText, onApply, applyLoading }: Props) {
  const [selectedJob, setSelectedJob] = useState<SharedJob | null>(null);

  const { data: jobDetail, isLoading: detailLoading } = useQuery<SharedJob>({
    queryKey: ["jobs", selectedJob?.id],
    queryFn: () => api.get(`/jobs/${selectedJob!.id}.json`).then((r) => r.data),
    enabled: !!selectedJob,
    staleTime: 0,
  });

  const columns = [
    {
      title: "Title",
      dataIndex: "title",
      key: "title",
      width: 360,
      render: (title: string, record: SharedJob) => (
        <Button
          type="link"
          style={{ padding: 0, textAlign: "left", height: "auto", whiteSpace: "normal", lineHeight: 1.5 }}
          onClick={() => setSelectedJob(record)}
        >
          {title}
        </Button>
      ),
    },
    {
      title: "Company",
      dataIndex: "company",
      key: "company",
      width: 180,
      render: (v: string) => v || <Text type="secondary">—</Text>,
    },
    {
      title: "Type",
      key: "employment_type",
      width: 130,
      render: (_: unknown, record: SharedJob) => {
        const label = displayType(record);
        return (
          <Tooltip title={label}>
            <Tag style={{ maxWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", display: "inline-block" }}>
              {label}
            </Tag>
          </Tooltip>
        );
      },
    },
    {
      title: "Source",
      dataIndex: "source",
      key: "source",
      width: 80,
      render: (v: string) => <Tag color={SOURCE_COLORS[v] ?? "default"}>{SOURCE_LABELS[v] ?? v}</Tag>,
    },
    {
      title: "Posted",
      dataIndex: "posted_at",
      key: "posted_at",
      width: 110,
      render: (v: string) => v ? new Date(v).toLocaleDateString() : <Text type="secondary">—</Text>,
    },
  ];

  return (
    <>
      <Table
        size="small"
        scroll={{ x: 720 }}
        columns={columns}
        dataSource={jobs}
        rowKey="id"
        loading={loading}
        locale={{ emptyText: emptyText ?? "No jobs found" }}
        pagination={{
          current: page,
          pageSize: 25,
          total,
          onChange: onPageChange,
          showSizeChanger: false,
        }}
      />

      <Drawer
        title={selectedJob?.title ?? ""}
        placement="right"
        styles={{
          wrapper: { width: 560 },
          body: { padding: 0, display: "flex", flexDirection: "column", overflow: "hidden" },
        }}
        open={!!selectedJob}
        onClose={() => setSelectedJob(null)}
        footer={
          onApply && selectedJob ? (
            <div style={{ textAlign: "right" }}>
              <Button
                type="primary"
                icon={<SendOutlined />}
                loading={applyLoading}
                onClick={() => { onApply(selectedJob); setSelectedJob(null); }}
              >
                Apply with this Profile
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedJob && (
          <div style={{ flex: 1, overflowY: "auto", padding: 24, minHeight: 0 }}>
            <Descriptions column={1} size="small" bordered>
              <Descriptions.Item label="Company">{selectedJob.company || "—"}</Descriptions.Item>
              {selectedJob.location && (
                <Descriptions.Item label="Location">{selectedJob.location}</Descriptions.Item>
              )}
              <Descriptions.Item label="Employment Type">{displayType(selectedJob)}</Descriptions.Item>
              <Descriptions.Item label="Source">
                <Tag color={SOURCE_COLORS[selectedJob.source] ?? "default"}>
                  {SOURCE_LABELS[selectedJob.source] ?? selectedJob.source}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Posted">
                {selectedJob.posted_at ? new Date(selectedJob.posted_at).toLocaleDateString() : "—"}
              </Descriptions.Item>
              {selectedJob.apply_url && (
                <Descriptions.Item label="Job Listing">
                  <a href={selectedJob.apply_url} target="_blank" rel="noopener noreferrer">
                    <LinkOutlined style={{ marginRight: 6 }} />
                    View on {SOURCE_LABELS[selectedJob.source] ?? selectedJob.source}
                  </a>
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider>
              <Text style={{ fontSize: 12, fontWeight: 600, color: "#888" }}>Summary</Text>
            </Divider>

            {detailLoading ? (
              <div style={{ textAlign: "center", padding: "24px 0" }}>
                <Spin size="small" />
              </div>
            ) : (() => {
              const desc = jobDetail?.full_description || jobDetail?.description || selectedJob.description;
              return desc ? (
                <Paragraph
                  ellipsis={{ rows: 8, expandable: true, symbol: "Show more" }}
                  style={{ fontSize: 13, lineHeight: 1.75, color: "#333", whiteSpace: "pre-wrap", textAlign: "justify" }}
                >
                  {desc}
                </Paragraph>
              ) : (
                <Text type="secondary">No summary available.</Text>
              );
            })()}
          </div>
        )}
      </Drawer>
    </>
  );
}
