import React, { useState, useEffect } from "react";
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
  Form,
  Input,
  Select,
  Space,
  Popconfirm,
} from "antd";
import { LinkOutlined, SendOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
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
  expires_at?: string | null;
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
  showActions?: boolean;
}

const SOURCE_LABELS: Record<string, string> = { dice: "Dice", manual: "Manual" };
const SOURCE_COLORS: Record<string, string> = { dice: "cyan", manual: "purple" };
const SOURCE_LINK_LABELS: Record<string, string> = { dice: "Dice" };

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  contract_to_hire: "C2H",
};

const EMPLOYMENT_OPTIONS = [
  { label: "Full Time", value: "full_time" },
  { label: "Part Time", value: "part_time" },
  { label: "Contract", value: "contract" },
  { label: "Contract to Hire", value: "contract_to_hire" },
];

const REMOTE_OPTIONS = [
  { label: "Remote", value: "remote" },
  { label: "Hybrid", value: "hybrid" },
  { label: "Onsite", value: "onsite" },
];

const STATUS_OPTIONS = [
  { label: "Active", value: "active" },
  { label: "Expired", value: "expired" },
];

function toDateInput(v?: string | null): string {
  if (!v) return "";
  return v.split("T")[0];
}

function displayType(job: SharedJob): string {
  return job.employment_type_label ?? EMPLOYMENT_LABELS[job.employment_type] ?? job.employment_type ?? "—";
}

export default function JobsTableWithDrawer({
  jobs, loading, total, page, onPageChange, emptyText, onApply, applyLoading, showActions,
}: Props) {
  const queryClient = useQueryClient();
  const [selectedJob, setSelectedJob] = useState<SharedJob | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [form] = Form.useForm();

  const { data: jobDetail, isLoading: detailLoading } = useQuery<SharedJob>({
    queryKey: ["jobs", selectedJob?.id],
    queryFn: () => api.get(`/jobs/${selectedJob!.id}.json`).then((r) => r.data),
    enabled: !!selectedJob,
    staleTime: 0,
  });

  useEffect(() => {
    if (isEditing && jobDetail) {
      form.setFieldsValue({
        title: jobDetail.title,
        company: jobDetail.company ?? "",
        location: jobDetail.location ?? "",
        employment_type: jobDetail.employment_type,
        remote_type: jobDetail.remote_type ?? undefined,
        apply_url: jobDetail.apply_url ?? "",
        status: jobDetail.status ?? "active",
        posted_at: toDateInput(jobDetail.posted_at),
        expires_at: toDateInput(jobDetail.expires_at),
      });
    }
  }, [isEditing, jobDetail]);

  const updateMutation = useMutation({
    mutationFn: (values: Record<string, unknown>) =>
      api.patch(`/jobs/${selectedJob!.id}`, values).then((r) => r.data as SharedJob),
    onSuccess: (updated) => {
      setSelectedJob(updated);
      setIsEditing(false);
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/jobs/${selectedJob!.id}`),
    onSuccess: () => {
      setSelectedJob(null);
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
  });

  const handleClose = () => {
    setSelectedJob(null);
    setIsEditing(false);
    form.resetFields();
  };

  const handleEditSubmit = (values: Record<string, unknown>) => {
    const payload = Object.fromEntries(
      Object.entries(values).map(([k, v]) => [k, v === "" || v === undefined ? null : v])
    );
    updateMutation.mutate(payload);
  };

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

  const drawerExtra = showActions && selectedJob && !isEditing ? (
    <Space size={4}>
      <Tooltip title="Edit">
        <Button
          type="text"
          size="small"
          icon={<EditOutlined />}
          onClick={() => setIsEditing(true)}
        />
      </Tooltip>
      {selectedJob.source === "manual" && (
        <Popconfirm
          title="Delete this job?"
          description="This action cannot be undone."
          onConfirm={() => deleteMutation.mutate()}
          okText="Delete"
          okButtonProps={{ danger: true }}
          cancelText="Cancel"
        >
          <Tooltip title="Delete">
            <Button
              type="text"
              size="small"
              danger
              icon={<DeleteOutlined />}
              loading={deleteMutation.isPending}
            />
          </Tooltip>
        </Popconfirm>
      )}
    </Space>
  ) : undefined;

  const drawerFooter = isEditing ? (
    <div style={{ textAlign: "right" }}>
      <Space>
        <Button onClick={() => { setIsEditing(false); form.resetFields(); }}>Cancel</Button>
        <Button type="primary" loading={updateMutation.isPending} onClick={() => form.submit()}>
          Save
        </Button>
      </Space>
    </div>
  ) : onApply && selectedJob ? (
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
  ) : undefined;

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
        title={isEditing ? "Edit Job" : (selectedJob?.title ?? "")}
        placement="right"
        styles={{
          wrapper: { width: 680 },
          body: { padding: 0, display: "flex", flexDirection: "column", overflow: "hidden" },
        }}
        open={!!selectedJob}
        onClose={handleClose}
        extra={drawerExtra}
        footer={drawerFooter}
      >
        {selectedJob && (
          <div style={{ flex: 1, overflowY: "auto", padding: 24, minHeight: 0 }}>
            {isEditing ? (
              detailLoading ? (
                <div style={{ textAlign: "center", padding: "48px 0" }}>
                  <Spin size="large" />
                </div>
              ) : (
                <Form form={form} layout="vertical" onFinish={handleEditSubmit}>
                  <Form.Item name="title" label="Title" rules={[{ required: true, message: "Title is required" }]}>
                    <Input />
                  </Form.Item>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                    <Form.Item name="company" label="Company">
                      <Input />
                    </Form.Item>
                    <Form.Item name="location" label="Location">
                      <Input />
                    </Form.Item>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                    <Form.Item name="employment_type" label="Employment Type">
                      <Select options={EMPLOYMENT_OPTIONS} />
                    </Form.Item>
                    <Form.Item name="remote_type" label="Remote Type">
                      <Select options={REMOTE_OPTIONS} allowClear placeholder="Select…" />
                    </Form.Item>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                    <Form.Item name="status" label="Status">
                      <Select options={STATUS_OPTIONS} />
                    </Form.Item>
                    <Form.Item name="posted_at" label="Posted Date">
                      <Input type="date" />
                    </Form.Item>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                    <Form.Item name="expires_at" label="Expires At">
                      <Input type="date" />
                    </Form.Item>
                    <div />
                  </div>
                  <Form.Item name="apply_url" label="Apply URL">
                    <Input placeholder="https://…" />
                  </Form.Item>
                </Form>
              )
            ) : (
              <>
                <Descriptions column={1} size="small" bordered labelStyle={{ width: 150 }}>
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
                        {SOURCE_LINK_LABELS[selectedJob.source]
                          ? `View on ${SOURCE_LINK_LABELS[selectedJob.source]}`
                          : "View Job Listing"}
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
              </>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
