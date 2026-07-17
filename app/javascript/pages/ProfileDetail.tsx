import React, { useState, useEffect } from "react";
import {
  Card,
  Descriptions,
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  Space,
  Alert,
  Tag,
  Typography,
  Spin,
  Tabs,
  Popconfirm,
  message,
  Divider,
} from "antd";
import {
  EditOutlined,
  SaveOutlined,
  CloseOutlined,
  DownloadOutlined,
  DeleteOutlined,
  ArrowLeftOutlined,
  PlusOutlined,
  LinkOutlined,
} from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useParams, useNavigate, useLocation } from "react-router-dom";
import type { AxiosError } from "axios";
import { api } from "../lib/axios";
import { SKILL_OPTIONS } from "../lib/skills";
import StatusTag from "../components/StatusTag";
import JobsTableWithDrawer, { type SharedJob } from "../components/ui/JobsTableWithDrawer";
import ListToolbar from "../components/ui/ListToolbar";
import ApplicationsTable, { type ApplicationRow } from "../components/ui/ApplicationsTable";

const { TextArea } = Input;
const { Text } = Typography;

// ─── Interfaces ──────────────────────────────────────────────────────────────

interface Project {
  name: string;
  description: string;
  tech_stack: string[];
  start_date: string;
  end_date: string;
  url: string;
}

interface Profile {
  id: number;
  name: string;
  email: string;
  phone: string;
  linkedin_url: string;
  github_url: string;
  primary_skill: string;
  skills: string[];
  experience_years: number;
  location: string;
  certifications: string[];
  education: string;
  work_history: string;
  projects: Project[];
  status: string;
  parse_status: string;
  resume_url: string | null;
  created_at: string;
}

interface MatchedJobsResponse {
  jobs: SharedJob[];
  meta: { total: number; page: number; per_page: number };
}

interface ApplicationsResponse {
  applications: ApplicationRow[];
  meta: { total: number; page: number; per_page: number };
}

// ─── SectionCard ─────────────────────────────────────────────────────────────

type Section = "overview" | "skills" | "history" | "projects" | null;

