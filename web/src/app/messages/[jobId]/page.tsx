'use client';

import React, { use, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Check,
  CheckCheck,
  ImagePlus,
  Loader2,
  MessageSquare,
  Send,
  User,
} from 'lucide-react';
import { DashboardShell } from '@/components/layout/DashboardShell';
import { ImageSourcePicker } from '@/components/media/ImageSourcePicker';
import { useAuth } from '@/context/auth-context';
import { getAdminNavItems, getCustomerNavItems, getMechanicNavItems } from '@/lib/nav-items';
import { store } from '@/lib/supabase/client';
import { ChatMessage, Job } from '@/types/database';

export default function JobMessagesPage({
  params,
}: {
  params: Promise<{ jobId: string }>;
}) {
  const { jobId } = use(params);
  const { user, role } = useAuth();
  const [job, setJob] = useState<Job | undefined>(undefined);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [body, setBody] = useState('');
  const [attachmentUrl, setAttachmentUrl] = useState<string | null>(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [sending, setSending] = useState(false);

  const loadMessages = useCallback(async () => {
    const list = store.getMessages(jobId);
    setMessages(list);
    if (user && list.some((m) => !m.is_read && m.sender_id !== user.id)) {
      await store.markMessagesRead(jobId, user.id);
    }
  }, [jobId, user]);

  useEffect(() => {
    setJob(store.getJobById(jobId));
    void loadMessages();
    const unsub = store.subscribe('messages', () => {
      void loadMessages();
    });
    return () => unsub();
  }, [jobId, loadMessages]);

  const navItems =
    role === 'admin'
      ? getAdminNavItems()
      : role === 'mechanic'
      ? getMechanicNavItems({ primaryJobId: jobId })
      : getCustomerNavItems({ primaryJobId: jobId });

  const handleImageUpload = async (file: File) => {
    if (!file) return;
    setUploadingImg(true);
    const url = await store.uploadFileToStorage('chat', file);
    setUploadingImg(false);
    if (url) setAttachmentUrl(url);
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || (!body.trim() && !attachmentUrl)) return;
    setSending(true);

    const recipientId = role === 'customer' ? null : job?.customer_id;
    const created = await store.addMessage(
      {
        job_id: jobId,
        sender_id: user.id,
        sender_name: user.full_name,
        sender_role: role || 'customer',
        body: body.trim() || 'Shared an image attachment',
        attachment_url: attachmentUrl || undefined,
        is_read: false,
      },
      recipientId
    );
    setMessages((prev) => [...prev, created]);

    setBody('');
    setAttachmentUrl(null);
    setSending(false);
  };

  return (
    <DashboardShell
      title="Chat with Mechanic"
      subtitle={job ? `${job.job_number} • Realtime Chat` : 'Job Chat'}
      navItems={navItems}
    >
      <div className="max-w-2xl mx-auto space-y-4">
        {/* Header Bar */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#EFF6FF] flex items-center justify-center text-[#2563EB] shrink-0">
              <User className="w-5 h-5" />
            </div>
            <div>
              <Link
                href={`/job-cards/${jobId}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2563EB] hover:underline"
              >
                <ArrowLeft className="w-3 h-3" />
                <span>Back to Job Card</span>
              </Link>
              <h1 className="text-base sm:text-lg font-bold text-[#1E293B]">
                {role === 'mechanic'
                  ? job?.customer?.full_name || 'Vehicle Owner'
                  : job?.technician?.name || 'Chat with Mechanic'}
              </h1>
              <p className="text-xs text-[#64748B]">
                {job?.vehicle
                  ? `${job.vehicle.year} ${job.vehicle.make} ${job.vehicle.model}`
                  : 'Direct job conversation'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-[#DCFCE7] text-[#16A34A]">
            Realtime Active
          </span>
        </div>

        {/* Screen 16 Message Stream */}
        <div className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-4 sm:p-5 min-h-[380px] max-h-[520px] overflow-y-auto space-y-4">
          {messages.length === 0 ? (
            <div className="h-64 flex flex-col items-center justify-center text-center text-xs text-[#64748B] space-y-2">
              <MessageSquare className="w-8 h-8 text-[#CBD5E1]" />
              <p>No messages yet. Ask your mechanic about inspection photos, parts, or timing.</p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_id === user?.id;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? 'items-end' : 'items-start'} space-y-1`}
                >
                  <div
                    className={`max-w-[82%] px-4 py-3 space-y-1.5 ${
                      isMine
                        ? 'bg-[#DBEAFE] text-[#1E293B] rounded-2xl rounded-tr-sm'
                        : 'bg-[#F1F5F9] text-[#1E293B] rounded-2xl rounded-tl-sm'
                    }`}
                  >
                    <div className="text-[11px] font-semibold text-[#2563EB]">
                      {msg.sender_name} ({msg.sender_role})
                    </div>
                    {msg.attachment_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={msg.attachment_url}
                        alt="Chat attachment"
                        className="rounded-xl max-h-52 object-cover border border-[#E2E8F0]"
                      />
                    )}
                    <p className="text-xs sm:text-sm leading-relaxed">{msg.body}</p>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-[#94A3B8] px-1">
                    <span>
                      {new Date(msg.created_at).toLocaleTimeString([], {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    {isMine &&
                      (msg.is_read ? (
                        <span className="inline-flex items-center gap-0.5 text-[#16A34A]">
                          <CheckCheck className="w-3 h-3" /> Read
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-0.5">
                          <Check className="w-3 h-3" /> Sent
                        </span>
                      ))}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Screen 16 Rounded Composer Pill */}
        <form
          onSubmit={handleSend}
          className="rounded-2xl bg-[#FFFFFF] border border-[#E2E8F0] shadow-sm p-2.5 space-y-2"
        >
          {attachmentUrl && (
            <div className="text-xs text-[#16A34A] px-3">
              Image attached and ready to send.
            </div>
          )}
          <div className="flex items-center gap-2">
            <ImageSourcePicker
              label="Send Photo"
              sublabel="Take a photo with Camera or pick from Saved Files"
              loading={uploadingImg}
              onFileSelected={handleImageUpload}
              className="w-10 h-10 rounded-full bg-[#EFF6FF] text-[#2563EB] flex items-center justify-center cursor-pointer hover:bg-[#DBEAFE] shrink-0"
            >
              <ImagePlus className="w-4 h-4" />
            </ImageSourcePicker>
            <input
              type="text"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="Type a message..."
              className="flex-1 px-4 py-2.5 rounded-full bg-[#F8FAFC] border border-[#E2E8F0] text-xs sm:text-sm text-[#1E293B] placeholder-[#94A3B8] focus:border-[#2563EB] focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || (!body.trim() && !attachmentUrl)}
              className="w-10 h-10 rounded-full bg-[#2563EB] hover:bg-[#1D4ED8] text-white flex items-center justify-center disabled:opacity-50 shrink-0 transition-colors"
              aria-label="Send message"
            >
              {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}
