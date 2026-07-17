import React from "react";
import { Modal, Button, Form, Input, Select, Space, Alert } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/axios";
import { SKILL_OPTIONS } from "../lib/skills";

const { TextArea } = Input;

interface JobFormValues {
  title: string;
  company?: string;
  location?: string;
  employment_type?: string;
  remote_type?: string;
  apply_url?: string;
  skills?: string[];
  full_description: string;
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function JobNewModal({ open, onClose }: Props) {
  const queryClient = useQueryClient();
  const [form] = Form.useForm<JobFormValues>();

  const handleClose = () => {
    form.resetFields();
    onClose();
  };

  const createMutation = useMutation({
    mutationFn: async (values: JobFormValues) => {
      const res = await api.post("/jobs", values);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["jobs"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      handleClose();
    },
  });

  const footer = (
    <Space>
      <Button onClick={handleClose} disabled={createMutation.isPending}>
        Cancel
      </Button>
      <Button
        type="primary"
        icon={<PlusOutlined />}
        loading={createMutation.isPending}
        onClick={() => form.submit()}
      >
        Save Job
      </Button>
    </Space>
  );

  return (
    <Modal
      open={open}
      onCancel={handleClose}
      title="Add Job Manually"
      width={780}
      footer={footer}
      destroyOnClose
      maskClosable={false}
      styles={{ body: { maxHeight: "65vh", overflowY: "auto", paddingRight: 6 } }}
    >
      {createMutation.isError && (
        <Alert
          type="error"
          message="Failed to save job. Please check the form and try again."
          style={{ marginBottom: 16 }}
        />
      )}

      <Form
        form={form}
        layout="vertical"
        onFinish={(values) => createMutation.mutate(values)}
        style={{ marginTop: 8 }}
      >
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
          <Form.Item
            name="title"
            label="Job Title"
            rules={[{ required: true, message: "Title is required" }]}
          >
            <Input placeholder="e.g. Senior React Developer" />
          </Form.Item>
          <Form.Item name="company" label="Company">
            <Input placeholder="e.g. Acme Corp" />
          </Form.Item>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
          <Form.Item name="employment_type" label="Employment Type">
            <Select
              allowClear
              placeholder="Select type"
              options={[
                { label: "Full Time", value: "full_time" },
                { label: "Part Time", value: "part_time" },
                { label: "Contract", value: "contract" },
                { label: "Contract to Hire", value: "contract_to_hire" },
              ]}
            />
          </Form.Item>
          <Form.Item name="remote_type" label="Remote Type">
            <Select
              allowClear
              placeholder="Select remote type"
              options={[
                { label: "Remote", value: "remote" },
                { label: "Hybrid", value: "hybrid" },
                { label: "On-site", value: "onsite" },
              ]}
            />
          </Form.Item>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 24px" }}>
          <Form.Item name="location" label="Location">
            <Input placeholder="e.g. New York, NY" />
          </Form.Item>
          <Form.Item
            name="apply_url"
            label="Application URL"
            rules={[{ type: "url", message: "Enter a valid URL" }]}
          >
            <Input placeholder="https://..." />
          </Form.Item>
        </div>

        <Form.Item name="skills" label="Required Skills">
          <Select
            mode="multiple"
            placeholder="Select skills required by this job…"
            options={SKILL_OPTIONS}
          />
        </Form.Item>

        <Form.Item
          name="full_description"
          label="Job Description"
          rules={[{ required: true, message: "Paste the full job description" }]}
          style={{ marginBottom: 0 }}
        >
          <TextArea
            rows={8}
            placeholder="Paste the full job description here. This is used to tailor the resume and cover letter."
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}
