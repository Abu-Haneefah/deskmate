"use client";

import { useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Send, X } from "lucide-react";
import { useToast } from "@/components/shared/ToastProvider";
import { cn } from "@/lib/utils";
import { MOTION } from "@/config/motion";

interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
}

const SUGGESTIONS = [
  "How do I order on WhatsApp?",
  "Do you have bulk discounts?",
  "What bundles are available?",
  "Where do you deliver in Lagos?",
];

export function DeskbotWidget() {
  const pathname = usePathname();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "bot",
      text: "Hello, I'm Deskbot. Ask me anything about Deskmate supplies, bulk pricing, bundles, Lagos delivery, or QR receipts.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const msgCounterRef = useRef(0);

  // Hide floating storefront assistant inside /admin console
  if (pathname.startsWith("/admin")) {
    return null;
  }

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || loading) return;

    msgCounterRef.current += 1;
    const userMsg: ChatMessage = {
      id: `u-${msgCounterRef.current}`,
      role: "user",
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/ai/deskbot", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ message: trimmed }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      if (!res.ok || data.error) {
        toast({
          title: "Deskbot error",
          description: data.error || "Unable to reach the AI assistant right now.",
          variant: "error",
        });
      }
      msgCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${msgCounterRef.current}`,
          role: "bot",
          text:
            data.reply ||
            "I couldn't fetch an answer just now. Please reach us on WhatsApp at +234 906 911 5484.",
        },
      ]);
    } catch (err) {
      toast({
        title: "Deskbot error",
        description:
          err instanceof Error ? err.message : "Unable to connect right now.",
        variant: "error",
      });
      msgCounterRef.current += 1;
      setMessages((prev) => [
        ...prev,
        {
          id: `b-${msgCounterRef.current}`,
          role: "bot",
          text: "Unable to connect right now. You can also chat with our team on WhatsApp at +234 906 911 5484.",
        },
      ]);
    } finally {
      setLoading(false);
      window.setTimeout(() => {
        listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
      }, 60);
    }
  };

  return (
    <>
      {/* Floating Trigger */}
      <div className="fixed bottom-5 right-5 z-40 print:hidden">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Ask Deskbot"
          className="group inline-flex h-12 items-center gap-2.5 rounded-full border border-light-copper/40 bg-deep-ink pl-1.5 pr-5 text-xs font-semibold text-ivory shadow-[0_14px_34px_-10px_rgba(23,21,59,0.55)] transition-all hover:-translate-y-0.5 hover:bg-ink cursor-pointer"
        >
          {open ? (
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
              <X className="h-4 w-4 text-light-copper" />
            </span>
          ) : (
            <span className="h-9 w-9 overflow-hidden rounded-full border border-light-copper/45 bg-deep-ink shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/deskbot-avatar.jpg"
                alt="Deskbot"
                className="h-full w-full object-cover"
              />
            </span>
          )}
          <span>{open ? "Close" : "Ask Deskbot"}</span>
        </button>
      </div>

      {/* Chat Drawer */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: MOTION.duration.surface, ease: MOTION.ease.paper }}
            className="fixed bottom-20 right-5 z-50 flex h-[480px] w-[calc(100vw-2.5rem)] max-w-[370px] flex-col overflow-hidden rounded-2xl border border-outline-variant bg-ivory shadow-[0_24px_60px_-20px_rgba(23,21,59,0.4)] print:hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-deep-ink px-5 py-4 text-ivory">
              <div className="flex items-center gap-2.5">
                <span className="h-9 w-9 overflow-hidden rounded-full border border-light-copper/45 bg-deep-ink shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="/images/deskbot-avatar.jpg"
                    alt="Deskbot"
                    className="h-full w-full object-cover"
                  />
                </span>
                <div>
                  <p className="font-serif text-lg font-semibold leading-none">
                    Ask <span className="italic font-normal text-light-copper">Deskbot</span>
                  </p>
                  <p className="mt-0.5 text-[10px] text-ivory/60">
                    Deskmate AI assistant
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close Deskbot"
                className="rounded-lg p-1 text-ivory/60 hover:bg-white/10 hover:text-ivory cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Messages */}
            <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={cn(
                    "flex",
                    msg.role === "user" ? "justify-end" : "justify-start"
                  )}
                >
                  <div
                    className={cn(
                      "max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed",
                      msg.role === "user"
                        ? "rounded-br-sm bg-ink text-white"
                        : "rounded-bl-sm border border-outline-variant bg-surface-lowest text-graphite"
                    )}
                  >
                    {msg.text}
                  </div>
                </div>
              ))}

              {loading && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-sm border border-outline-variant bg-surface-lowest px-3.5 py-2.5 text-xs text-slate">
                    Thinking…
                  </div>
                </div>
              )}

              {messages.length === 1 && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {SUGGESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => void sendMessage(q)}
                      className="rounded-full border border-outline-variant bg-surface-lowest px-3 py-1 text-[11px] font-medium text-ink transition-colors hover:border-copper/50 hover:bg-copper-tint/50 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void sendMessage(input);
              }}
              className="flex items-center gap-2 border-t border-outline-variant bg-surface-lowest p-3"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about supplies, pricing, delivery…"
                className="h-9 flex-1 rounded-[10px] border border-outline-variant bg-ivory/60 px-3 text-xs text-graphite outline-none focus:border-ink"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-ink text-white transition-colors hover:bg-deep-ink disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5 text-light-copper" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
