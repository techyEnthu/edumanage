"use client";

import React, { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Bell, Globe, Plus, Search, Send } from "lucide-react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Badge, getStatusBadgeVariant } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/StateViews";
import { useAuth } from "@/lib/auth-context";
import { useData } from "@/lib/data-context";
import { formatDate } from "@/lib/utils";

const noticeSchema = z.object({
  title: z.string().min(4, "Notice title is required"),
  content: z.string().min(10, "Announcement message must be at least 10 characters"),
  audience: z.enum(["All", "Students", "Teachers"]),
  priority: z.enum(["Normal", "Important", "Urgent"]),
  publishStatus: z.enum(["Published", "Draft"]),
});

type NoticeFormValues = z.infer<typeof noticeSchema>;

export default function NoticesPage() {
  const { user } = useAuth();
  const { notices, addNotice, toggleNoticePublish } = useData();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoticeFormValues>({
    resolver: zodResolver(noticeSchema),
    defaultValues: {
      title: "",
      content: "",
      audience: "All",
      priority: "Normal",
      publishStatus: "Published",
    },
  });

  const filtered = useMemo(() => {
    return notices.filter((n) => {
      const matchesSearch =
        n.title.toLowerCase().includes(search.toLowerCase()) ||
        n.content.toLowerCase().includes(search.toLowerCase());
      const matchesStatus = statusFilter === "All" || n.publishStatus === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [notices, search, statusFilter]);

  const onSubmit = (values: NoticeFormValues) => {
    addNotice({
      ...values,
      createdBy: user?.name ?? "Admin Office",
    });
    reset();
    setModalOpen(false);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <PageHeader
          title="Notices & Announcements"
          description="Create, schedule, and publish official institute updates for students and faculty."
          actions={
            <Button
              variant="secondary"
              onClick={() => {
                reset({
                  title: "",
                  content: "",
                  audience: "All",
                  priority: "Normal",
                  publishStatus: "Published",
                });
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" />
              Create Notice
            </Button>
          }
        />

        {/* Search & Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="relative flex-1 max-w-md">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search announcements..."
              className="h-9 w-full rounded-xl border border-slate-200 pl-10 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="All">All Notices</option>
            <option value="Published">Published</option>
            <option value="Draft">Drafts</option>
          </select>
        </div>

        {/* Notice List */}
        {filtered.length === 0 ? (
          <EmptyState
            title="No notices found"
            description="Create a new announcement to notify students and faculty."
            actionLabel="Create Notice"
            onAction={() => setModalOpen(true)}
          />
        ) : (
          <div className="space-y-4">
            {filtered.map((notice) => (
              <div
                key={notice.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6 shadow-xs space-y-3"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                      <Bell className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">{notice.title}</h3>
                        <Badge variant={getStatusBadgeVariant(notice.priority)}>
                          {notice.priority}
                        </Badge>
                        <Badge variant={getStatusBadgeVariant(notice.publishStatus)}>
                          {notice.publishStatus}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Audience: <span className="font-medium text-slate-600">{notice.audience}</span> •
                        Posted {formatDate(notice.createdAt)} by {notice.createdBy}
                      </p>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => toggleNoticePublish(notice.id)}
                  >
                    <Globe className="h-3.5 w-3.5" />
                    {notice.publishStatus === "Published" ? "Move to Draft" : "Publish Now"}
                  </Button>
                </div>

                <p className="text-sm text-slate-600 leading-relaxed pl-0 sm:pl-12">
                  {notice.content}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Notice Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Create Announcement"
        subtitle="Publish immediately or save as a draft for later review."
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
            <input
              type="text"
              {...register("title")}
              placeholder="e.g. Holiday Schedule & Lab Timings"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.title && <p className="mt-1 text-xs text-rose-600">{errors.title.message}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Audience</label>
              <select
                {...register("audience")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="All">All</option>
                <option value="Students">Students</option>
                <option value="Teachers">Teachers</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Priority</label>
              <select
                {...register("priority")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="Normal">Normal</option>
                <option value="Important">Important</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                {...register("publishStatus")}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                <option value="Published">Published</option>
                <option value="Draft">Draft</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Message</label>
            <textarea
              rows={4}
              {...register("content")}
              placeholder="Write clear announcement details..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
            {errors.content && (
              <p className="mt-1 text-xs text-rose-600">{errors.content.message}</p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="secondary">
              <Send className="h-3.5 w-3.5" />
              Save Notice
            </Button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
}
