import React, { useState, useEffect } from "react";
import { Button, Select, Space, Card, Skeleton } from "antd";
import { PlusOutlined } from "@ant-design/icons";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/axios";
import ListToolbar from "../components/ui/ListToolbar";
import TableEmptyState from "../components/ui/TableEmptyState";
import JobsTableWithDrawer, { type SharedJob } from "../components/ui/JobsTableWithDrawer";
import JobNewModal from "../components/JobNewModal";
import { Typography } from "antd";

const { Text } = Typography;

interface JobsResponse {
  jobs: SharedJob[];
  meta: { total: number; page: number; per_page: number };
}

export default function JobsList() {
  const [searchField, setSearchField] = useState("title");
  const [searchTerm, setSearchTerm] = useState("");
  const [sourceFilter, setSourceFilter] = useState<string | undefined>(undefined);
  const [employmentFilter, setEmploymentFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);
  const [newModalOpen, setNewModalOpen] = useState(false);

  const { data, isLoading } = useQuery<JobsResponse>({
    queryKey: ["jobs", { searchField, searchTerm, source: sourceFilter, employment_type: employmentFilter, page }],
    queryFn: async () => {
      const params: Record<string, string | number> = { page };
      if (searchTerm) { params.q = searchTerm; params.search_field = searchField; }
      if (sourceFilter) params.source = sourceFilter;
      if (employmentFilter) params.employment_type = employmentFilter;
      const res = await api.get("/jobs", { params });
      return res.data;
    },
  });

  useEffect(() => { document.title = "Jobs | WK Marketing"; }, []);

  const resetPage = () => setPage(1);

  return (
    <div>
      <Card style={{ borderRadius: 8 }}>
        <ListToolbar
          searchFields={[
            { value: "title", label: "Title" },
            { value: "company", label: "Company" },
          ]}
          onSearch={(field, term) => { setSearchField(field); setSearchTerm(term); resetPage(); }}
          filters={
            <Space>
              <Select
                placeholder="All sources"
                allowClear
                style={{ width: 130 }}
                value={sourceFilter}
                onChange={(v) => { setSourceFilter(v); resetPage(); }}
                options={[
                  { label: "Dice", value: "dice" },
                  { label: "Manual", value: "manual" },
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
            </Space>
          }
          resultCount={data?.meta?.total}
          resultLabel="job"
          actions={
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => setNewModalOpen(true)}
            >
              New Job
            </Button>
          }
        />

        {isLoading && !data ? (
          <Skeleton active paragraph={{ rows: 8 }} style={{ padding: "16px 0" }} />
        ) : (
          <JobsTableWithDrawer
            jobs={data?.jobs ?? []}
            loading={isLoading}
            total={data?.meta?.total ?? 0}
            page={page}
            onPageChange={setPage}
            showActions
            emptyText={
              <TableEmptyState
                description="No jobs imported yet"
                action={
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    Run <code>rails jobs:import_all</code> to pull from all sources
                  </Text>
                }
              />
            }
          />
        )}
      </Card>

      <JobNewModal open={newModalOpen} onClose={() => setNewModalOpen(false)} />
    </div>
  );
}
