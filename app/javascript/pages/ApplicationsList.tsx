import React, { useState, useEffect } from "react";
import { Select, Card, Skeleton } from "antd";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/axios";
import ListToolbar from "../components/ui/ListToolbar";
import ApplicationsTable, { type ApplicationRow } from "../components/ui/ApplicationsTable";

interface ApplicationsResponse {
  applications: ApplicationRow[];
  meta: { total: number; page: number; per_page: number };
}

export default function ApplicationsList() {
  const [searchField, setSearchField] = useState("profile_name");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | undefined>(undefined);
  const [page, setPage] = useState(1);

  useEffect(() => { document.title = "Job Applications | WK Marketing"; }, []);

  const { data, isLoading } = useQuery<ApplicationsResponse>({
    queryKey: ["applications", { searchField, searchTerm, status: statusFilter, page }],
    queryFn: () => {
      const params: Record<string, string | number> = { page };
      if (statusFilter) params.status = statusFilter;
      if (searchTerm) { params.q = searchTerm; params.search_field = searchField; }
      return api.get("/applications.json", { params }).then((r) => r.data);
    },
  });

  return (
    <Card style={{ borderRadius: 8 }}>
      <ListToolbar
        searchFields={[
          { value: "profile_name", label: "Profile" },
          { value: "job_title", label: "Job Title" },
          { value: "company", label: "Company" },
        ]}
        onSearch={(field, term) => { setSearchField(field); setSearchTerm(term); setPage(1); }}
        filters={
          <Select
            placeholder="All statuses"
            allowClear
            style={{ width: 160 }}
            value={statusFilter}
            onChange={(v) => { setStatusFilter(v); setPage(1); }}
            options={[
              { label: "Saved", value: "saved" },
              { label: "Resume Generated", value: "resume_generated" },
              { label: "Applied", value: "applied" },
              { label: "Interview", value: "interview" },
              { label: "Offer", value: "offer" },
              { label: "Rejected", value: "rejected" },
              { label: "Closed", value: "closed" },
            ]}
          />
        }
        resultCount={data?.meta?.total}
        resultLabel="job application"
      />

      {isLoading && !data ? (
        <Skeleton active paragraph={{ rows: 8 }} style={{ padding: "16px 0" }} />
      ) : (
        <ApplicationsTable
          applications={data?.applications ?? []}
          loading={isLoading}
          total={data?.meta?.total ?? 0}
          page={page}
          onPageChange={setPage}
          fromPath="/applications"
        />
      )}
    </Card>
  );
}
