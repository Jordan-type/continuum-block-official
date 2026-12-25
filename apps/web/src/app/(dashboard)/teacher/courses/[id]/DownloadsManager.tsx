"use client";

import React, { useState } from "react";
import { Plus, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCreateDownloadMutation } from "@/state/api";

interface DownloadsManagerProps {
  course: Course;
}

const DownloadsManager: React.FC<DownloadsManagerProps> = ({ course }) => {
  const [createDownload, { isLoading }] = useCreateDownloadMutation();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [fileUrl, setFileUrl] = useState("");
  const [fileType, setFileType] = useState("");

  const downloads = (course as any).downloads || [];

  const resetForm = () => {
    setTitle("");
    setFileUrl("");
    setFileType("");
    setShowForm(false);
  };

  const handleCreate = async () => {
    if (!title.trim() || !fileUrl.trim()) return;
    await createDownload({
      courseId: course._id,
      title: title.trim(),
      fileUrl: fileUrl.trim(),
      fileType: fileType.trim() || undefined,
    });
    resetForm();
  };

  return (
    <div
      className="bg-customgreys-darkGrey mt-4 p-4 rounded-lg"
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.target as HTMLElement).tagName !== "TEXTAREA") e.preventDefault();
      }}
    >
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xl font-semibold text-secondary-foreground">Downloads</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setShowForm((p) => !p)}>
          <Plus className="mr-1 h-4 w-4" /> Add Download
        </Button>
      </div>

      {showForm && (
        <div className="mb-4 space-y-2 rounded-lg border border-customgreys-dirtyGrey p-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="File title" />
          <Input value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="File URL" />
          <Input value={fileType} onChange={(e) => setFileType(e.target.value)} placeholder="File type, e.g. PDF (optional)" />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={handleCreate} disabled={!title.trim() || !fileUrl.trim() || isLoading}>
              {isLoading ? "Adding..." : "Add"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {downloads.length === 0 ? (
        <p className="text-sm text-customgreys-dirtyGrey">No downloads yet.</p>
      ) : (
        <div className="space-y-2">
          {downloads.map((download: any, index: number) => (
            <div key={index} className="flex items-center justify-between rounded-lg border border-customgreys-dirtyGrey p-3">
              <div className="flex items-center gap-3">
                <FileDown className="size-5 shrink-0 text-primary-400" />
                <p className="text-sm font-medium text-white-100">{download.title}</p>
              </div>
              {download.fileType ? (
                <span className="text-xs uppercase text-customgreys-dirtyGrey">{download.fileType}</span>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DownloadsManager;
