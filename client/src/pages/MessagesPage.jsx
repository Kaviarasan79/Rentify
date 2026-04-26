import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { MessageCircle, Users } from 'lucide-react';
import { apiRequest, buildImageUrl } from '../lib/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ChatPanel } from '../components/ChatPanel.jsx';
import { EmptyState } from '../components/EmptyState.jsx';
import { formatDateRange } from '../lib/format.js';

function otherParticipant(booking, userId) {
  if (!booking) return null;
  return String(booking.renter?._id || booking.renter) === String(userId)
    ? booking.owner
    : booking.renter;
}

export default function MessagesPage() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const [threads, setThreads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadThreads() {
      setLoading(true);
      setError('');
      try {
        const data = await apiRequest('/chat/threads');
        if (active) {
          setThreads(data.threads || []);
        }
      } catch (err) {
        if (active) {
          setError(err.message);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadThreads();

    return () => {
      active = false;
    };
  }, []);

  const explicitBookingId = searchParams.get('bookingId');
  const selectedBookingId = explicitBookingId || threads[0]?.booking?._id || '';
  const selectedThread = useMemo(
    () => threads.find(thread => String(thread.booking?._id) === String(selectedBookingId)),
    [threads, selectedBookingId]
  );

  useEffect(() => {
    if (!explicitBookingId && threads.length) {
      setSearchParams({ bookingId: threads[0].booking._id });
    }
  }, [explicitBookingId, threads, setSearchParams]);

  if (loading) {
    return (
      <div className="page-shell">
        <div className="card-surface h-[30rem] animate-pulse" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="page-shell">
        <EmptyState title="Messages unavailable" description={error} actionLabel="Go home" actionTo="/" />
      </div>
    );
  }

  if (!threads.length) {
    return (
      <div className="page-shell">
        <EmptyState
          title="No conversations yet"
          description="Once a booking is created, you can coordinate pickup and delivery here."
          actionLabel="Browse listings"
          actionTo="/browse"
        />
      </div>
    );
  }

  return (
    <div className="page-shell grid gap-8 xl:grid-cols-[0.38fr_0.62fr]">
      <aside className="card-surface overflow-hidden">
        <div className="border-b border-sand px-5 py-4">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Messages</p>
          <h1 className="mt-2 font-display text-3xl text-ink">Your threads</h1>
        </div>
        <div className="divide-y divide-sand">
          {threads.map(thread => {
            const other = otherParticipant(thread.booking, user._id) || {};
            const active = String(thread.booking._id) === String(selectedBookingId);
            return (
              <button
                key={thread.booking._id}
                onClick={() => setSearchParams({ bookingId: thread.booking._id })}
                className={`flex w-full items-center gap-4 px-5 py-4 text-left transition ${
                  active ? 'bg-brand-50' : 'hover:bg-mist'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-2xl bg-brand-100 text-sm font-bold text-brand-700">
                  {other.avatar ? (
                    <img src={buildImageUrl(other.avatar)} alt={other.name} className="h-full w-full object-cover" />
                  ) : (
                    other.name?.[0] || 'R'
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <div className="truncate font-semibold text-ink">
                      {other.name || 'Conversation'} - {thread.booking.item?.title}
                    </div>
                    {thread.unreadCount ? (
                      <span className="rounded-full bg-brand-500 px-2 py-1 text-xs font-semibold text-white">
                        {thread.unreadCount}
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-1 truncate text-xs text-slate-500">
                    {formatDateRange(thread.booking.startDate, thread.booking.endDate)}
                  </div>
                  <div className="mt-1 truncate text-sm text-slate-500">
                    {thread.lastMessage?.body || 'No messages yet'}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      <section className="space-y-6">
        <div className="card-surface p-6">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.25em] text-brand-600">Conversation</p>
              <h2 className="font-display text-3xl text-ink">
                {selectedThread?.booking.item?.title || 'Select a thread'}
              </h2>
            </div>
          </div>
          <p className="mt-3 text-sm text-slate-500">
            Keep the handoff smooth with clear messages, timing, and pickup details.
          </p>
        </div>

        {selectedThread ? (
          <ChatPanel
            key={selectedThread.booking._id}
            bookingId={selectedThread.booking._id}
            title={`${selectedThread.booking.item?.title || 'Booking'} thread`}
          />
        ) : (
          <EmptyState
            title="Select a conversation"
            description="Pick a thread on the left to open the chat."
          />
        )}
      </section>
    </div>
  );
}