function SectionCard({
  title,
  editingSection,
  section,
  onEdit,
  onCancel,
  onSave,
  saving,
  children,
}: {
  title: string;
  editingSection: Section;
  section: Section;
  onEdit: () => void;
  onCancel: () => void;
  onSave: () => void;
  saving: boolean;
  children: React.ReactNode;
}) {
  const isEditing = editingSection === section;
  return (
    <Card
      title={title}
      bordered={false}
      style={{ marginBottom: 0, boxShadow: "none" }}
      styles={{ body: { paddingTop: 12 } }}
      extra={
        !isEditing ? (
          <Button size="small" icon={<EditOutlined />} onClick={onEdit} disabled={editingSection !== null}>
            Edit
          </Button>
        ) : (
          <Space>
            <Button size="small" icon={<CloseOutlined />} onClick={onCancel}>Cancel</Button>
            <Button size="small" type="primary" icon={<SaveOutlined />} loading={saving} onClick={onSave}>Save</Button>
          </Space>
        )
      }
    >
      {children}
    </Card>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ProfileDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  useEffect(() => {
    document.title = "Profile | WK Marketing";
  }, []);

  // Tab state — restored from router state when navigating back
  const [activeTab, setActiveTab] = useState<string>(
    (location.state as { tab?: string } | null)?.tab ?? "details"
  );

  // Profile edit state
  const [editingSection, setEditingSection] = useState<Section>(null);
  const [overviewForm] = Form.useForm();
  const [skillsForm] = Form.useForm();
  const [historyForm] = Form.useForm();
  const [projectsForm] = Form.useForm();

  // Matched jobs state
  const [jobSearchField, setJobSearchField] = useState("title");
  const [jobSearchTerm, setJobSearchTerm] = useState("");
  const [jobPage, setJobPage] = useState(1);

  // Applications state
  const [appStatusFilter, setAppStatusFilter] = useState<string | undefined>(undefined);
  const [appPage, setAppPage] = useState(1);

  // ── Queries ────────────────────────────────────────────────────────────────

  const { data: profile, isLoading, isError } = useQuery<Profile>({
    queryKey: ["profiles", id],
    queryFn: async () => (await api.get(`/profiles/${id}`)).data,
  });

  const { data: matchedData, isLoading: matchLoading } = useQuery<MatchedJobsResponse>({
    queryKey: ["profiles", id, "matched_jobs", { field: jobSearchField, q: jobSearchTerm, page: jobPage }],
    queryFn: async () => {
      const params: Record<string, string | number> = { page: jobPage };
      if (jobSearchTerm) { params.q = jobSearchTerm; params.search_field = jobSearchField; }
      return (await api.get(`/profiles/${id}/matched_jobs`, { params })).data;
    },
    enabled: !!profile,
  });

  const { data: appsData, isLoading: appsLoading } = useQuery<ApplicationsResponse>({
    queryKey: ["applications", { profile_id: id, status: appStatusFilter, page: appPage }],
    queryFn: async () => {
      const params: Record<string, string | number> = { page: appPage, profile_id: id! };
      if (appStatusFilter) params.status = appStatusFilter;
      return (await api.get("/applications.json", { params })).data;
    },
    enabled: !!profile,
  });

  // ── Mutations ──────────────────────────────────────────────────────────────

  const updateMutation = useMutation({
    mutationFn: async (values: Partial<Profile>) => (await api.patch(`/profiles/${id}`, values)).data,
    onSuccess: (updated) => {
      queryClient.setQueryData(["profiles", id], updated);
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setEditingSection(null);
      message.success("Profile updated");
    },
    onError: () => message.error("Failed to save profile"),
  });

  const archiveMutation = useMutation({
    mutationFn: async () => (await api.patch(`/profiles/${id}`, { status: "archived" })).data,
    onSuccess: (updated) => {
      queryClient.setQueryData(["profiles", id], updated);
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      message.success("Profile archived");
    },
    onError: () => message.error("Failed to archive profile"),
  });

  const activateMutation = useMutation({
    mutationFn: async () => (await api.patch(`/profiles/${id}`, { status: "active" })).data,
    onSuccess: (updated) => {
      queryClient.setQueryData(["profiles", id], updated);
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      message.success("Profile activated");
    },
    onError: () => message.error("Failed to activate profile"),
  });

  const deleteMutation = useMutation({
    mutationFn: async () => api.delete(`/profiles/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      message.success("Profile deleted");
      navigate("/profiles");
    },
    onError: () => message.error("Failed to delete profile"),
  });

  const applyMutation = useMutation({
    mutationFn: async (jobId: number) =>
      api.post("/applications.json", { profile_id: Number(id), job_id: jobId }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["applications"] });
      const appId = res.data.id;
      message.success("Job application created");
      navigate(`/applications/${appId}`);
    },
    onError: (err: AxiosError<{ errors?: string[] }>) =>
      message.error(err.response?.data?.errors?.[0] ?? "Failed to create application"),
  });

  // ── Helpers ────────────────────────────────────────────────────────────────

  const startEdit = (section: Section, form: ReturnType<typeof Form.useForm>[0]) => {
    if (!profile) return;
    form.setFieldsValue(profile);
    setEditingSection(section);
  };

  const cancelEdit = () => setEditingSection(null);

  // ── Guards ─────────────────────────────────────────────────────────────────

  if (isLoading) return <div style={{ padding: 40, textAlign: "center" }}><Spin size="large" /></div>;
  if (isError || !profile) return <Alert type="error" message="Profile not found" />;

  // ── Tab content ───────────────────────────────────────────────────────────

  const profileDetailsTab = (
    <div>
      {/* Overview */}
      <SectionCard
        title="Overview"
        section="overview"
        editingSection={editingSection}
        onEdit={() => startEdit("overview", overviewForm)}
        onCancel={cancelEdit}
        onSave={() => overviewForm.submit()}
        saving={updateMutation.isPending}
      >
        {editingSection !== "overview" ? (
          <Descriptions column={2} size="small" bordered labelStyle={{ width: 200 }}>
            <Descriptions.Item label="Full Name">{profile.name || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Location">{profile.location || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Email">{profile.email || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Phone">{profile.phone || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="LinkedIn">
              {profile.linkedin_url
                ? <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer"><LinkOutlined style={{ marginRight: 4 }} />{profile.linkedin_url}</a>
                : <Text type="secondary">—</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="GitHub">
              {profile.github_url
                ? <a href={profile.github_url} target="_blank" rel="noopener noreferrer"><LinkOutlined style={{ marginRight: 4 }} />{profile.github_url}</a>
                : <Text type="secondary">—</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="Primary Skill">{profile.primary_skill || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Experience">{profile.experience_years ? `${profile.experience_years} yrs` : <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Education" span={2}>{profile.education || <Text type="secondary">—</Text>}</Descriptions.Item>
          </Descriptions>
        ) : (
          <Form form={overviewForm} layout="vertical" onFinish={updateMutation.mutate}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
              <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="location" label="Location">
                <Input />
              </Form.Item>
              <Form.Item name="email" label="Email" rules={[{ type: "email", message: "Enter a valid email" }]}>
                <Input />
              </Form.Item>
              <Form.Item name="phone" label="Phone">
                <Input />
              </Form.Item>
              <Form.Item name="linkedin_url" label="LinkedIn URL">
                <Input placeholder="https://linkedin.com/in/username" />
              </Form.Item>
              <Form.Item name="github_url" label="GitHub URL">
                <Input placeholder="https://github.com/username" />
              </Form.Item>
              <Form.Item name="primary_skill" label="Primary Skill">
                <Input />
              </Form.Item>
              <Form.Item name="experience_years" label="Experience (years)">
                <InputNumber min={0} max={50} style={{ width: "100%" }} />
              </Form.Item>
            </div>
            <Form.Item name="education" label="Education">
              <Input />
            </Form.Item>
          </Form>
        )}
      </SectionCard>

      <Divider style={{ margin: "0 24px", width: "auto" }} />

      {/* Skills & Certifications */}
      <SectionCard
        title="Skills & Certifications"
        section="skills"
        editingSection={editingSection}
        onEdit={() => startEdit("skills", skillsForm)}
        onCancel={cancelEdit}
        onSave={() => skillsForm.submit()}
        saving={updateMutation.isPending}
      >
        {editingSection !== "skills" ? (
          <Descriptions column={1} size="small" bordered labelStyle={{ width: 200 }}>
            <Descriptions.Item label="Skills">
              {profile.skills?.length
                ? profile.skills.map((s) => <Tag key={s} style={{ margin: "2px" }}>{s}</Tag>)
                : <Text type="secondary">—</Text>}
            </Descriptions.Item>
            <Descriptions.Item label="Certifications">
              {profile.certifications?.length
                ? profile.certifications.map((c) => <Tag key={c} color="blue" style={{ margin: "2px" }}>{c}</Tag>)
                : <Text type="secondary">—</Text>}
            </Descriptions.Item>
          </Descriptions>
        ) : (
          <Form form={skillsForm} layout="vertical" onFinish={updateMutation.mutate}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
              <Form.Item name="skills" label="Skills">
                <Select mode="multiple" placeholder="Select skills…" options={SKILL_OPTIONS} />
              </Form.Item>
              <Form.Item name="certifications" label="Certifications">
                <Select mode="tags" tokenSeparators={[","]} placeholder="Add certifications…" />
              </Form.Item>
            </div>
          </Form>
        )}
      </SectionCard>

      <Divider style={{ margin: "0 24px", width: "auto" }} />

      {/* Work History */}
      <SectionCard
        title="Work History"
        section="history"
        editingSection={editingSection}
        onEdit={() => startEdit("history", historyForm)}
        onCancel={cancelEdit}
        onSave={() => historyForm.submit()}
        saving={updateMutation.isPending}
      >
        {editingSection !== "history" ? (
          <pre style={{ margin: 0, fontFamily: "inherit", whiteSpace: "pre-wrap", fontSize: 13, color: profile.work_history ? "inherit" : "#999" }}>
            {profile.work_history || "—"}
          </pre>
        ) : (
          <Form form={historyForm} layout="vertical" onFinish={updateMutation.mutate}>
            <Form.Item name="work_history" label="Work History" style={{ marginBottom: 0 }}>
              <TextArea rows={6} />
            </Form.Item>
          </Form>
        )}
      </SectionCard>

      <Divider style={{ margin: "0 24px", width: "auto" }} />

      {/* Projects */}
      <SectionCard
        title="Projects"
        section="projects"
        editingSection={editingSection}
        onEdit={() => startEdit("projects", projectsForm)}
        onCancel={cancelEdit}
        onSave={() => projectsForm.submit()}
        saving={updateMutation.isPending}
      >
        {editingSection !== "projects" ? (
          profile.projects?.length ? (
            <div>
              {profile.projects.map((proj, i) => (
                <div key={i}>
                  {i > 0 && <Divider style={{ margin: "12px 0" }} />}
                  <div style={{ display: "flex", alignItems: "baseline", gap: 8, marginBottom: 4 }}>
                    <span style={{ fontWeight: 600, fontSize: 13 }}>{proj.name}</span>
                    {proj.start_date && (
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {proj.start_date}{proj.end_date ? ` – ${proj.end_date}` : ""}
                      </Text>
                    )}
                    {proj.url && (
                      <a href={proj.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, marginLeft: 2 }}>
                        <LinkOutlined />
                      </a>
                    )}
                  </div>
                  {proj.tech_stack?.length > 0 && (
                    <div style={{ marginBottom: 6 }}>
                      {proj.tech_stack.map((t) => <Tag key={t} style={{ margin: "1px" }}>{t}</Tag>)}
                    </div>
                  )}
                  {proj.description && (
                    <Text style={{ fontSize: 13, color: "#555" }}>{proj.description}</Text>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <Text type="secondary">—</Text>
          )
        ) : (
          <Form form={projectsForm} layout="vertical" onFinish={(values) => updateMutation.mutate({ projects: values.projects ?? [] })}>
            <Form.List name="projects">
              {(fields, { add, remove }) => (
                <>
                  {fields.map(({ key, name }) => (
                    <div
                      key={key}
                      style={{
                        border: "1px solid #f0f0f0",
                        borderRadius: 6,
                        padding: "12px 16px",
                        marginBottom: 12,
                        background: "#fafafa",
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: "#555" }}>Project {name + 1}</span>
                        <Button type="text" danger size="small" icon={<DeleteOutlined />} onClick={() => remove(name)} />
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                        <Form.Item name={[name, "name"]} label="Project Name" style={{ marginBottom: 8 }}>
                          <Input />
                        </Form.Item>
                        <Form.Item name={[name, "url"]} label="URL" style={{ marginBottom: 8 }}>
                          <Input placeholder="https://..." />
                        </Form.Item>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                        <Form.Item name={[name, "start_date"]} label="Start" style={{ marginBottom: 8 }}>
                          <Input placeholder="e.g. June 2020" />
                        </Form.Item>
                        <Form.Item name={[name, "end_date"]} label="End" style={{ marginBottom: 8 }}>
                          <Input placeholder="e.g. Present" />
                        </Form.Item>
                      </div>
                      <Form.Item name={[name, "tech_stack"]} label="Tech Stack" style={{ marginBottom: 8 }}>
                        <Select mode="tags" tokenSeparators={[","]} placeholder="e.g. Java, Docker, PostgreSQL" />
                      </Form.Item>
                      <Form.Item name={[name, "description"]} label="Description" style={{ marginBottom: 0 }}>
                        <TextArea rows={2} placeholder="What was built and what it does" />
                      </Form.Item>
                    </div>
                  ))}
                  <Button
                    type="dashed"
                    onClick={() => add({ name: "", description: "", tech_stack: [], start_date: "", end_date: "", url: "" })}
                    icon={<PlusOutlined />}
                    block
                  >
                    Add Project
                  </Button>
                </>
              )}
            </Form.List>
          </Form>
        )}
      </SectionCard>
    </div>
  );

  const matchedJobsTab = (
    <div>
      <ListToolbar
        searchFields={[
          { value: "title", label: "Title" },
          { value: "company", label: "Company" },
        ]}
        onSearch={(field, term) => { setJobSearchField(field); setJobSearchTerm(term); setJobPage(1); }}
        resultCount={matchedData?.meta.total}
        resultLabel="match"
      />

      <JobsTableWithDrawer
        jobs={matchedData?.jobs ?? []}
        loading={matchLoading}
        total={matchedData?.meta?.total ?? 0}
        page={jobPage}
        onPageChange={setJobPage}
        onApply={(job) => applyMutation.mutate(job.id)}
        applyLoading={applyMutation.isPending}
        emptyText={
          matchLoading ? " " : (
            <div style={{ padding: "24px 0", color: "#999", fontSize: 13 }}>
              No matching jobs found. Make sure the profile has skills set.
            </div>
          )
        }
      />
    </div>
  );

  const STATUS_OPTIONS = [
    { label: "Saved", value: "saved" },
    { label: "Resume Generated", value: "resume_generated" },
    { label: "Applied", value: "applied" },
    { label: "Interview", value: "interview" },
    { label: "Offer", value: "offer" },
    { label: "Rejected", value: "rejected" },
    { label: "Closed", value: "closed" },
  ];

  const applicationsTab = (
    <div>
      <ListToolbar
        filters={
          <Select
            placeholder="All statuses"
            allowClear
            style={{ width: 180 }}
            value={appStatusFilter}
            onChange={(v) => { setAppStatusFilter(v); setAppPage(1); }}
            options={STATUS_OPTIONS}
          />
        }
        resultCount={appsData?.meta?.total}
        resultLabel="application"
      />
      <ApplicationsTable
        applications={appsData?.applications ?? []}
        loading={appsLoading}
        total={appsData?.meta?.total ?? 0}
        page={appPage}
        onPageChange={setAppPage}
        hideProfileColumn
        fromPath={`/profiles/${id}`}
        fromTab="applications"
        emptyText={
          <div style={{ padding: "24px 0", color: "#999", fontSize: 13 }}>
            No applications yet. Go to Matched Jobs and click Apply to create one.
          </div>
        }
      />
    </div>
  );

  // ── Render ────────────────────────────────────────────────────────────────

  const isArchived = profile.status === "archived";

  return (
    <div>
      {/* Page header */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16, flexWrap: "wrap" }}>
        <Button
          icon={<ArrowLeftOutlined />}
          style={{ borderRadius: 6 }}
          onClick={() => navigate(location.state?.from ?? "/profiles")}
        >
          Back
        </Button>

        <div style={{ display: "flex", alignItems: "center", gap: 8, flex: 1, minWidth: 0 }}>
          <span style={{ fontSize: 18, fontWeight: 700, color: "#002b5e" }}>
            {profile.name || "Unnamed Profile"}
          </span>
          <StatusTag status={profile.status} />
        </div>

        <Space>
          {profile.resume_url && (
            <Button icon={<DownloadOutlined />} style={{ borderRadius: 6 }} href={profile.resume_url} target="_blank">
              Resume
            </Button>
          )}

          {isArchived ? (
            <Button
              type="primary"
              style={{ borderRadius: 6 }}
              loading={activateMutation.isPending}
              onClick={() => activateMutation.mutate()}
            >
              Activate
            </Button>
          ) : (
            <Button
              style={{ borderRadius: 6 }}
              loading={archiveMutation.isPending}
              onClick={() => archiveMutation.mutate()}
            >
              Archive
            </Button>
          )}

          <Popconfirm
            title="Delete this profile?"
            description="This cannot be undone."
            okText="Delete"
            okButtonProps={{ danger: true }}
            onConfirm={() => deleteMutation.mutate()}
            placement="bottomLeft"
          >
            <Button danger icon={<DeleteOutlined />} style={{ borderRadius: 6 }} loading={deleteMutation.isPending}>
              Delete
            </Button>
          </Popconfirm>
        </Space>
      </div>

      {/* Content card with tabs */}
      <Card style={{ borderRadius: 8 }} styles={{ body: { padding: 0 } }}>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          style={{ padding: "0 24px" }}
          items={[
            {
              key: "details",
              label: "Profile Details",
              children: <div style={{ padding: "8px 0 24px" }}>{profileDetailsTab}</div>,
            },
            {
              key: "jobs",
              label: `Matched Jobs${matchedData ? ` (${matchedData.meta.total})` : ""}`,
              children: <div style={{ padding: "8px 0 24px" }}>{matchedJobsTab}</div>,
            },
            {
              key: "applications",
              label: `Job Applications${appsData ? ` (${appsData.meta.total})` : ""}`,
              children: <div style={{ padding: "8px 0 24px" }}>{applicationsTab}</div>,
            },
          ]}
        />
      </Card>
    </div>
  );
}
