import React, { useState, useEffect } from "react";
import {
  Card, Descriptions, Button, Input, Space, Alert, Tag, Typography,
  Spin, Timeline, Divider, message, Dropdown, Popconfirm, Tooltip,
} from "antd";
import {
  ArrowLeftOutlined, ThunderboltOutlined, ReloadOutlined, LinkOutlined,
  FileWordOutlined, FilePdfOutlined, EditOutlined, DeleteOutlined, DownOutlined,
} from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import type { AxiosError } from "axios";
import { api } from "../lib/axios";
import StatusTag from "../components/StatusTag";

const { Text, Paragraph } = Typography;
const { TextArea } = Input;

// ─── Types ────────────────────────────────────────────────────────────────────

interface StatusLog {
  id: number;
  from_status: string | null;
  to_status: string;
  note: string | null;
  changed_by: string;
  created_at: string;
}

interface ApplicationDetail {
  id: number;
  status: string;
  resume_generation_status: string | null;
  cover_letter_generation_status: string | null;
  notes: string | null;
  notes_updated_by: string | null;
  applied_at: string | null;
  created_at: string;
  profile: { id: number; name: string; primary_skill: string };
  job: {
    id: number;
    title: string;
    company: string;
    location: string;
    employment_type: string;
    remote_type: string;
    apply_url: string;
    source?: string;
    description?: string;
    full_description?: string;
  };
  documents: {
    resume_docx: string | null;
    resume_pdf: string | null;
    cover_letter_docx: string | null;
    cover_letter_pdf: string | null;
  };
  status_logs: StatusLog[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Full Time",
  part_time: "Part Time",
  contract: "Contract",
  contract_to_hire: "C2H",
};

const SOURCE_LABELS: Record<string, string> = { dice: "Dice", manual: "Manual" };
const SOURCE_COLORS: Record<string, string> = { dice: "cyan", manual: "purple" };
const SOURCE_LINK_LABELS: Record<string, string> = { dice: "Dice" };

const VALID_TRANSITIONS: Record<string, string[]> = {
  saved:             ["resume_generated"],
  resume_generated:  ["applied"],
  applied:           ["interview", "rejected"],
  interview:         ["offer", "rejected"],
  offer:             ["closed"],
  rejected:          ["closed"],
  closed:            [],
};

const STATUS_LABELS: Record<string, string> = {
  saved:            "Saved",
  resume_generated: "Resume Generated",
  applied:          "Applied",
  interview:        "Interview",
  offer:            "Offer",
  rejected:         "Rejected",
  closed:           "Closed",
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function anyProcessing(app: ApplicationDetail) {
  return (
    app.resume_generation_status === "processing" ||
    app.cover_letter_generation_status === "processing"
  );
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function ApplicationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const locationState = location.state as { from?: string; tab?: string } | null;
  const backPath: string = locationState?.from ?? "/applications";
  const backTab: string | undefined = locationState?.tab;

  useEffect(() => { document.title = "Application | WK Marketing"; }, []);

  const [editingNotes, setEditingNotes] = useState(false);
  const [notesValue, setNotesValue] = useState("");

  const { data: app, isLoading, isError } = useQuery<ApplicationDetail>({
    queryKey: ["applications", id],
    queryFn: () => api.get(`/applications/${id}.json`).then((r) => r.data),
    refetchInterval: (query) => {
      const d = query.state.data;
      return d && anyProcessing(d) ? 3000 : false;
    },
  });

  const generateResumeMutation = useMutation({
    mutationFn: () => api.post(`/applications/${id}/generate_resume`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["applications", id] }); },
    onError: () => message.error("Failed to start resume generation"),
  });

