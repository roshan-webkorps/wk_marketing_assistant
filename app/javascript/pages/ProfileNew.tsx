import React, { useState, useEffect } from "react";
import {
  Steps,
  Upload,
  Button,
  Form,
  Input,
  InputNumber,
  Select,
  Alert,
  Spin,
  Card,
  Space,
} from "antd";
import { InboxOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/axios";
import PageHeader from "../components/ui/PageHeader";

const { Dragger } = Upload;
const { TextArea } = Input;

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
  parse_status: string;
}

export default function ProfileNew() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [profileId, setProfileId] = useState<number | null>(null);
  const [fileList, setFileList] = useState<UploadFile[]>([]);
  const [form] = Form.useForm();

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
        primary_skill: profile.primary_skill,
        skills: profile.skills,
        experience_years: profile.experience_years,
        location: profile.location,
        certifications: profile.certifications,
        education: profile.education,
        work_history: profile.work_history,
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
      navigate(`/profiles/${profileId}`);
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

  return (
    <div style={{ maxWidth: 760, margin: "0 auto" }}>
      <PageHeader title="New Profile" subtitle="Upload a resume to create a consultant profile" />

      <Steps
        current={currentStep}
        items={[{ title: "Upload Resume" }, { title: "Review & Save" }]}
        style={{ marginBottom: 32 }}
      />

      {currentStep === 0 && (
        <Card>
          <Dragger
            accept=".pdf"
            maxCount={1}
            fileList={fileList}
            beforeUpload={() => false}
            onChange={({ fileList: list }) => setFileList(list)}
          >
            <p className="ant-upload-drag-icon">
              <InboxOutlined />
            </p>
            <p className="ant-upload-text">Click or drag a PDF resume to upload</p>
            <p className="ant-upload-hint">Only PDF files are accepted. Max 10 MB.</p>
          </Dragger>

          <div style={{ marginTop: 16, textAlign: "right" }}>
            <Button
              type="primary"
              disabled={fileList.length === 0}
              loading={uploadMutation.isPending}
              onClick={handleUpload}
            >
              Upload & Parse
            </Button>
          </div>

          {uploadMutation.isError && (
            <Alert type="error" message="Upload failed. Please try again." style={{ marginTop: 12 }} />
          )}
        </Card>
      )}

      {currentStep === 1 && (
        <Card>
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
              {/* Row 1 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="name" label="Full Name" rules={[{ required: true, message: "Name is required" }]}>
                  <Input />
                </Form.Item>
                <Form.Item name="primary_skill" label="Primary Skill">
                  <Input />
                </Form.Item>
              </div>

              {/* Row 2 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="experience_years" label="Experience (years)">
                  <InputNumber min={0} max={50} style={{ width: "100%" }} />
                </Form.Item>
                <Form.Item name="location" label="Location">
                  <Input />
                </Form.Item>
              </div>

              {/* Row 3 */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
                <Form.Item name="skills" label="Skills">
                  <Select mode="tags" tokenSeparators={[","]} placeholder="Add skills…" />
                </Form.Item>
                <Form.Item name="certifications" label="Certifications">
                  <Select mode="tags" tokenSeparators={[","]} placeholder="Add certifications…" />
                </Form.Item>
              </div>

              {/* Row 4 — full width */}
              <Form.Item name="education" label="Education">
                <Input />
              </Form.Item>

              <Form.Item name="work_history" label="Work History">
                <TextArea rows={4} />
              </Form.Item>

              <Form.Item style={{ marginBottom: 0 }}>
                <Space>
                  <Button type="primary" htmlType="submit" loading={saveMutation.isPending}>
                    Save Profile
                  </Button>
                  <Button onClick={() => navigate("/profiles")}>Cancel</Button>
                </Space>
              </Form.Item>
            </Form>
          )}
        </Card>
      )}
    </div>
  );
}
