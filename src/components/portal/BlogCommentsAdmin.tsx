import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  EyeOff,
  MessageSquare,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { usePlc } from '../../context/PlcContext';
import type { BlogComment } from '../../types/plc';
import { containsUrduScript } from '../SafeRichText';

export const BlogCommentsAdmin: React.FC = () => {
  const { state, updateBlogCommentStatus, replyToBlogComment, deleteBlogComment } = usePlc();

  const [statusFilter, setStatusFilter] = useState<'all' | BlogComment['status']>('all');
  const [search, setSearch] = useState('');
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyDraft, setReplyDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const counts = useMemo(() => {
    const pending = state.blogComments.filter((c) => c.status === 'pending').length;
    const approved = state.blogComments.filter((c) => c.status === 'approved').length;
    const hidden = state.blogComments.filter((c) => c.status === 'hidden').length;
    return { total: state.blogComments.length, pending, approved, hidden };
  }, [state.blogComments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...state.blogComments]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (!q) return true;
        return (
          c.authorName.toLowerCase().includes(q) ||
          c.blogTitle.toLowerCase().includes(q) ||
          c.question.toLowerCase().includes(q)
        );
      });
  }, [state.blogComments, statusFilter, search]);

  const startReply = (c: BlogComment) => {
    setReplyingId(c.id);
    setReplyDraft(c.advocateReply ?? '');
    setFeedback('');
  };

  const saveReply = (id: string) => {
    replyToBlogComment(id, replyDraft);
    setReplyingId(null);
    setReplyDraft('');
    setFeedback('Official advocate reply saved and published live on the article.');
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Stats Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 tabular-nums">
        {[
          { label: 'Total Comments', val: counts.total, filter: 'all' as const, color: 'text-[#064D2C]' },
          { label: 'Pending Review', val: counts.pending, filter: 'pending' as const, color: 'text-amber-700' },
          { label: 'Approved & Live', val: counts.approved, filter: 'approved' as const, color: 'text-[#08783C]' },
          { label: 'Hidden', val: counts.hidden, filter: 'hidden' as const, color: 'text-[#4F6156]' },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => setStatusFilter(item.filter)}
            className={`bg-white border p-4 text-left cursor-pointer transition-colors ${
              statusFilter === item.filter ? 'border-[#064D2C] bg-[#EDF4EF]/50' : 'border-[#174A32]/15'
            }`}
          >
            <p className="text-[11px] font-semibold text-[#4F6156]">{item.label}</p>
            <p className={`font-display text-3xl mt-1 ${item.color}`}>{item.val}</p>
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3 bg-[#EDF4EF] border border-[#08783C]/35 text-[#064D2C] font-bold">
          {feedback}
        </div>
      )}

      <div className="bg-white border border-[#174A32]/15">
        <div className="p-4 border-b border-[#174A32]/12 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl text-[#101411]">
              Article Comments &amp; Q&amp;A Moderation
            </h3>
            <p className="text-[11px] text-[#4F6156]">
              Every public submission waits in Pending Review until an advocate approves or hides it. Private article inquiries go to Portal → Enquiries.
            </p>
          </div>
          <div className="relative w-full sm:w-auto">
            <Search className="w-3.5 h-3.5 text-[#4F6156] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search commenter or article..."
              className="pl-8 pr-3 py-2 sm:py-1.5 border border-[#174A32]/25 bg-[#FAF9F4] w-full sm:w-56 outline-none focus:border-[#064D2C]"
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-12 px-4 text-center text-[#4F6156]">
            <MessageSquare className="w-8 h-8 text-[#C5A56A] mx-auto mb-2" />
            <p className="font-semibold">
              {counts.total === 0
                ? 'No public article comments submitted yet.'
                : 'No comments match the selected filter.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#174A32]/10">
            {filtered.map((cmt) => {
              const qIsUr = containsUrduScript(cmt.question);
              const isConfirming = confirmDeleteId === cmt.id;
              return (
                <div key={cmt.id} className="p-4 space-y-3">
                  <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-[10.5px] font-bold">
                        <span
                          className={
                            cmt.status === 'approved'
                              ? 'text-[#08783C]'
                              : cmt.status === 'pending'
                                ? 'text-amber-700'
                                : 'text-[#4F6156]'
                          }
                        >
                          {cmt.status.toUpperCase()}
                        </span>
                        <span className="text-[#101411]">{cmt.authorName}</span>
                        <span className="text-[#A88952]">on “{cmt.blogTitle}”</span>
                        <span className="text-[#4F6156] tabular-nums">{cmt.createdAt.slice(0, 10)}</span>
                      </div>
                      <p
                        dir={qIsUr ? 'rtl' : 'ltr'}
                        className={`text-sm text-[#18211C] whitespace-pre-wrap leading-relaxed ${
                          qIsUr ? 'font-urdu text-right text-base leading-[2]' : ''
                        }`}
                      >
                        {cmt.question}
                      </p>
                      {cmt.advocateReply && replyingId !== cmt.id && (
                        <div className="mt-2 p-3 bg-[#EDF4EF] border-s-2 border-s-[#064D2C]">
                          <p className="text-[10.5px] font-bold text-[#064D2C] mb-1 inline-flex items-center gap-1">
                            <ShieldCheck className="w-3.5 h-3.5" />
                            {cmt.repliedBy || 'PLC Advocate'} Reply:
                          </p>
                          <p className="text-xs text-[#18211C] whitespace-pre-wrap">
                            {cmt.advocateReply}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {isConfirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              deleteBlogComment(cmt.id);
                              setConfirmDeleteId(null);
                              setFeedback('Comment deleted.');
                            }}
                            className="px-2.5 py-1.5 bg-red-700 text-white font-bold cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2.5 py-1.5 border border-[#174A32]/25 font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          {cmt.status !== 'approved' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateBlogCommentStatus(cmt.id, 'approved');
                                setFeedback('Comment approved and published live on /blogs.');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#064D2C] text-white font-bold cursor-pointer hover:bg-[#08783C]"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                          )}
                          {cmt.status !== 'hidden' && (
                            <button
                              type="button"
                              onClick={() => {
                                updateBlogCommentStatus(cmt.id, 'hidden');
                                setFeedback('Comment hidden from the public article page.');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#174A32]/25 font-semibold cursor-pointer hover:bg-[#FAF9F4]"
                            >
                              <EyeOff className="w-3.5 h-3.5" /> Hide
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startReply(cmt)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-[#064D2C]/35 text-[#064D2C] font-bold cursor-pointer hover:bg-[#EDF4EF]"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            {cmt.advocateReply ? 'Edit Reply' : 'Reply'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(cmt.id)}
                            className="p-1.5 text-red-700 border border-red-200 hover:bg-red-50 cursor-pointer"
                            aria-label="Delete comment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {replyingId === cmt.id && (
                    <div className="pt-2 space-y-2">
                      <textarea
                        rows={3}
                        value={replyDraft}
                        onChange={(e) => setReplyDraft(e.target.value)}
                        placeholder="Write official PLC Advocate reply (saving approves & publishes this Q&A live)..."
                        className="w-full p-3 border border-[#064D2C]/35 bg-[#FAF9F4] focus:bg-white outline-none"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => saveReply(cmt.id)}
                          className="px-4 py-1.5 bg-[#064D2C] text-white font-bold cursor-pointer hover:bg-[#08783C]"
                        >
                          Save &amp; Publish Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingId(null);
                            setReplyDraft('');
                          }}
                          className="px-3 py-1.5 border border-[#174A32]/25 font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
