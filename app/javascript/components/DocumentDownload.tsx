import React from "react";
import { Button, Space } from "antd";
import { FileWordOutlined, FilePdfOutlined, DownloadOutlined } from "@ant-design/icons";

interface DocumentUrls {
  resume_docx: string | null;
  resume_pdf: string | null;
  cover_letter_docx: string | null;
  cover_letter_pdf: string | null;
}

interface Props {
  documents: DocumentUrls;
}

function DownloadButton({ url, label, icon }: { url: string | null; label: string; icon: React.ReactNode }) {
  if (!url) return null;
  return (
    <a href={url} download>
      <Button icon={icon} size="small">
        {label}
      </Button>
    </a>
  );
}

export default function DocumentDownload({ documents }: Props) {
  return (
    <Space wrap size={8}>
      <DownloadButton url={documents.resume_docx} label="Resume .docx" icon={<FileWordOutlined />} />
      <DownloadButton url={documents.resume_pdf} label="Resume .pdf" icon={<FilePdfOutlined />} />
      <DownloadButton url={documents.cover_letter_docx} label="Cover Letter .docx" icon={<FileWordOutlined />} />
      <DownloadButton url={documents.cover_letter_pdf} label="Cover Letter .pdf" icon={<FilePdfOutlined />} />
    </Space>
  );
}
