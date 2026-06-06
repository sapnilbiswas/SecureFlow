import React, { useState, useRef, useEffect } from 'react';
import { api } from '../../services/api';
import Spinner from '../shared/Spinner';

const SUGGESTED_QUESTIONS = [
  'How many transactions were blocked today?',
  'What is the average risk score this week?',
  'Which merchant has the most flagged transactions?',
  'Show me the trend in high-risk transactions',
];

const MessageBubble = ({ msg }) => (
  <div className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
    <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed
      ${msg.role === 'user'
        ? 'bg-brand-600 text-white rounded-br-sm'
        : 'bg-surface-600 text-white/90 rounded-bl-sm border border-white/5'
      }`}
    >
      {msg.content}

      {/* Data points */}
      {msg.dataPoints?.length > 0 && (
        <ul className="mt-2 space-y-1 border-t border-white/10 pt-2">
          {msg.dataPoints.map((dp, i) => (
            <li key={i} className="text-xs text-white/70 flex items-start gap-1.5">
              <span className="text-brand-300 flex-shrink-0">•</span>
              {dp}
            </li>
          ))}
        </ul>
      )}

      {/* Confidence */}
      {msg.confidence && (
        <p className="text-[10px] text-white/30 mt-1.5 capitalize">
          Confidence: {msg.confidence}
        </p>
      )}
    </div>
  </div>
);

/**
 * AIChatPanel — floating Gemini NL query assistant.
 */
const AIChatPanel = () => {
  const [open, setOpen]       = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm SecureFlow AI. Ask me anything about your fraud data — trends, merchants, risk scores, or specific transactions.",
    },
  ]);
  const [input, setInput]     = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef             = useRef(null);
  const inputRef              = useRef(null);

  useEffect(() => {
    if (open && inputRef.current) {
      inputRef.current.focus();
    }
  }, [open]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (question) => {
    const q = question || input.trim();
    if (!q || loading) return;

    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: q }]);
    setLoading(true);

    try {
      const res = await api.post('/ai/query', { question: q });
      const { answer, dataPoints, confidence } = res.data.data;
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: answer, dataPoints, confidence },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: err.response?.data?.message || 'Sorry, I encountered an error. Please try again.',
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <>
      {/* Toggle button */}
      <button
        id="ai-chat-toggle"
        onClick={() => setOpen((o) => !o)}
        className={`fixed bottom-6 right-6 z-40 w-14 h-14 rounded-2xl flex items-center justify-center
                    shadow-glass transition-all duration-300 group
                    ${open ? 'bg-surface-700 border border-white/10' : 'bg-brand-600 glow-brand'}`}
        aria-label="Toggle AI assistant"
      >
        {open ? (
          <svg className="w-5 h-5 text-white/60" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        ) : (
          <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 2C6.477 2 2 6.477 2 12c0 2.042.612 3.943 1.664 5.524L2.5 21l3.69-1.107A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm-1 14H9v-2h2v2zm4 0h-2v-2h2v2zm1-5H8V9h8v2z" />
          </svg>
        )}
      </button>

      {/* Panel */}
      {open && (
        <div className="fixed bottom-24 right-6 z-40 w-96 max-h-[600px] flex flex-col
                        glass-card shadow-glass animate-slide-in">
          {/* Header */}
          <div className="flex items-center gap-3 p-4 border-b border-white/5">
            <div className="w-8 h-8 rounded-xl bg-brand-600 flex items-center justify-center">
              <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-white">SecureFlow AI</p>
              <p className="text-[10px] text-white/40">Powered by Gemini 1.5 Flash</p>
            </div>
            <button
              onClick={() => setMessages([messages[0]])}
              className="ml-auto text-xs text-white/30 hover:text-white/60 transition-colors"
            >
              Clear
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-[250px] max-h-[380px]">
            {messages.map((msg, i) => (
              <MessageBubble key={i} msg={msg} />
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-sm text-white/40">
                <Spinner size="xs" />
                Analyzing your data...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Suggested questions */}
          {messages.length === 1 && (
            <div className="px-4 pb-3 flex gap-1.5 flex-wrap">
              {SUGGESTED_QUESTIONS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="text-[10px] px-2 py-1 rounded-lg bg-brand-600/15 text-brand-400
                             border border-brand-500/20 hover:bg-brand-600/25 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          )}

          {/* Input */}
          <div className="p-3 border-t border-white/5 flex gap-2">
            <input
              id="ai-chat-input"
              ref={inputRef}
              type="text"
              className="input-field text-sm py-2"
              placeholder="Ask about fraud trends, risk scores..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              disabled={loading}
            />
            <button
              id="ai-chat-send"
              onClick={() => sendMessage()}
              disabled={!input.trim() || loading}
              className="btn-primary px-3 py-2 flex-shrink-0 disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                  d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AIChatPanel;
