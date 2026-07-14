import { describe, it, expect, beforeAll } from 'vitest';
import { WorkBuddyAgent } from '../agent';

describe('WorkBuddyAgent (Rule-based)', () => {
  let agent: WorkBuddyAgent;

  beforeAll(() => {
    // Create agent without API key - will use rule-based fallback
    agent = new WorkBuddyAgent();
  });

  it('should respond to greetings', async () => {
    const response = await agent.chat('你好');
    expect(response.reply).toBeDefined();
    expect(response.reply.length).toBeGreaterThan(0);
    expect(response.reply).toContain('WorkBuddy');
  });

  it('should handle search intent', async () => {
    const response = await agent.chat('搜索笔记本电脑');
    expect(response.reply).toBeDefined();
    expect(response.reply.length).toBeGreaterThan(0);
  });

  it('should handle price suggestion intent', async () => {
    const response = await agent.chat('电子产品价格');
    expect(response.reply).toBeDefined();
    // May give price data or ask for category clarification
    expect(response.reply.length).toBeGreaterThan(0);
  });

  it('should handle recommendation intent', async () => {
    const response = await agent.chat('推荐商品');
    expect(response.reply).toBeDefined();
    expect(response.reply.length).toBeGreaterThan(0);
  });

  it('should handle help intent', async () => {
    const response = await agent.chat('帮助');
    expect(response.reply).toBeDefined();
    expect(response.reply).toContain('指南');
  });

  it('should handle unknown intents gracefully', async () => {
    const response = await agent.chat('今天天气怎么样');
    expect(response.reply).toBeDefined();
    expect(response.reply.length).toBeGreaterThan(0);
  });
});
