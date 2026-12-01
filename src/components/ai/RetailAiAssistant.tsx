import React, { useState, useEffect, useRef } from 'react';
import {
  Bot,
  X,
  Send,
  Sparkles,
  RotateCcw,
  TrendingUp,
  Hourglass,
  Boxes,
  ShoppingBag,
  ArrowRight,
} from 'lucide-react';
import type {
  Product,
  ProductBatch,
  SaleTransaction,
  ShopSettings,
  ActiveTab,
} from '../../types';
import { useLanguage } from '../../i18n/LanguageContext';
import {
  askRetailAi,
  buildStoreSnapshot,
  type ChatMessage,
} from '../../services/aiService';

interface RetailAiAssistantProps {
  products: Product[];
  batches: ProductBatch[];
  sales: SaleTransaction[];
  settings: ShopSettings;
  onNavigateTab: (tab: ActiveTab) => void;
  onOpenPos: () => void;
  hideTrigger?: boolean;
}

export const RetailAiAssistant: React.FC<RetailAiAssistantProps> = ({
  products,
  batches,
  sales,
  settings,
  onNavigateTab,
  onOpenPos,
  hideTrigger = false,
}) => {
  const { language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [inputQuery, setInputQuery] = useState('');
  const [isThinking, setIsThinking] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (messages.length === 0) {
      const welcomeText =
        language === 'hi'
          ? `नमस्ते! मैं आपका **Retail AI Copilot** हूँ।\n\nआप मुझसे आज की बिक्री, मुनाफे, जल्द एक्सपायर होने वाले सामान या कम स्टॉक के बारे में पूछ सकते हैं।`
          : `Hello! I am your **Retail AI Copilot** for **${settings.shopName || 'your store'}**.\n\nAsk me about today's sales, profit margins, near-expiry batches, or low stock.`;

      setMessages([
        {
          id: 'welcome_1',
          role: 'assistant',
          content: welcomeText,
          timestamp: new Date().toISOString(),
        },
      ]);
    }
  }, [language, settings.shopName, messages.length]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isOpen, isThinking]);

  const handleSendMessage = async (queryText?: string) => {
    const textToSend = (queryText || inputQuery).trim();
    if (!textToSend || isThinking) return;

    const userMsg: ChatMessage = {
      id: `user_${Date.now()}`,
      role: 'user',
      content: textToSend,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputQuery('');
    setIsThinking(true);

    try {
      const snapshot = buildStoreSnapshot(products, batches, sales, settings);
      const history = messages.map((m) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      }));

      const { text, actionTag } = await askRetailAi(textToSend, history, snapshot, language);

      setMessages((prev) => [
        ...prev,
        {
          id: `ai_${Date.now()}`,
          role: 'assistant',
          content: text,
          timestamp: new Date().toISOString(),
          actionTag,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `ai_err_${Date.now()}`,
          role: 'assistant',
          content:
            language === 'hi'
              ? 'क्षमा करें, उत्तर तैयार करने में समस्या आई। कृपया पुनः प्रयास करें।'
              : 'Sorry, I encountered an issue preparing the response. Please try again.',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsThinking(false);
    }
  };

  const handleActionClick = (actionTag: string) => {
    if (actionTag === 'pos') {
      onOpenPos();
      setIsOpen(false);
    } else if (['products', 'expiry', 'inventory', 'analytics'].includes(actionTag)) {
      onNavigateTab(actionTag as ActiveTab);
      setIsOpen(false);
    }
  };

  const suggestedQuestions =
    language === 'hi'
      ? [
          'आज कितनी बिक्री और मुनाफा हुआ?',
          'अगले 7 दिनों में कौन से सामान एक्सपायर होंगे?',
          'किस सामान का स्टॉक कम है?',
          'मुनाफा बढ़ाने का सुझाव दें',
        ]
      : [
          "How much did we sell today?",
          'Which items expire in 7 days?',
          'Which items need restocking?',
          'Tips to improve profit margin',
        ];

  const getActionLabel = (tag: string) => {
    switch (tag) {
      case 'expiry':
        return {
          label: language === 'hi' ? 'एक्सपायरी देखें' : 'View Expiry Control',
          icon: Hourglass,
          color:
            'text-orange-700 bg-orange-50 border-orange-200 dark:bg-orange-950/60 dark:border-orange-800 dark:text-orange-300',
        };
      case 'inventory':
        return {
          label: language === 'hi' ? 'कम स्टॉक देखें' : 'View Low Stock',
          icon: Boxes,
          color:
            'text-amber-700 bg-amber-50 border-amber-200 dark:bg-amber-950/60 dark:border-amber-800 dark:text-amber-300',
        };
      case 'analytics':
        return {
          label: language === 'hi' ? 'बिक्री चार्ट देखें' : 'View Profit Analytics',
          icon: TrendingUp,
          color:
            'text-emerald-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300',
        };
      case 'pos':
        return {
          label: language === 'hi' ? 'बिल काउंटर खोलें' : 'Open Billing Counter',
          icon: ShoppingBag,
          color:
            'text-brand-700 bg-emerald-50 border-emerald-200 dark:bg-emerald-950/60 dark:border-emerald-800 dark:text-emerald-300',
        };
      default:
        return {
          label: 'Open Screen',
          icon: ArrowRight,
          color: 'text-slate-700 bg-slate-50 border-slate-200',
        };
    }
  };

  return (
    <>
      {/* Bottom-right small trigger icon */}
      {!isOpen && !hideTrigger && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label="Ask Retail AI Copilot"
          title="Ask Retail AI Copilot"
          className="fixed bottom-[76px] right-4 lg:bottom-6 lg:right-6 z-40 w-12 h-12 sm:w-auto sm:h-11 sm:px-4 rounded-full bg-slate-900 dark:bg-brand-600 hover:bg-slate-800 dark:hover:bg-brand-700 text-white shadow-lg flex items-center justify-center gap-2 transition-all active:scale-95 ring-2 ring-white dark:ring-[#131b24]"
        >
          <div className="relative">
            <Bot className="w-5 h-5" aria-hidden="true" />
            <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <span className="hidden sm:inline font-bold text-xs tracking-tight">Ask AI</span>
        </button>
      )}

      {/* Responsive Chat Window (Full screen on mobile, docked bottom-right card on sm+) */}
      {isOpen && (
        <div className="fixed inset-0 sm:inset-auto sm:bottom-6 sm:right-6 z-50 w-full sm:w-[400px] h-dvh sm:h-[580px] sm:max-h-[84dvh] bg-white dark:bg-[#131b24] sm:border border-slate-200 dark:border-slate-800 sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden modal-backdrop">
          {/* Header */}
          <div className="px-4 py-3 bg-slate-900 dark:bg-slate-950 text-white flex items-center justify-between shrink-0 pt-safe">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-brand-600 flex items-center justify-center shrink-0">
                <Bot className="w-4.5 h-4.5 text-white" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="font-bold text-sm leading-none">Retail AI Copilot</h3>
                  <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Live
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5 truncate">
                  {settings.shopName || 'Store Assistant'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setMessages([])}
                aria-label="Reset Chat"
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close AI Chat"
                className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50 dark:bg-[#0b1117]/60 text-xs">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed whitespace-pre-wrap shadow-xs ${
                    msg.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white dark:bg-[#131b24] text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-800 rounded-bl-sm'
                  }`}
                >
                  {msg.content}
                </div>

                {msg.actionTag && (
                  <div className="mt-1.5">
                    {(() => {
                      const action = getActionLabel(msg.actionTag);
                      const Icon = action.icon;
                      return (
                        <button
                          type="button"
                          onClick={() => handleActionClick(msg.actionTag!)}
                          className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${action.color}`}
                        >
                          <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>{action.label}</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      );
                    })()}
                  </div>
                )}

                <span className="text-[10px] text-slate-400 mt-0.5 px-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}

            {isThinking && (
              <div className="flex items-center gap-2 text-slate-500 bg-white dark:bg-[#131b24] px-3.5 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-800 w-fit">
                <Sparkles className="w-4 h-4 text-brand-600 animate-spin" aria-hidden="true" />
                <span className="text-xs font-medium">Checking live store records...</span>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Suggestions */}
          <div className="px-3 py-2 bg-white dark:bg-[#131b24] border-t border-slate-100 dark:border-slate-800 overflow-x-auto scrollbar-none flex items-center gap-1.5 shrink-0">
            {suggestedQuestions.map((q, idx) => (
              <button
                key={`sugg_${idx}`}
                type="button"
                disabled={isThinking}
                onClick={() => handleSendMessage(q)}
                className="px-3 py-1.5 rounded-full bg-slate-100 hover:bg-emerald-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium whitespace-nowrap border border-slate-200 dark:border-slate-700 shrink-0"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="p-3 bg-white dark:bg-[#131b24] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2 shrink-0 pb-safe"
          >
            <input
              type="text"
              value={inputQuery}
              onChange={(e) => setInputQuery(e.target.value)}
              placeholder={
                language === 'hi'
                  ? 'बिक्री, मुनाफा या स्टॉक के बारे में पूछें...'
                  : 'Ask about sales, stock, expiries...'
              }
              className="flex-1 min-h-[44px] px-3.5 py-2 text-base sm:text-sm rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            />
            <button
              type="submit"
              aria-label="Send message"
              disabled={!inputQuery.trim() || isThinking}
              className="w-11 h-11 bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white rounded-xl flex items-center justify-center shrink-0"
            >
              <Send className="w-4.5 h-4.5" aria-hidden="true" />
            </button>
          </form>
        </div>
      )}
    </>
  );
};
