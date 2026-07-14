import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { agentApi } from '../services/api';

interface Message {
  role: 'user' | 'agent';
  text: string;
  products?: Array<{
    id: string;
    title: string;
    price: number;
    condition: string;
    seller: string;
  }>;
}

export default function ChatBox() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'agent',
      text: '你好！我是 WorkBuddy 🎓，你的校园二手交易助手。\n我可以帮你搜索商品、推荐好物、解答问题～',
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', text: userMsg }]);
    setLoading(true);

    try {
      const res = await agentApi.chat(userMsg);
      setMessages((prev) => [
        ...prev,
        {
          role: 'agent',
          text: res.data.reply,
          products: res.data.products,
        },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: 'agent', text: '抱歉，我现在无法回应，请稍后再试。' },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Toggle Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 flex items-center justify-center text-2xl z-50 transition-transform hover:scale-110"
        title="WorkBuddy AI 助手"
      >
        {isOpen ? '✕' : '🤖'}
      </button>

      {/* Chat Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 h-[500px] bg-white rounded-xl shadow-2xl border z-50 flex flex-col">
          {/* Header */}
          <div className="p-4 border-b bg-primary-600 text-white rounded-t-xl">
            <h3 className="font-semibold">🤖 WorkBuddy 助手</h3>
            <p className="text-xs text-primary-100">AI 驱动的校园二手交易助手</p>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div
                key={i}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 whitespace-pre-wrap text-sm ${
                    msg.role === 'user'
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  {msg.text}
                  {msg.products && msg.products.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {msg.products.map((p) => (
                        <Link
                          key={p.id}
                          to={`/products/${p.id}`}
                          className="block text-xs bg-white rounded p-2 hover:bg-primary-50"
                        >
                          <span className="font-medium">{p.title}</span>
                          <span className="text-red-500 ml-2">¥{p.price}</span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg px-4 py-2 text-sm text-gray-500">
                  思考中...
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="p-4 border-t">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="输入你的问题..."
                className="flex-1 px-3 py-2 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-primary-500"
              />
              <button
                onClick={handleSend}
                disabled={loading}
                className="px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 text-sm font-medium disabled:opacity-50"
              >
                发送
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
