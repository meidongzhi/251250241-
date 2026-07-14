import OpenAI from 'openai';
import { SYSTEM_PROMPT } from './prompts';
import {
  TOOL_DEFINITIONS,
  searchProducts,
  getRecommendations,
  getPriceSuggestions,
  getProductDetail,
  ProductResult,
} from './tools';

export interface AgentResponse {
  reply: string;
  products?: Array<{
    id: string;
    title: string;
    price: number;
    condition: string;
    seller: string;
  }>;
}

export class WorkBuddyAgent {
  private openai: OpenAI | null = null;
  private model: string;

  constructor(apiKey?: string, baseUrl?: string, model?: string) {
    this.model = model || 'gpt-4o-mini';
    if (apiKey) {
      this.openai = new OpenAI({
        apiKey,
        baseURL: baseUrl || 'https://api.openai.com/v1',
      });
    }
  }

  async chat(message: string): Promise<AgentResponse> {
    if (this.openai) {
      return this.aiChat(message);
    }
    // Fallback to rule-based when no API key
    return this.ruleBasedChat(message);
  }

  private async aiChat(message: string): Promise<AgentResponse> {
    const messages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: SYSTEM_PROMPT },
      { role: 'user', content: message },
    ];

    try {
      const response = await this.openai!.chat.completions.create({
        model: this.model,
        messages,
        tools: TOOL_DEFINITIONS,
        temperature: 0.7,
        max_tokens: 1000,
      });

      const choice = response.choices[0];

      // Handle tool calls
      if (choice.message.tool_calls?.length) {
        messages.push(choice.message);

        for (const toolCall of choice.message.tool_calls) {
          const args = JSON.parse(toolCall.function.arguments);
          let result: any = null;

          switch (toolCall.function.name) {
            case 'search_products':
              result = await searchProducts(args.query, args.limit || 5);
              break;
            case 'get_recommendations':
              result = await getRecommendations();
              break;
            case 'get_price_suggestions':
              result = await getPriceSuggestions(args.category);
              break;
            case 'get_product_detail':
              result = await getProductDetail(args.id);
              break;
          }

          messages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(result || {}),
          });
        }

        // Get final response
        const finalResponse = await this.openai!.chat.completions.create({
          model: this.model,
          messages,
          temperature: 0.7,
          max_tokens: 1000,
        });

        return {
          reply: finalResponse.choices[0].message.content || '抱歉，我暂时无法回答。',
        };
      }

      return {
        reply: choice.message.content || '抱歉，我暂时无法回答。',
      };
    } catch (error) {
      console.error('AI Chat error:', error);
      // Fallback to rule-based on error
      return this.ruleBasedChat(message);
    }
  }

  private async ruleBasedChat(message: string): Promise<AgentResponse> {
    const lowerMsg = message.toLowerCase();

    // Search intent
    if (
      lowerMsg.includes('搜索') ||
      lowerMsg.includes('找') ||
      lowerMsg.includes('有没有') ||
      lowerMsg.includes('想买')
    ) {
      const searchTerm =
        message
          .replace(/搜索|帮我|找一下|有没有|想买|推荐/g, '')
          .trim() || message;
      const products = await searchProducts(searchTerm);

      if (products.length === 0) {
        return {
          reply: `🔍 抱歉，没有找到与"${searchTerm}"相关的商品。\n\n建议：\n• 试试用更简单的关键词\n• 检查分类是否选择正确\n• 或者换个说法试试～`,
          products: [],
        };
      }

      return {
        reply: `🔍 为您找到 ${products.length} 个与"${searchTerm}"相关的商品：`,
        products: products.map((p) => ({
          id: p.id,
          title: p.title,
          price: p.price,
          condition: p.condition,
          seller: p.seller,
        })),
      };
    }

    // Price suggestion
    if (
      lowerMsg.includes('价格') ||
      lowerMsg.includes('多少钱') ||
      lowerMsg.includes('行情') ||
      lowerMsg.includes('定价')
    ) {
      const categories = [
        '电子产品',
        '书籍',
        '生活用品',
        '衣物',
        '运动器材',
        '乐器',
        '家具',
      ];
      const foundCategory = categories.find((c) => message.includes(c));

      if (foundCategory) {
        const suggestion = await getPriceSuggestions(foundCategory);
        if (suggestion && suggestion.count > 0) {
          return {
            reply: `📊 "${foundCategory}"类商品价格行情：\n\n• 最低价：¥${suggestion.min}\n• 最高价：¥${suggestion.max}\n• 平均价：¥${suggestion.avg}\n• 在售数量：${suggestion.count} 件\n\n💡 建议根据商品成色参考平均价上下浮动定价～`,
          };
        }
      }

      return {
        reply:
          '📊 价格建议功能可以帮助你了解市场行情！\n\n请告诉我你想了解哪个分类的价格？\n\n可选分类：电子产品、书籍、生活用品、衣物、运动器材、乐器、家具',
      };
    }

    // Recommendations
    if (lowerMsg.includes('推荐')) {
      const products = await getRecommendations();
      if (products.length === 0) {
        return { reply: '目前还没有商品上架，快来发布第一个吧！' };
      }
      return {
        reply: `✨ 为你推荐以下最新发布的商品：`,
        products: products.map((p) => ({
          id: p.id,
          title: p.title,
          price: p.price,
          condition: p.condition,
          seller: p.seller,
        })),
      };
    }

    // Help / How-to
    if (
      lowerMsg.includes('帮助') ||
      lowerMsg.includes('怎么') ||
      lowerMsg.includes('如何') ||
      lowerMsg.includes('流程') ||
      lowerMsg.includes('教程')
    ) {
      return {
        reply: `📚 **校园二手交易平台使用指南**

**买家指南：**
1️⃣ 浏览商品：在首页浏览或搜索心仪的商品
2️⃣ 下单购买：点击"立即购买"创建订单
3️⃣ 等待确认：卖家确认后订单生效
4️⃣ 收货确认：收到商品后点击"确认收货"
5️⃣ 评价卖家：给卖家一个公正的评价 ✨

**卖家指南：**
1️⃣ 发布商品：填写商品信息和售价
2️⃣ 确认订单：收到买家订单后确认
3️⃣ 标记发货：将商品交给买家后标记
4️⃣ 等待收货：买家确认收货后交易完成

**小贴士：**
🔒 交易安全第一，建议校内当面交易
💰 合理定价有助于快速出手
📸 清晰的图片能提高成交率`,
      };
    }

    // Greeting / Default
    if (
      lowerMsg.includes('你好') ||
      lowerMsg.includes('嗨') ||
      lowerMsg.includes('hi') ||
      lowerMsg.includes('hello')
    ) {
      return {
        reply:
          '👋 你好呀！我是 WorkBuddy，你的校园二手交易智能助手～\n\n我可以帮你：\n🔍 **搜索商品**：试试对我说"搜索笔记本电脑"\n💡 **价格建议**：说"书籍价格行情"\n✨ **商品推荐**：说"推荐商品"\n📚 **使用帮助**：说"帮助"或"怎么用"\n\n有什么我可以帮你的吗？',
      };
    }

    // Default
    return {
      reply:
        '我是 WorkBuddy 校园二手交易助手 🎓\n\n你可以这样和我对话：\n• "搜索笔记本电脑" - 搜索商品\n• "推荐商品" - 查看推荐\n• "电子产品价格" - 了解行情\n• "帮助" - 查看使用指南\n\n请告诉我你需要什么帮助？',
    };
  }
}
