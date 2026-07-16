import React, { useState } from "react";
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
  Divider,
} from "antd";
import { EditOutlined, SaveOutlined, CloseOutlined, DownloadOutlined } from "@ant-design/icons";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "../lib/axios";
import PageHeader from "../components/ui/PageHeader";
import StatusTag from "../components/StatusTag";

const { TextArea } = Input;
const { Text } = Typography;

interface Profile {
  id: number;
  name: string;
  primary_skill: string;
  skills: string[];
  experience_years: number;
  location: string;
  certifications: string[];
  education: string;
  work_history: string;
  status: string;
  parse_status: string;
  resume_url: string | null;
  created_at: string;
}

type Section = "overview" | "skills" | "history" | null;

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
      style={{ marginBottom: 16 }}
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

export default function ProfileDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editingSection, setEditingSection] = useState<Section>(null);
  const [overviewForm] = Form.useForm();
  const [skillsForm] = Form.useForm();
  const [historyForm] = Form.useForm();

  const { data: profile, isLoading, isError } = useQuery<Profile>({
    queryKey: ["profiles", id],
    queryFn: async () => {
      const res = await api.get(`/profiles/${id}`);
      return res.data;
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (values: Partial<Profile>) => {
      const res = await api.patch(`/profiles/${id}`, values);
      return res.data;
    },
    onSuccess: (updated) => {
      queryClient.setQueryData(["profiles", id], updated);
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      setEditingSection(null);
    },
  });

  const startEdit = (section: Section, form: ReturnType<typeof Form.useForm>[0]) => {
    if (!profile) return;
    form.setFieldsValue(profile);
    setEditingSection(section);
  };

  const cancelEdit = () => setEditingSection(null);

  if (isLoading) return <div style={{ padding: 40, textAlign: "center" }}>Loading…</div>;
  if (isError || !profile) return <Alert type="error" message="Profile not found" />;

  return (
    <div style={{ maxWidth: 800, margin: "0 auto" }}>
      <PageHeader
        title={profile.name || "Unnamed Profile"}
        subtitle={`Created ${new Date(profile.created_at).toLocaleDateString()}`}
        actions={
          <Space>
            <StatusTag status={profile.status} />
            <StatusTag status={profile.parse_status} />
            {profile.resume_url && (
              <Button icon={<DownloadOutlined />} href={profile.resume_url} target="_blank">
                Resume
              </Button>
            )}
          </Space>
        }
      />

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
          <Descriptions column={2} size="small" bordered>
            <Descriptions.Item label="Name" span={2}>{profile.name || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Primary Skill">{profile.primary_skill || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Experience">{profile.experience_years ? `${profile.experience_years} yrs` : <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Location" span={2}>{profile.location || <Text type="secondary">—</Text>}</Descriptions.Item>
            <Descriptions.Item label="Education" span={2}>{profile.education || <Text type="secondary">—</Text>}</Descriptions.Item>
          </Descriptions>
        ) : (
          <Form form={overviewForm} layout="vertical" onFinish={updateMutation.mutate}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
              <Form.Item name="name" label="Full Name" rules={[{ required: true }]}>
                <Input />
              </Form.Item>
              <Form.Item name="primary_skill" label="Primary Skill">
                <Input />
              </Form.Item>
              <Form.Item name="experience_years" label="Experience (years)">
                <InputNumber min={0} max={50} style={{ width: "100%" }} />
              </Form.Item>
              <Form.Item name="location" label="Location">
                <Input />
              </Form.Item>
            </div>
            <Form.Item name="education" label="Education">
              <Input />
            </Form.Item>
          </Form>
        )}
      </SectionCard>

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
          <Descriptions column={1} size="small" bordered>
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
                <Select mode="tags" tokenSeparators={[","]} placeholder="Add skills…" />
              </Form.Item>
              <Form.Item name="certifications" label="Certifications">
                <Select mode="tags" tokenSeparators={[","]} placeholder="Add certifications…" />
              </Form.Item>
            </div>
          </Form>
        )}
      </SectionCard>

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

      {/* Job Matching placeholder */}
      <Card title="Job Matching">
        <Text type="secondary">Matching wired in Phase 4</Text>
        <div style={{ marginTop: 12 }}>
          <Button disabled>Find Matching Jobs</Button>
        </div>
      </Card>

      <Divider />
      <Button onClick={() => navigate("/profiles")}>← Back to Profiles</Button>
    </div>
  );
}
