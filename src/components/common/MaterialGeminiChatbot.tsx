import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  X,
  Minimize2,
  Maximize2,
  Trash2,
  Bot,
  User,
  Compass,
  ArrowRight,
  ShieldCheck,
  Check,
  Copy
} from 'lucide-react';
import { useNotification } from '../../context/NotificationContext';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
}

export const MaterialGeminiChatbot: React.FC = () => {
  const { notifyInfo } = useNotification();
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-1',
      role: 'model',
      text: 'Welcome to Celeste Holidays! Need assistance? I am here to **Look for Help** and answer any questions regarding our 5-star dinner cruises, sunset catamaran voyages, private yacht charters, or boarding at Dubai Harbour Slip 14 Gate 1.\n\nHow may I help you today?',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && !isMinimized) {
      scrollToBottom();
      inputRef.current?.focus();
    }
  }, [messages, isOpen, isMinimized]);

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputValue).trim();
    if (!text || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages((prev) => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Build conversation history excluding welcome greeting for clean prompt
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome-1')
        .map((m) => ({
          role: m.role,
          text: m.text
        }));

      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: historyPayload
        })
      });

      if (!res.ok) {
        throw new Error(`HTTP error ${res.status}`);
      }

      const data = await res.json();
      const botReply = data.reply || 'Thank you for your inquiry. How else may I assist your Dubai excursion?';

      const assistantMessage: ChatMessage = {
        id: `model-${Date.now()}`,
        role: 'model',
        text: botReply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err: any) {
      console.error('Chat error:', err);
      const errorMessage: ChatMessage = {
        id: `error-${Date.now()}`,
        role: 'model',
        text: 'I apologize for the momentary delay. Our Dubai Harbour concierge team is also standing by at +971 4 392 8844 or WhatsApp +971 55 932 3853 to assist you immediately.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages((prev) => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text);
    setCopiedId(id);
    notifyInfo('Response copied to clipboard.');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: 'model',
        text: 'Conversation reset. How may I assist your Dubai excursion or private yacht charter planning?',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  const suggestionChips = [
    'Dinner Cruise packages & menu',
    'Sunset cruise timings & pricing',
    'Private yacht charter rates',
    'Where is boarding at Dubai Harbour?',
    'What is your cancellation policy?'
  ];

  return (
    <>
      {/* 1. MATERIAL DESIGN 3 FLOATING ACTION BUTTON (FAB) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => {
            setIsOpen(true);
            setIsMinimized(false);
          }}
          className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-[12px] bg-[#0047b3] hover:bg-[#003b99] text-white m3-elevation-3 transition-colors duration-150 cursor-pointer"
          aria-label="Look for Help"
        >
          <Sparkles className="w-4 h-4 text-white shrink-0" />
          <span className="text-xs font-medium tracking-wide">Concierge Help</span>
        </button>
      )}

      {/* 2. MATERIAL DESIGN 3 ELEVATED CHAT DIALOG */}
      {isOpen && (
        <div
          className={`fixed right-4 sm:right-5 bottom-4 sm:bottom-5 z-50 w-[calc(100vw-2rem)] sm:w-[400px] bg-white rounded-[12px] m3-elevation-3 border border-slate-200 flex flex-col overflow-hidden transition-all duration-200 animate-fadeIn ${
            isMinimized ? 'h-14' : 'h-[580px] max-h-[84vh]'
          }`}
        >
          {/* M3 TOP APP BAR */}
          <div className="bg-[#0047b3] text-white px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-[8px] bg-white/15 flex items-center justify-center text-white">
                <Compass className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="font-medium text-sm leading-tight text-white">
                  Celeste Concierge
                </h3>
                <span className="text-[11px] text-blue-100 block">
                  Dubai Harbour Berth Slip 14
                </span>
              </div>
            </div>

            {/* M3 Top Bar Action Icons */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                className="p-1.5 rounded-[8px] hover:bg-white/15 text-white/85 hover:text-white transition cursor-pointer"
                title="Clear conversation"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsMinimized(!isMinimized)}
                className="p-1.5 rounded-[8px] hover:bg-white/15 text-white/85 hover:text-white transition cursor-pointer"
                title={isMinimized ? 'Expand window' : 'Minimize window'}
              >
                {isMinimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-[8px] hover:bg-white/15 text-white/85 hover:text-white transition cursor-pointer"
                title="Close chat"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* M3 SCROLLABLE CONVERSATION THREAD */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#f8fafc]">
                {messages.map((msg) => {
                  const isUser = msg.role === 'user';
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} group`}
                    >
                      <div className="flex items-end gap-2 max-w-[92%]">
                        {!isUser && (
                          <div className="w-7 h-7 rounded-full bg-[#0047b3] text-white flex items-center justify-center shrink-0 mb-1 shadow-xs">
                            <Bot className="w-4 h-4" />
                          </div>
                        )}

                        <div
                          className={`p-3.5 text-xs leading-relaxed transition-all ${
                            isUser
                              ? 'bg-[#e8f0fe] text-[#001d4d] rounded-[12px] border border-blue-200 font-medium'
                              : 'bg-white text-slate-800 rounded-[12px] border border-slate-200'
                          }`}
                        >
                          <div className="whitespace-pre-line break-words space-y-1">
                            {/* Format bold markdown and clean bullet points */}
                            {msg.text.split('\n').map((line, i) => {
                              const trimmed = line.trim();
                              if (trimmed.startsWith('•') || trimmed.startsWith('-')) {
                                return (
                                  <div key={i} className="flex items-start gap-1.5 pl-1 my-0.5">
                                    <span className="text-[#0047b3] font-bold">•</span>
                                    <span>{renderFormattedLine(trimmed.substring(1).trim())}</span>
                                  </div>
                                );
                              }
                              return <p key={i}>{renderFormattedLine(line)}</p>;
                            })}
                          </div>

                          <div className="flex items-center justify-between gap-2 mt-2 pt-1 border-t border-slate-200/40 text-[10px] text-slate-400">
                            <span>{msg.timestamp}</span>
                            {!isUser && (
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.text)}
                                className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-500 hover:text-[#0047b3] flex items-center gap-1 cursor-pointer"
                                title="Copy answer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-emerald-600 font-semibold">Copied</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Copy</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {isUser && (
                          <div className="w-7 h-7 rounded-full bg-[#e8f0fe] text-[#0047b3] border border-blue-200 flex items-center justify-center shrink-0 mb-1">
                            <User className="w-4 h-4" />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}

                {/* M3 Typing / Reasoning Indicator */}
                {isLoading && (
                  <div className="flex items-center gap-2 max-w-[85%] animate-fadeIn">
                    <div className="w-7 h-7 rounded-full bg-[#0047b3] text-white flex items-center justify-center shrink-0 shadow-xs">
                      <Bot className="w-4 h-4" />
                    </div>
                    <div className="bg-white border border-slate-200/70 p-3 rounded-2xl rounded-tl-xs shadow-xs flex items-center gap-2 text-xs text-slate-500">
                      <div className="flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-[#0047b3] animate-bounce" style={{ animationDelay: '0ms' }} />
                        <span className="w-2 h-2 rounded-full bg-[#0047b3] animate-bounce" style={{ animationDelay: '150ms' }} />
                        <span className="w-2 h-2 rounded-full bg-[#0047b3] animate-bounce" style={{ animationDelay: '300ms' }} />
                      </div>
                      <span className="text-[11px] font-medium text-slate-500">Celeste Concierge is thinking...</span>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* M3 ASSIST / SUGGESTION CHIPS */}
              <div className="px-3 py-2 bg-white border-t border-slate-200">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-[11px]">
                  {suggestionChips.map((chip, idx) => (
                    <button
                      key={idx}
                      type="button"
                      disabled={isLoading}
                      onClick={() => handleSendMessage(chip)}
                      className="px-2.5 py-1 rounded-[6px] bg-slate-100 hover:bg-[#e8f0fe] text-slate-700 hover:text-[#0047b3] border border-slate-200 font-medium whitespace-nowrap transition cursor-pointer disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>

              {/* M3 OUTLINED INPUT CONTAINER */}
              <div className="p-3 bg-white border-t border-slate-200">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      placeholder="Ask about packages, timings, or yachts..."
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      disabled={isLoading}
                      className="w-full bg-white border border-slate-300 focus:border-[#0047b3] rounded-[8px] px-3 py-2 text-xs text-slate-900 placeholder-slate-400 outline-none transition disabled:opacity-60"
                    />
                  </div>

                  {/* M3 Filled Send Button */}
                  <button
                    type="submit"
                    disabled={!inputValue.trim() || isLoading}
                    className="w-9 h-9 rounded-[8px] bg-[#0047b3] hover:bg-[#003b99] text-white flex items-center justify-center shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition cursor-pointer"
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
};

// Helper to render bold markdown **text** inside messages safely
function renderFormattedLine(text: string) {
  const parts = text.split(/(\*\*.*?\*\*)/g);
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return part;
  });
}
