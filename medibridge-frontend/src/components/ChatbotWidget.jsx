import React, { useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/axios';

const initialBotMessage = {
  role: 'bot',
  text: "Hello! I'm the MediBridge Assistant. I can help you with platform usage, order tracking, and kit information. How can I help you today?",
  timestamp: new Date().toISOString(),
  is_emergency: false,
};

const ChatbotWidget = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([initialBotMessage]);
  const [unreadEmergencyCount, setUnreadEmergencyCount] = useState(0);

  const sessionIdRef = useRef((globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`));
  const endRef = useRef(null);

  const emergencyCount = useMemo(
    () => messages.filter((m) => m.role === 'bot' && m.is_emergency).length,
    [messages]
  );

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) setUnreadEmergencyCount(0);
  }, [isOpen]);

  const appendMessage = (message) => {
    setMessages((prev) => [...prev, message]);
  };

  const handleSend = async () => {
    const trimmed = input.trim();
    if (!trimmed || isLoading) return;

    appendMessage({
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
      is_emergency: false,
    });
    setInput('');
    setIsLoading(true);

    try {
      const { data } = await api.post('/chatbot/message', {
        message: trimmed,
        session_id: sessionIdRef.current,
      });
      const payload = data?.data || {};
      const botMessage = {
        role: 'bot',
        text: payload.response || "I'm not sure I understood that. Could you rephrase your question?",
        timestamp: new Date().toISOString(),
        is_emergency: !!payload.is_emergency,
      };
      appendMessage(botMessage);
      if (botMessage.is_emergency && !isOpen) {
        setUnreadEmergencyCount((n) => n + 1);
      }
    } catch {
      appendMessage({
        role: 'bot',
        text: 'I am having trouble connecting right now. Please try again in a moment.',
        timestamp: new Date().toISOString(),
        is_emergency: false,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <>
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-[9999] w-[360px] h-[500px] bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-100 bg-gray-50 flex items-center justify-between">
            <div>
              <h3 className="text-sm font-extrabold text-gray-900">MediBridge Assistant</h3>
              <p className="text-[11px] text-gray-500">Ask me anything about the platform</p>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-gray-200 text-gray-500 font-bold"
              aria-label="Close chatbot"
            >
              ×
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-3 py-3 space-y-2 bg-gray-50">
            {messages.map((m, idx) => (
              <div key={`${m.timestamp}-${idx}`} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={[
                    'max-w-[85%] px-3 py-2 rounded-2xl text-sm shadow-sm',
                    m.role === 'user'
                      ? 'bg-green-600 text-white rounded-br-md'
                      : m.is_emergency
                        ? 'bg-red-100 text-red-800 border border-red-300 rounded-bl-md'
                        : 'bg-white text-gray-800 border border-gray-200 rounded-bl-md',
                  ].join(' ')}
                >
                  {m.is_emergency && m.role === 'bot' && (
                    <p className="text-[11px] font-black uppercase tracking-wider mb-1">⚠️ Emergency Alert</p>
                  )}
                  <p className="whitespace-pre-line">{m.text}</p>
                  <p className={`mt-1 text-[10px] ${m.role === 'user' ? 'text-green-100' : 'text-gray-400'}`}>
                    {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            ))}

            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 rounded-2xl rounded-bl-md px-3 py-2 text-sm text-gray-500 shadow-sm">
                  <span className="inline-flex gap-1">
                    <span className="animate-bounce [animation-delay:-0.3s]">.</span>
                    <span className="animate-bounce [animation-delay:-0.15s]">.</span>
                    <span className="animate-bounce">.</span>
                  </span>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="p-3 border-t border-gray-100 bg-white flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              disabled={isLoading}
              placeholder="Type your message..."
              className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none disabled:bg-gray-100"
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="w-10 h-10 rounded-lg bg-primary-600 text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary-700"
              aria-label="Send message"
            >
              ➤
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen((v) => !v)}
        className="fixed bottom-6 right-6 z-[9999] w-14 h-14 rounded-full bg-primary-600 text-white shadow-xl hover:bg-primary-700 transition flex items-center justify-center"
        aria-label="Open chatbot"
      >
        💬
        {(unreadEmergencyCount > 0 || emergencyCount > 0) && !isOpen && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-red-600 text-white text-[10px] font-black flex items-center justify-center">
            {unreadEmergencyCount || emergencyCount}
          </span>
        )}
      </button>
    </>
  );
};

export default ChatbotWidget;
