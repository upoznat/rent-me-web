import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCheck,
  ExternalLink,
  MapPin,
  MessageSquare,
  Phone,
  PhoneOff,
  Search,
  Send,
} from 'lucide-react';
import { Conversation } from '../types/rental';
import { SafeImage } from './SafeImage';

interface MessagesViewProps {
  conversations: Conversation[];
  initialConversationId?: string | null;
  onSendMessage: (conversationId: string, text: string) => void;
  onMarkAsRead: (conversationId: string) => void;
  onSelectItemById: (equipmentId: string) => void;
  onBrowseCatalog: () => void;
}

type ThreadFilter = 'all' | 'unread' | 'moj_oglas' | 'moj_upit';

export function MessagesView({
  conversations,
  initialConversationId = null,
  onSendMessage,
  onMarkAsRead,
  onSelectItemById,
  onBrowseCatalog,
}: MessagesViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(
    initialConversationId ?? conversations[0]?.id ?? null
  );
  const [mobileShowChat, setMobileShowChat] = useState<boolean>(Boolean(initialConversationId));
  const [filter, setFilter] = useState<ThreadFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedId(initialConversationId);
      setMobileShowChat(true);
    }
  }, [initialConversationId]);

  const unreadTotal = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) => {
      if (filter === 'unread' && conv.unreadCount === 0) return false;
      if (filter === 'moj_oglas' && conv.role !== 'moj_oglas') return false;
      if (filter === 'moj_upit' && conv.role !== 'moj_upit') return false;
      if (q) {
        const haystack =
          `${conv.participantName} ${conv.equipmentTitle} ${conv.participantCity} ${conv.messages.map((m) => m.text).join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [conversations, filter, searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedId) ?? filteredConversations[0] ?? null,
    [conversations, selectedId, filteredConversations]
  );

  useEffect(() => {
    if (activeConversation && activeConversation.unreadCount > 0) {
      onMarkAsRead(activeConversation.id);
    }
  }, [activeConversation?.id, activeConversation?.unreadCount, onMarkAsRead]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeConversation?.id, activeConversation?.messages.length]);

  const handleSelectThread = (conv: Conversation) => {
    setSelectedId(conv.id);
    setMobileShowChat(true);
    if (conv.unreadCount > 0) {
      onMarkAsRead(conv.id);
    }
  };

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    const cleaned = draft.trim();
    if (!cleaned) return;
    onSendMessage(activeConversation.id, cleaned);
    setDraft('');
  };

  return (
    <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] dark:border-[#1F2937] pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#111827] dark:text-[#F9FAFB] tracking-tight">
            Poruke
          </h1>
          <p className="text-sm text-[#4B5563] dark:text-[#9CA3AF] mt-1.5 max-w-2xl">
            Direktna komunikacija sa kupcima, zakupcima i oglašivačima za dogovor oko termina,
            preuzimanja i detalja oglasa.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF] shrink-0">
          <span>
            Razgovora:{' '}
            <strong className="text-[#111827] dark:text-[#F9FAFB]">{conversations.length}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Nepročitanih:{' '}
            <strong
              className={
                unreadTotal > 0
                  ? 'text-[#1D4ED8] dark:text-[#60A5FA]'
                  : 'text-[#111827] dark:text-[#F9FAFB]'
              }
            >
              {unreadTotal}
            </strong>
          </span>
        </div>
      </div>

      {conversations.length === 0 ? (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl p-12 text-center space-y-3">
          <div className="w-11 h-11 rounded-xl bg-[#F3F4F6] dark:bg-[#1E293B] text-[#6B7280] dark:text-[#9CA3AF] flex items-center justify-center mx-auto">
            <MessageSquare className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-base font-semibold text-[#111827] dark:text-[#F9FAFB]">
            Trenutno nemate poruka
          </p>
          <p className="text-sm text-[#6B7280] dark:text-[#9CA3AF] max-w-md mx-auto">
            Kada pošaljete upit putem opcije „Kontaktiraj oglašivača” ili dobijete poruku za vaš
            oglas, razgovor će se pojaviti ovde.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] rounded-lg transition-colors"
            >
              Pregledaj oglase
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-[#E5E7EB] dark:border-[#263244] rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[580px]">
          {/* Left column: Threads list */}
          <aside
            className={`lg:col-span-4 border-b lg:border-b-0 lg:border-r border-[#E5E7EB] dark:border-[#263244] flex flex-col ${
              mobileShowChat ? 'hidden lg:flex' : 'flex'
            }`}
          >
            {/* Search & filter controls */}
            <div className="p-3.5 border-b border-[#E5E7EB] dark:border-[#263244] space-y-2.5">
              <div className="relative">
                <Search
                  className="w-4 h-4 text-[#6B7280] dark:text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pretraži po imenu ili oglasu..."
                  aria-label="Pretraži poruke"
                  className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA]"
                />
              </div>

              <div
                role="tablist"
                aria-label="Filter razgovora"
                className="flex items-center gap-1 overflow-x-auto pb-0.5"
              >
                {(
                  [
                    { id: 'all', label: 'Sve' },
                    { id: 'unread', label: `Nepročitane (${unreadTotal})` },
                    { id: 'moj_oglas', label: 'Moji oglasi' },
                    { id: 'moj_upit', label: 'Moji upiti' },
                  ] as const
                ).map((tab) => {
                  const isActive = filter === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setFilter(tab.id)}
                      className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        isActive
                          ? 'bg-[#111827] dark:bg-[#2563EB] text-white'
                          : 'text-[#4B5563] dark:text-[#9CA3AF] hover:bg-[#F3F4F6] dark:hover:bg-[#1E293B]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Thread list */}
            <div className="divide-y divide-[#E5E7EB] dark:divide-[#263244] overflow-y-auto flex-1 max-h-[540px]">
              {filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-xs text-[#6B7280] dark:text-[#9CA3AF]">
                  Nema razgovora koji odgovaraju izabranom filteru.
                </div>
              ) : (
                filteredConversations.map((conv) => {
                  const isSelected = activeConversation?.id === conv.id;
                  const lastMsg = conv.messages[conv.messages.length - 1];
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => handleSelectThread(conv)}
                      className={`w-full text-left p-3.5 transition-colors flex items-start gap-3 ${
                        isSelected
                          ? 'bg-[#EFF6FF]/80 dark:bg-[#1D4ED8]/20'
                          : 'hover:bg-[#F7F8FA] dark:hover:bg-[#161F2E]'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-lg overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] border border-[#E5E7EB] dark:border-[#263244] shrink-0">
                        <SafeImage
                          src={conv.equipmentImage}
                          alt={conv.equipmentTitle}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`text-sm truncate ${
                              conv.unreadCount > 0
                                ? 'font-bold text-[#111827] dark:text-[#F9FAFB]'
                                : 'font-semibold text-[#111827] dark:text-[#F9FAFB]'
                            }`}
                          >
                            {conv.participantName}
                          </span>
                          <span className="text-[11px] font-mono text-[#6B7280] dark:text-[#9CA3AF] whitespace-nowrap shrink-0">
                            {conv.updatedAt}
                          </span>
                        </div>

                        <div className="text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] truncate">
                          {conv.equipmentTitle}
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <p
                            className={`text-xs truncate ${
                              conv.unreadCount > 0
                                ? 'font-semibold text-[#111827] dark:text-[#E5E7EB]'
                                : 'text-[#6B7280] dark:text-[#9CA3AF]'
                            }`}
                          >
                            {lastMsg?.sender === 'me' ? 'Vi: ' : ''}
                            {lastMsg?.text ?? ''}
                          </p>
                          {conv.unreadCount > 0 && (
                            <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 text-[10px] font-bold font-mono rounded-full bg-[#1D4ED8] dark:bg-[#2563EB] text-white shrink-0">
                              {conv.unreadCount}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right column: Active conversation */}
          <section
            className={`lg:col-span-8 flex flex-col min-h-[520px] ${
              mobileShowChat ? 'flex' : 'hidden lg:flex'
            }`}
          >
            {!activeConversation ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-sm text-[#6B7280] dark:text-[#9CA3AF]">
                Izaberite razgovor sa leve strane da biste pregledali poruke.
              </div>
            ) : (
              <>
                {/* Conversation top bar */}
                <div className="px-4 sm:px-5 py-3.5 border-b border-[#E5E7EB] dark:border-[#263244] space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <button
                        type="button"
                        onClick={() => setMobileShowChat(false)}
                        aria-label="Nazad na listu poruka"
                        className="lg:hidden p-1.5 -ml-1.5 text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#111827] dark:hover:text-[#F9FAFB] rounded-lg"
                      >
                        <ArrowLeft className="w-5 h-5" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center flex-wrap gap-2">
                          <h2 className="text-sm sm:text-base font-bold text-[#111827] dark:text-[#F9FAFB]">
                            {activeConversation.participantName}
                          </h2>
                          <span className="text-[11px] font-medium text-[#6B7280] dark:text-[#9CA3AF]">
                            ·{' '}
                            {activeConversation.role === 'moj_oglas'
                              ? 'Upit za vaš oglas'
                              : 'Vaš upit oglašivaču'}
                          </span>
                        </div>

                        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs mt-0.5">
                          {activeConversation.participantVerifiedPhone ? (
                            <span className="inline-flex items-center gap-1 font-medium text-[#047857] dark:text-[#34D399]">
                              <Phone className="w-3 h-3" aria-hidden="true" />
                              Verifikovan putem telefona
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF]">
                              <PhoneOff className="w-3 h-3" aria-hidden="true" />
                              Nije verifikovan putem telefona
                            </span>
                          )}
                          <span aria-hidden="true" className="text-[#D1D5DB] dark:text-[#475569]">
                            ·
                          </span>
                          <span className="inline-flex items-center gap-1 text-[#6B7280] dark:text-[#9CA3AF]">
                            <MapPin className="w-3 h-3" aria-hidden="true" />
                            {activeConversation.participantCity}
                          </span>
                        </div>
                      </div>
                    </div>

                    {activeConversation.participantPhone && (
                      <a
                        href={`tel:${activeConversation.participantPhone.replace(/\s+/g, '')}`}
                        className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold text-[#111827] dark:text-[#F9FAFB] bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] hover:border-[#1D4ED8] dark:hover:border-[#60A5FA] rounded-lg transition-colors shrink-0"
                      >
                        <Phone className="w-3.5 h-3.5 text-[#047857] dark:text-[#34D399]" />
                        {activeConversation.participantPhone}
                      </a>
                    )}
                  </div>

                  {/* Listing context strip */}
                  <div className="flex items-center justify-between gap-3 bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#E5E7EB] dark:border-[#263244] rounded-lg px-3 py-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-md overflow-hidden bg-[#ECEFF3] dark:bg-[#1E293B] shrink-0">
                        <SafeImage
                          src={activeConversation.equipmentImage}
                          alt={activeConversation.equipmentTitle}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#111827] dark:text-[#F9FAFB] truncate">
                          {activeConversation.equipmentTitle}
                        </div>
                        <div className="text-[11px] font-mono tabular-nums text-[#6B7280] dark:text-[#9CA3AF]">
                          {activeConversation.priceLabel}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSelectItemById(activeConversation.equipmentId)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0"
                    >
                      Otvori oglas
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                {/* Messages stream */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3 bg-[#F7F8FA]/60 dark:bg-[#0B0F17]/50 max-h-[400px]">
                  {activeConversation.messages.map((msg) => {
                    const isMine = msg.sender === 'me';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] sm:max-w-[75%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                            isMine
                              ? 'bg-[#1D4ED8] dark:bg-[#2563EB] text-white rounded-br-xs'
                              : 'bg-white dark:bg-[#161F2E] text-[#111827] dark:text-[#F9FAFB] border border-[#E5E7EB] dark:border-[#263244] rounded-bl-xs'
                          }`}
                        >
                          {msg.text}
                        </div>
                        <div className="flex items-center gap-1 mt-1 px-1 text-[11px] text-[#6B7280] dark:text-[#9CA3AF] font-mono">
                          <span>{msg.timestamp}</span>
                          {isMine && (
                            <CheckCheck
                              className="w-3.5 h-3.5 text-[#1D4ED8] dark:text-[#60A5FA]"
                              aria-hidden="true"
                            />
                          )}
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>

                {/* Reply composer */}
                <form
                  onSubmit={handleSend}
                  className="p-3.5 sm:p-4 border-t border-[#E5E7EB] dark:border-[#263244] bg-white dark:bg-[#111827] flex items-end gap-2.5"
                >
                  <label htmlFor="chat-reply-input" className="sr-only">
                    Napišite poruku
                  </label>
                  <textarea
                    id="chat-reply-input"
                    rows={1}
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSend(e);
                      }
                    }}
                    placeholder={`Napišite odgovor korisniku ${activeConversation.participantName}...`}
                    className="flex-1 px-3.5 py-2.5 text-sm bg-[#F7F8FA] dark:bg-[#161F2E] border border-[#D1D5DB] dark:border-[#334155] rounded-lg text-[#111827] dark:text-[#F9FAFB] placeholder:text-[#6B7280] focus:outline-none focus:border-[#1D4ED8] dark:focus:border-[#60A5FA] resize-none"
                  />
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8] disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    <Send className="w-4 h-4" aria-hidden="true" />
                    <span className="hidden sm:inline">Pošalji</span>
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
