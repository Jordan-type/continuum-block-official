"use client";

import React, { useState } from "react";
import { Plus, Link as LinkIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateResourceMutation } from "@/state/api";

interface ResourcesManagerProps {
  course: Course;
}

const ResourcesManager: React.FC<ResourcesManagerProps> = ({ course }) => {
  const [createResource, { isLoading }] = useCreateResourceMutation();
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [description, setDescription] = useState("");

  const resources = (course as any).resources || [];

  const resetForm = () => {
    setTitle("");
    setUrl("");
    setDescription("");
    setShowForm(false);
  };

  const handleCreate = async () => {
    if (!title.trim() || !url.trim()) return;
    await createResource({
      courseId: course._id,
      title: title.trim(),
      url: url.trim(),
      description: description.trim() || undefined,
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
        <h2 className="text-xl font-semibold text-secondary-foreground">Resources</h2>
        <Button type="button" variant="outline" size="sm" onClick={() => setShowForm((p) => !p)}>
          <Plus className="mr-1 h-4 w-4" /> Add Resource
        </Button>
      </div>

      {showForm && (
        <div className="mb-4 space-y-2 rounded-lg border border-customgreys-dirtyGrey p-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" />
          <Input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Link URL" />
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Description (optional)"
          />
          <div className="flex gap-2">
            <Button type="button" size="sm" onClick={handleCreate} disabled={!title.trim() || !url.trim() || isLoading}>
              {isLoading ? "Adding..." : "Add"}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={resetForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {resources.length === 0 ? (
        <p className="text-sm text-customgreys-dirtyGrey">No resources yet.</p>
      ) : (
        <div className="space-y-2">
          {resources.map((resource: any, index: number) => (
            <div key={index} className="flex items-start gap-3 rounded-lg border border-customgreys-dirtyGrey p-3">
              <LinkIcon className="mt-0.5 size-5 shrink-0 text-primary-400" />
              <div>
                <p className="text-sm font-medium text-white-100">{resource.title}</p>
                {resource.description ? (
                  <p className="text-xs text-customgreys-dirtyGrey">{resource.description}</p>
                ) : null}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default ResourcesManager;
