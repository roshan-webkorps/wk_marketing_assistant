import React, { useEffect } from "react";
import { Form, Input, Button, Card, Typography, message } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/axios";

const { Title, Text } = Typography;

interface LoginPayload {
  email: string;
  password: string;
}

export default function SignIn() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  useEffect(() => { document.title = "Sign In | WK Marketing"; }, []);

  const mutation = useMutation({
    mutationFn: (payload: LoginPayload) => api.post("/login", payload),
    onSuccess: ({ data }) => {
      queryClient.setQueryData(["currentUser"], data);
      navigate("/dashboard", { replace: true });
    },
    onError: (err: any) => {
      message.error(err.response?.data?.error ?? "Invalid email or password");
    },
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#f5f7fa",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Card style={{ width: 400, boxShadow: "0 2px 16px rgba(0,0,0,0.08)" }}>
        <div style={{ textAlign: "center", marginBottom: 32 }}>
          <div
            style={{
              width: 48,
              height: 48,
              background: "#002b5e",
              borderRadius: 8,
              margin: "0 auto 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Text style={{ color: "#fff", fontWeight: 700, fontSize: 18 }}>W</Text>
          </div>
          <Title level={4} style={{ margin: 0 }}>
            WK Marketing Assistant
          </Title>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Sign in to your account
          </Text>
        </div>

        <Form
          layout="vertical"
          onFinish={(values) => mutation.mutate(values)}
          requiredMark={false}
        >
          <Form.Item
            name="email"
            rules={[{ required: true, message: "Email is required" }, { type: "email" }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Email address" size="large" />
          </Form.Item>

          <Form.Item
            name="password"
            rules={[{ required: true, message: "Password is required" }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Password" size="large" />
          </Form.Item>

          <Form.Item>
            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              loading={mutation.isPending}
              style={{ background: "#002b5e", borderColor: "#002b5e" }}
            >
              Sign In
            </Button>
          </Form.Item>
        </Form>
      </Card>
    </div>
  );
}