  const generateCoverLetterMutation = useMutation({
    mutationFn: () => api.post(`/applications/${id}/generate_cover_letter`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["applications", id] }); },
    onError: () => message.error("Failed to start cover letter generation"),
  });

  const statusMutation = useMutation({
    mutationFn: (newStatus: string) => api.patch(`/applications/${id}.json`, { status: newStatus }),
    onSuccess: (res) => {
      queryClient.setQueryData(["applications", id], res.data);
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      message.success("Status updated");
    },
    onError: (err: AxiosError<{ errors?: string[] }>) =>
      message.error(err.response?.data?.errors?.[0] ?? "Failed to update status"),
  });

  const notesMutation = useMutation({
    mutationFn: (notes: string | null) => api.patch(`/applications/${id}.json`, { notes }),
    onSuccess: (res) => {
      queryClient.setQueryData(["applications", id], res.data);
      setEditingNotes(false);
    },
    onError: () => message.error("Failed to save notes"),
  });

  const deleteMutation = useMutation({
    mutationFn: () => api.delete(`/applications/${id}.json`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      message.success("Application deleted");
      navigate(backPath, backTab ? { state: { tab: backTab } } : undefined);
    },
    onError: () => message.error("Failed to delete application"),
  });

  if (isLoading) return <div style={{ padding: 40, textAlign: "center" }}><Spin size="large" /></div>;
  if (isError || !app) return <Alert type="error" message="Job application not found" />;

  const transitions = VALID_TRANSITIONS[app.status] ?? [];
  const jobDesc = app.job.full_description || app.job.description || "";

  // ── Per-document generation UI ────────────────────────────────────────────
  function docSection(
    label: string,
    status: string | null,
    docxUrl: string | null,
    pdfUrl: string | null,
    onGenerate: () => void,
    isPending: boolean,
  ): React.ReactNode {
    if (status === "processing") {
      return (
        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#888", fontSize: 13 }}>
          <Spin size="small" />
          <span>Generating {label}…</span>
        </div>
      );
    }
    if (status === "completed" && (docxUrl || pdfUrl)) {
      return (
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          {docxUrl && (
            <a href={docxUrl} download style={{ display: "inline-flex" }}>
              <Button type="primary" size="small" icon={<FileWordOutlined />}>DOCX</Button>
            </a>
          )}
          {pdfUrl && (
            <a href={pdfUrl} download style={{ display: "inline-flex" }}>
              <Button type="primary" size="small" icon={<FilePdfOutlined />}>PDF</Button>
            </a>
          )}
        </div>
      );
    }
    if (status === "failed") {
      return (
        <Alert
          type="error"
          message={`${label} generation failed`}
          style={{ padding: "6px 12px" }}
          action={
            <Button size="small" icon={<ReloadOutlined />} onClick={onGenerate} loading={isPending}>
              Retry
            </Button>
          }
        />
      );
    }
    return (
      <Button type="primary" size="small" icon={<ThunderboltOutlined />} onClick={onGenerate} loading={isPending}>
        Generate {label}
      </Button>
    );
  }

  return (
    <div>
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <Button icon={<ArrowLeftOutlined />} onClick={() => navigate(backPath, backTab ? { state: { tab: backTab } } : undefined)}>
          Back
        </Button>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
          <Link
            to={`/profiles/${app.profile.id}`}
            state={{ from: `/applications/${id}` }}
            style={{ fontSize: 16, fontWeight: 700, color: "#1890ff" }}
          >
            {app.profile.name}
          </Link>
          <StatusTag status={app.status} />
        </div>
        <Space align="center">
          {transitions.length > 0 && (
            <Dropdown
              trigger={["click"]}
              menu={{
                items: transitions.map((s) => ({
                  key: s,
                  label: STATUS_LABELS[s] ?? s,
                  onClick: () => statusMutation.mutate(s),
                })),
              }}
            >
              <Button size="small" loading={statusMutation.isPending}>
                Move to <DownOutlined />
              </Button>
            </Dropdown>
          )}
          <Popconfirm
            title="Delete this application?"
            description="This cannot be undone."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => deleteMutation.mutate()}
            placement="bottomLeft"
          >
            <Button danger icon={<DeleteOutlined />} size="small" loading={deleteMutation.isPending}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>

        {/* Job summary */}
        <Card title="Job" bordered={false} size="small">
          <Descriptions column={2} size="small" bordered labelStyle={{ width: 200 }}>
            <Descriptions.Item label="Title">{app.job.title}</Descriptions.Item>
            <Descriptions.Item label="Company">{app.job.company}</Descriptions.Item>
            <Descriptions.Item label="Location">{app.job.location || "—"}</Descriptions.Item>
            <Descriptions.Item label="Employment Type">
              {EMPLOYMENT_LABELS[app.job.employment_type] ?? app.job.employment_type}
            </Descriptions.Item>
            <Descriptions.Item label="Source">
              <Tag color={SOURCE_COLORS[app.job.source ?? ""] ?? "default"}>
                {SOURCE_LABELS[app.job.source ?? ""] ?? app.job.source ?? "—"}
              </Tag>
            </Descriptions.Item>
            <Descriptions.Item label="Listing">
              {app.job.apply_url ? (
                <a href={app.job.apply_url} target="_blank" rel="noopener noreferrer">
                  <LinkOutlined style={{ marginRight: 4 }} />
                  {SOURCE_LINK_LABELS[app.job.source ?? ""]
                    ? `View on ${SOURCE_LINK_LABELS[app.job.source ?? ""]}`
                    : "View Job Listing"}
                </a>
              ) : "—"}
            </Descriptions.Item>
          </Descriptions>
          {jobDesc && (
            <>
              <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", color: "#888", margin: "16px 0 8px" }}>
                Summary
              </div>
              <Paragraph
                ellipsis={{ rows: 6, expandable: true, symbol: "Show more" }}
                style={{ fontSize: 12, color: "#444", whiteSpace: "pre-wrap", textAlign: "justify", margin: 0 }}
              >
                {jobDesc}
              </Paragraph>
            </>
          )}
        </Card>

        {/* Documents */}
        <Card title="Documents" bordered={false} size="small">
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", color: "#888", marginBottom: 6 }}>
                Resume
              </div>
              {docSection(
                "Resume",
                app.resume_generation_status,
                app.documents.resume_docx,
                app.documents.resume_pdf,
                () => generateResumeMutation.mutate(),
                generateResumeMutation.isPending,
              )}
            </div>
            <Divider style={{ margin: "4px 0" }} />
            <div>
              <div style={{ fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em", color: "#888", marginBottom: 6 }}>
                Cover Letter
              </div>
              {docSection(
                "Cover Letter",
                app.cover_letter_generation_status,
                app.documents.cover_letter_docx,
                app.documents.cover_letter_pdf,
                () => generateCoverLetterMutation.mutate(),
                generateCoverLetterMutation.isPending,
              )}
            </div>
          </div>
        </Card>

        {/* Notes */}
        <Card
          title="Notes"
          bordered={false}
          size="small"
          extra={
            editingNotes ? (
              <Space>
                <Button size="small" onClick={() => setEditingNotes(false)}>Cancel</Button>
                <Button
                  size="small"
                  type="primary"
                  loading={notesMutation.isPending}
                  onClick={() => notesMutation.mutate(notesValue)}
                >
                  Save
                </Button>
              </Space>
            ) : (
              <Space size={4}>
                <Tooltip title="Edit">
                  <Button
                    size="small"
                    type="text"
                    icon={<EditOutlined />}
                    onClick={() => { setNotesValue(app.notes ?? ""); setEditingNotes(true); }}
                  />
                </Tooltip>
                {app.notes && (
                  <Popconfirm
                    title="Delete this note?"
                    okText="Delete"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => notesMutation.mutate(null)}
                    placement="left"
                  >
                    <Tooltip title="Delete">
                      <Button size="small" type="text" danger icon={<DeleteOutlined />} loading={notesMutation.isPending} />
                    </Tooltip>
                  </Popconfirm>
                )}
              </Space>
            )
          }
        >
          {editingNotes ? (
            <TextArea
              rows={4}
              value={notesValue}
              onChange={(e) => setNotesValue(e.target.value)}
              placeholder="Add notes…"
            />
          ) : (
            <Text style={{ fontSize: 13, color: app.notes ? "#333" : "#bbb" }}>
              {app.notes || "No notes yet."}
            </Text>
          )}
        </Card>

        {/* Status timeline */}
        <Card title="Status History" bordered={false} size="small">
          {app.status_logs.length === 0 ? (
            <Text type="secondary" style={{ fontSize: 12 }}>No status changes yet.</Text>
          ) : (
            <Timeline
              style={{ marginTop: 8 }}
              items={app.status_logs.map((log) => ({
                color: "blue",
                children: (
                  <div style={{ fontSize: 12 }}>
                    <div>
                      {log.from_status && (
                        <span>
                          <Tag style={{ fontSize: 11 }}>{STATUS_LABELS[log.from_status] ?? log.from_status}</Tag>
                          <span style={{ margin: "0 4px", color: "#999" }}>→</span>
                        </span>
                      )}
                      <Tag color="blue" style={{ fontSize: 11 }}>
                        {STATUS_LABELS[log.to_status] ?? log.to_status}
                      </Tag>
                    </div>
                    {log.note && <div style={{ color: "#555", marginTop: 2 }}>{log.note}</div>}
                    <div style={{ color: "#999", marginTop: 2 }}>
                      {log.changed_by} · {new Date(log.created_at).toLocaleString()}
                    </div>
                  </div>
                ),
              }))}
            />
          )}
        </Card>
      </div>
    </div>
  );
}
