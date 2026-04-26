import { useEffect, useMemo, useRef, useState } from 'react';
import { SendHorizontal, MessageCircle } from 'lucide-react';
import { apiRequest } from '../lib/api.js';
import { useSocket } from '../context/SocketContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { formatDate } from '../lib/format.js';

function uniqueMessages(messages) {
  const seen = new Set();
  return messages.filter(message => {
    const id = message._id || `${message.sender?._id || message.sender}-${message.createdAt}`;
    if (seen.has(id)) return false;
    seen.add(id);
    return true;
  });
}

export function ChatPanel({ bookingId, title = 'Conversation' }) {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [messages, setMessages] = useState([]);
  const [body, setBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const scrollRef = useRef(null);

  const sortedMessages = useMemo(
    () => [...messages].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    [messages]
  );

  useEffect(() => {
    if (!bookingId) {
      return undefined;
    }

    let mounted = true;

    async function loadMessages() {
      setLoading(true);
      try {
        const data = await apiRequest(`/chat/threads/${bookingId}/messages`);
        if (mounted) {
          setMessages(uniqueMessages(data.messages || []));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadMessages();

    const handleMessage = message => {
      if (String(message.booking) !== String(bookingId)) {
        return;
      }

      setMessages(current => uniqueMessages([...current, message]));
    };

    socket?.emit('chat:join', { bookingId });
    socket?.on('chat:new-message', handleMessage);

    return () => {
      mounted = false;
      socket?.off('chat:new-message', handleMessage);
    };
  }, [bookingId, socket]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [sortedMessages]);

  async function sendMessage(event) {
    event.preventDefault();
    if (!body.trim()) {
      return;
    }

    setSending(true);
    try {
      const data = await apiRequest(`/chat/threads/${bookingId}/messages`, {
        method: 'POST',
        body: { body }
      });
      setMessages(current => uniqueMessages([...current, data.message]));
      setBody('');
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="overflow-hidden rounded-[1.75rem] border border-white/70 bg-white shadow-soft">
      <div className="flex items-center justify-between border-b border-sand px-5 py-4">
        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-500">
            <MessageCircle className="h-4 w-4" />
            Chat
          </div>
          <h3 className="text-lg font-display text-ink">{title}</h3>
        </div>
        <div className="text-xs text-slate-500">{user?.name}</div>
      </div>

      <div ref={scrollRef} className="max-h-[26rem] space-y-4 overflow-y-auto px-5 py-5">
        {loading ? (
          <div className="rounded-2xl bg-sand/50 p-4 text-sm text-slate-500">Loading messages...</div>
        ) : sortedMessages.length ? (
          sortedMessages.map(message => {
            const isMine = String(message.sender?._id || message.sender) === String(user?._id);
            return (
              <div key={message._id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={[
                    'max-w-[75%] rounded-3xl px-4 py-3 text-sm shadow-sm',
                    isMine ? 'bg-ink text-white' : 'bg-sand text-ink'
                  ].join(' ')}
                >
                  <div className="mb-1 text-[11px] opacity-70">
                    {isMine ? 'You' : message.sender?.name || 'Member'} - {formatDate(message.createdAt)}
                  </div>
                  <p className="whitespace-pre-wrap leading-6">{message.body}</p>
                </div>
              </div>
            );
          })
        ) : (
          <div className="rounded-2xl border border-dashed border-sand p-6 text-sm text-slate-500">
            No messages yet. Say hello and coordinate the handoff.
          </div>
        )}
      </div>

      <form onSubmit={sendMessage} className="border-t border-sand p-4">
        <div className="flex gap-3">
          <textarea
            value={body}
            onChange={event => setBody(event.target.value)}
            rows={2}
            placeholder="Write a message..."
            className="min-h-[54px] flex-1 resize-none rounded-2xl border border-sand bg-mist px-4 py-3 text-sm outline-none ring-0 transition focus:border-brand-300"
          />
          <button
            type="submit"
            disabled={sending}
            className="inline-flex items-center gap-2 rounded-2xl bg-ink px-5 py-3 text-sm font-semibold text-white transition hover:bg-slate-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <SendHorizontal className="h-4 w-4" />
            Send
          </button>
        </div>
      </form>
    </section>
  );
}
