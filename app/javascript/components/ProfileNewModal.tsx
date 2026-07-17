import React, { useState, useEffect } from "react";
import {
  Modal,
  Steps,
  Upload,
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  Alert,
  Spin,
  Space,
  message,
  Divider,
} from "antd";
import { InboxOutlined, PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/axios";
import { SKILL_OPTIONS } from "../lib/skills";

const { Dragger } = Upload;
const { TextArea } = Input;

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
  parse_status: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function ProfileNewModal({ open, onClose }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [profileId, setProfileId] = useState<number | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [form] = Form.useForm();
  const [closing, setClosing] = useState(false);

  const resetState = () => {
    setCurrentStep(0);
    setProfileId(null);
    setFileList([]);
    form.resetFields();
  };

  const handleClose = async () => {
    if (profileId) {
      setClosing(true);
      try {
        await api.delete(`/profiles/${profileId}`);
        queryClient.invalidateQueries({ queryKey: ["profiles"] });
        queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      } catch {
        // ignore — profile may already be gone
      }
      setClosing(false);
    }
    resetState();
    onClose();
  };

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("resume", file);
      const res = await api.post("/profiles", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      return res.data as Profile;
    },
    onSuccess: (profile) => {
      setProfileId(profile.id);
      setCurrentStep(1);
    },
  });

  const { data: profile, refetch } = useQuery<Profile>({
    queryKey: ["profiles", profileId],
    queryFn: async () => {
      const res = await api.get(`/profiles/${profileId}`);
      return res.data;
    },
    enabled: !!profileId && currentStep === 1,
    refetchInterval: (query) => {
      const status = query.state.data?.parse_status;
      return status === "pending" || status === "processing" ? 3000 : false;
    },
  });

  useEffect(() => {
    if (profile?.parse_status === "completed") {
      form.setFieldsValue({
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        linkedin_url: profile.linkedin_url,
        github_url: profile.github_url,
        primary_skill: profile.primary_skill,
        skills: profile.skills,
        experience_years: profile.experience_years,
        location: profile.location,
        certifications: profile.certifications,
        education: profile.education,
        work_history: profile.work_history,
        projects: profile.projects ?? [],
      });
    }
  }, [profile?.parse_status]);

  const saveMutation = useMutation({
    mutationFn: async (values: Partial<Profile>) => {
      const res = await api.patch(`/profiles/${profileId}`, values);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["profiles"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      const id = profileId;
      resetState();
      onClose();
      navigate(`/profiles/${id}`);
    },
    onError: (err: { response?: { data?: { errors?: string[] } } }) => {
      const errors = err.response?.data?.errors;
      if (errors?.some((e) => e.toLowerCase().includes("email"))) {
        form.setFields([{ name: "email", errors: errors.filter((e) => e.toLowerCase().includes("email")) }]);
      }
    },
  });

  const retryMutation = useMutation({
    mutationFn: async () => {
      await api.patch(`/profiles/${profileId}`, { parse_status: "pending" });
      refetch();
    },
  });

  const handleUpload = () => {
    const file = fileList[0]?.originFileObj;
    if (!file) return;
    uploadMutation.mutate(file);
  };

  const isParsing = profile?.parse_status === "pending" || profile?.parse_status === "processing";
  const isFailed = profile?.parse_status === "failed";
  const isCompleted = profile?.parse_status === "completed";

  const footer =
    currentStep === 0 ? (
      <Space>
        <Button onClick={handleClose} loading={closing}>Cancel</Button>
        <Button
          type="primary"
          disabled={fileList.length === 0}
          loading={uploadMutation.isPending}
          onClick={handleUpload}
        >
          Upload & Parse
        </Button>
      </Space>
    ) : isParsing ? null : (
      <Space>
        <Button onClick={handleClose} loading={closing}>Cancel</Button>
        <Button
          type="primary"
          loading={saveMutation.isPending}
          onClick={() => form.submit()}
        >
          Save Profile
        </Button>
      </Space>
    );

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      title="New Profile"
      width={780}
      footer={footer}
      destroyOnClose
      maskClosable={false}
      styles={{ body: { maxHeight: "65vh", overflowY: "auto", paddingRight: 6 } }}
    >
      <Steps
        current={currentStep}
        items={[{ title: "Upload Resume" }, { title: "Review & Save" }]}
        style={{ margin: "16px 0 24px" }}
        size="small"
      />

      {currentStep === 0 && (
        <>
          <Dragger
            accept=".pdf"
            maxCount={1}
            fileList={fileList}
            beforeUpload={(file) => {
              if (file.type !== "application/pdf") {
                message.error("Only PDF files are accepted.");
                return Upload.LIST_IGNORE;
              }
              return false;
            }}
            onChange={({ fileList: list }) => setFileList(list)}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">Click or drag a PDF resume to upload</p>
            <p className="ant-upload-hint">Only PDF files are accepted. Max 10 MB.</p>
          </Dragger>

          {uploadMutation.isError && (
            <Alert type="error" message="Upload failed. Please try again." style={{ marginTop: 12 }} />
          )}
        </>
      )}

      {currentStep === 1 && (
        <>
          {isParsing && (
            <div style={{ textAlign: "center", padding: "48px 0" }}>
              <Spin size="large" />
              <p style={{ marginTop: 16, color: "#666" }}>
                AI is parsing the resume… this takes about 15–30 seconds.
              </p>
            </div>
          )}

          {isFailed && (
            <Alert
              type="error"
              message="Resume parsing failed"
              description="The AI could not extract data from this resume. You can retry or fill in the details manually below."
              action={
                <Button size="small" onClick={() => retryMutation.mutate()} loading={retryMutation.isPending}>
                  Retry
                </Button>
              }
              style={{ marginBottom: 24 }}
            />
          )}

          {(isCompleted || isFailed) && (
            <Form form={form} layout="vertical" onFinish={saveMutation.mutate}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="name" label="Full Name" rules={[{ required: true, message: "Name is required" }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="primary_skill" label="Primary Skill">
                  <Input />
                </Form.Item>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="email" label="Email" rules={[{ type: "email", message: "Enter a valid email" }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="phone" label="Phone">
                  <Input />
                </Form.Item>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="linkedin_url" label="LinkedIn URL">
                  <Input placeholder="https://linkedin.com/in/username" />
                </Form.Item>
                <Form.Item name="github_url" label="GitHub URL">
                  <Input placeholder="https://github.com/username" />
                </Form.Item>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="experience_years" label="Experience (years)">
                  <InputNumber min={0} max={50} style={{ width: "100%" }} />
                </Form.Item>
                <Form.Item name="location" label="Location">
                  <Input />
                </Form.Item>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="skills" label="Skills">
                  <Select mode="multiple" placeholder="Select skills…" options={SKILL_OPTIONS} />
                </Form.Item>
                <Form.Item name="certifications" label="Certifications">
                  <Select mode="tags" tokenSeparators={[","]} placeholder="Add certifications…" />
                </Form.Item>
              </div>

              <Form.Item name="education" label="Education">
                <Input />
              </Form.Item>

              <Form.Item name="work_history" label="Work History">
                <TextArea rows={4} />
              </Form.Item>

              <Divider style={{ fontSize: 13, color: "#888", marginBottom: 12 }}>
                Projects
              </Divider>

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
                          <Button
                            type="text"
                            danger
                            size="small"
                            icon={<DeleteOutlined />}
                            onClick={() => remove(name)}
                          />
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
                      style={{ marginBottom: 0 }}
                    >
                      Add Project
                    </Button>
                  </>
                )}
              </Form.List>
            </Form>
          )}
        </>
      )}
    </Modal>
  );
}
