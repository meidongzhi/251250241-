import { Command } from 'commander';
import { WorkBuddyAgent } from './agent.js';

const program = new Command();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_BASE_URL = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';

const agent = new WorkBuddyAgent(OPENAI_API_KEY, OPENAI_BASE_URL, OPENAI_MODEL);

program
  .name('workbuddy')
  .description('🤖 Campus Trade WorkBuddy - 校园二手交易AI助手')
  .version('1.0.0');

program
  .command('chat')
  .description('和 WorkBuddy 对话')
  .argument('<message>', '你的问题或需求')
  .action(async (message: string) => {
    console.log(`🧠 正在处理: "${message}"\n`);
    const response = await agent.chat(message);
    console.log(response.reply);
    if (response.products && response.products.length > 0) {
      console.log('\n--- 相关商品 ---');
      response.products.forEach((p, i) => {
        console.log(
          `${i + 1}. ${p.title} - ¥${p.price} (${p.condition}) - 卖家: ${p.seller}`
        );
      });
    }
  });

program
  .command('search')
  .description('搜索商品')
  .argument('<query>', '搜索关键词')
  .action(async (query: string) => {
    const { searchProducts } = await import('./tools.js');
    const products = await searchProducts(query);
    if (products.length === 0) {
      console.log('未找到相关商品');
      return;
    }
    console.log(`找到 ${products.length} 个商品:\n`);
    products.forEach((p, i) => {
      console.log(
        `${i + 1}. ${p.title} - ¥${p.price} (${p.condition})\n   分类: ${p.category} | 卖家: ${p.seller}`
      );
    });
  });

program.parse();
