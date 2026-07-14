import { Router, Request, Response } from 'express';
import { optionalAuth } from '../middleware/auth';
import * as agentService from '../services/agent.service';

export const agentRouter = Router();

// Chat endpoint
agentRouter.post(
  '/chat',
  optionalAuth,
  async (req: Request, res: Response) => {
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      res.status(400).json({
        error: { code: 'VALIDATION_ERROR', message: '请输入问题' },
      });
      return;
    }

    // Build context from the platform data
    const lowerMsg = message.toLowerCase();

    // Handle search intent
    if (
      lowerMsg.includes('搜索') ||
      lowerMsg.includes('找') ||
      lowerMsg.includes('有没有') ||
      lowerMsg.includes('想买')
    ) {
      // Extract search term
      const searchTerm =
        message.replace(/搜索|帮我|找一下|有没有|想买|推荐/g, '').trim() ||
        message;
      const products = await agentService.searchProductsForAgent(searchTerm);

      if (products.length === 0) {
        res.json({
          reply: `抱歉，没有找到与"${searchTerm}"相关的商品。试试用其他关键词搜索吧！`,
          products: [],
        });
        return;
      }

      res.json({
        reply: `为您找到 ${products.length} 个与"${searchTerm}"相关的商品：`,
        products: products.map((p) => ({
          id: p.id,
          title: p.title,
          price: p.price,
          condition: p.condition,
          seller: p.seller.username,
        })),
      });
      return;
    }

    // Handle price suggestion
    if (
      lowerMsg.includes('价格') ||
      lowerMsg.includes('多少钱') ||
      lowerMsg.includes('建议') ||
      lowerMsg.includes('定价')
    ) {
      // Try to extract category
      const categories = ['电子产品', '书籍', '生活用品', '衣物', '运动器材', '其他'];
      const foundCategory = categories.find((c) => message.includes(c));

      if (foundCategory) {
        const suggestion = await agentService.getPriceSuggestions(foundCategory);
        if (suggestion.count > 0) {
          res.json({
            reply: `"${foundCategory}"类商品的价格参考：\n- 最低价：¥${suggestion.min}\n- 最高价：¥${suggestion.max}\n- 平均价：¥${suggestion.avg}\n- 在售数量：${suggestion.count} 件`,
          });
          return;
        }
      }

      res.json({
        reply:
          '价格建议功能：请告诉我你想了解哪个分类的价格？支持的分类：电子产品、书籍、生活用品、衣物、运动器材、其他',
      });
      return;
    }

    // Handle help / general questions
    if (
      lowerMsg.includes('帮助') ||
      lowerMsg.includes('怎么') ||
      lowerMsg.includes('如何') ||
      lowerMsg.includes('流程')
    ) {
      res.json({
        reply: `校园二手交易平台使用指南：
1. 浏览商品：在首页搜索或浏览商品
2. 下单购买：点击商品详情页的"立即购买"
3. 等待卖家确认：卖家确认后订单生效
4. 卖家发货：卖家标记发货
5. 确认收货：收到商品后点击"确认收货"
6. 评价：对卖家进行评价

有任何其他问题可以继续问我！`,
      });
      return;
    }

    // Handle recommendation
    if (lowerMsg.includes('推荐')) {
      const products = await agentService.getRecommendationsForAgent();
      res.json({
        reply: '为您推荐以下最新发布的商品：',
        products: products.map((p) => ({
          id: p.id,
          title: p.title,
          price: p.price,
          condition: p.condition,
          seller: p.seller.username,
        })),
      });
      return;
    }

    // Default response
    res.json({
      reply:
        '你好！我是校园二手交易平台的智能助手 WorkBuddy。我可以帮你：\n• 搜索商品（试试说"搜索笔记本电脑"）\n• 提供价格建议（试试说"书籍价格建议"）\n• 查看推荐（说"推荐商品"）\n• 解答使用问题（说"帮助"）\n\n请问有什么可以帮到你的？',
    });
  }
);

// Get recommendations
agentRouter.get(
  '/recommendations',
  optionalAuth,
  async (req: Request, res: Response) => {
    const products = await agentService.getRecommendationsForAgent(
      req.user?.userId
    );
    res.json({ products });
  }
);
