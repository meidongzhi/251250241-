import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 开始填充种子数据...');

  // Clean existing data
  await prisma.review.deleteMany();
  await prisma.order.deleteMany();
  await prisma.product.deleteMany();
  await prisma.user.deleteMany();

  const hash = await bcrypt.hash('Password123', 10);

  // ========== 创建用户 ==========
  const admin = await prisma.user.create({
    data: {
      username: '管理员小王',
      email: 'admin@campus.com',
      passwordHash: hash,
      role: 'ADMIN',
    },
  });

  const alice = await prisma.user.create({
    data: {
      username: 'Alice学姐',
      email: 'alice@campus.com',
      passwordHash: hash,
      role: 'USER',
    },
  });

  const bob = await prisma.user.create({
    data: {
      username: 'Bob同学',
      email: 'bob@campus.com',
      passwordHash: hash,
      role: 'USER',
    },
  });

  const carol = await prisma.user.create({
    data: {
      username: 'Carol新生',
      email: 'carol@campus.com',
      passwordHash: hash,
      role: 'USER',
    },
  });

  const dave = await prisma.user.create({
    data: {
      username: 'Dave学长',
      email: 'dave@campus.com',
      passwordHash: hash,
      role: 'USER',
    },
  });

  console.log('✅ 用户创建完成 (admin, alice, bob, carol, dave)');

  // ========== 创建商品 ==========
  const products = await Promise.all([
    prisma.product.create({
      data: {
        title: '九成新 MacBook Pro 2023 14寸',
        description:
          '去年购入的 MacBook Pro，M3 Pro 芯片，18GB 内存，512GB SSD。主要用于写论文和看视频，外观完好，电池循环仅 50 次。配件齐全，包含原装充电器和包装盒。',
        price: 12000,
        originalPrice: 16999,
        category: '电子产品',
        condition: 'LIKE_NEW',
        images: '[]',
        sellerId: alice.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '高等数学（第七版）同济大学',
        description:
          '大一用的高数教材，有部分笔记和勾画，整体保存完好。适合大一新生使用，附赠我自己整理的复习笔记。',
        price: 25,
        originalPrice: 46,
        category: '书籍',
        condition: 'GOOD',
        images: '[]',
        sellerId: alice.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '床上小书桌 折叠式',
        description:
          '宿舍必备床上折叠桌，木质桌面，铝合金折叠腿。尺寸 60×40cm，高度可调。用了不到一学期就换了更大的桌子，几乎全新。',
        price: 35,
        originalPrice: 69,
        category: '生活用品',
        condition: 'LIKE_NEW',
        images: '[]',
        sellerId: bob.id,
      },
    }),
    prisma.product.create({
      data: {
        title: 'iPad Air 5 + Apple Pencil 2代',
        description:
          'iPad Air 5 蓝色 256GB WiFi 版，搭配 Apple Pencil 2代。用于无纸化学习的神器。屏幕有一处轻微划痕（不影响使用），其他功能正常。',
        price: 3800,
        originalPrice: 5999,
        category: '电子产品',
        condition: 'GOOD',
        images: '[]',
        sellerId: dave.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '考研英语真题 2024版 + 解析',
        description:
          '全新考研英语真题集，买回来后发现自己保研了用不上。包含近10年真题和详细解析，适合考研党。',
        price: 30,
        originalPrice: 59.8,
        category: '书籍',
        condition: 'LIKE_NEW',
        images: '[]',
        sellerId: carol.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '尤克里里 23寸 入门款',
        description:
          '一时兴起买的尤克里里，弹了不到5次就吃灰了。23寸适合新手，音色还不错。附带调音器和备用琴弦。',
        price: 80,
        originalPrice: 199,
        category: '乐器',
        condition: 'GOOD',
        images: '[]',
        sellerId: bob.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '罗技 MX Master 3S 无线鼠标',
        description:
          '顶级的办公鼠标，人体工学设计，支持多设备切换。用了一年，换了游戏鼠标所以出掉。',
        price: 350,
        originalPrice: 699,
        category: '电子产品',
        condition: 'FAIR',
        images: '[]',
        sellerId: dave.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '瑜伽垫 加厚防滑 NBR材质',
        description:
          '加厚瑜伽垫 10mm，NBR 材质防滑。尺寸 183×61cm。宿舍运动必备，买来只用了几次。',
        price: 20,
        originalPrice: 49,
        category: '运动器材',
        condition: 'GOOD',
        images: '[]',
        sellerId: carol.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '书架 简易落地置物架',
        description:
          '五层简易书架，铁管+无纺布材质。放在宿舍放书和杂物很方便。搬家带不走所以转让。',
        price: 40,
        originalPrice: 89,
        category: '家具',
        condition: 'FAIR',
        images: '[]',
        sellerId: alice.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '冬季羽绒服 男款 L码',
        description:
          '黑色长款羽绒服，含绒量 90%。暖和一整个冬天没问题。只穿了两个冬天，因为毕业去南方工作不需要了。',
        price: 150,
        originalPrice: 599,
        category: '衣物',
        condition: 'GOOD',
        images: '[]',
        sellerId: dave.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '机械键盘 Keychron K2 红轴',
        description: 'Keychron K2 84键蓝牙机械键盘，Gateron红轴。成色不错，键帽无明显打油。',
        price: 280,
        originalPrice: 499,
        category: '电子产品',
        condition: 'GOOD',
        images: '[]',
        sellerId: bob.id,
      },
    }),
    prisma.product.create({
      data: {
        title: '四六级词汇书 + 听力训练',
        description: '全新四级词汇书和听力训练，买多了用不上。适合大一新生备考四级。',
        price: 15,
        originalPrice: 35,
        category: '书籍',
        condition: 'LIKE_NEW',
        images: '[]',
        sellerId: carol.id,
      },
    }),
  ]);

  console.log(`✅ 商品创建完成 (${products.length} 个)`);

  // ========== 创建订单（模拟交易流程）==========
  // 订单1: Bob购买Alice的MacBook → 完成交易 + 评价
  const order1 = await prisma.order.create({
    data: {
      buyerId: bob.id,
      sellerId: alice.id,
      productId: products[0].id, // MacBook
      amount: products[0].price,
      status: 'COMPLETED',
    },
  });

  await prisma.product.update({
    where: { id: products[0].id },
    data: { status: 'SOLD' },
  });

  await prisma.review.create({
    data: {
      orderId: order1.id,
      reviewerId: bob.id,
      targetId: alice.id,
      productId: products[0].id,
      rating: 5,
      content: '学姐人超好，电脑保养得很好，还送了我一个保护壳！交易很愉快～',
    },
  });

  // 订单2: Carol购买Bob的床上桌 → 已收货
  const order2 = await prisma.order.create({
    data: {
      buyerId: carol.id,
      sellerId: bob.id,
      productId: products[2].id,
      amount: products[2].price,
      status: 'RECEIVED',
    },
  });

  await prisma.product.update({
    where: { id: products[2].id },
    data: { status: 'SOLD' },
  });

  // 订单3: Alice购买Dave的iPad → 已发货
  const order3 = await prisma.order.create({
    data: {
      buyerId: alice.id,
      sellerId: dave.id,
      productId: products[3].id,
      amount: products[3].price,
      status: 'SHIPPED',
    },
  });

  await prisma.product.update({
    where: { id: products[3].id },
    data: { status: 'SOLD' },
  });

  // 订单4: Dave购买Carol的考研书 → 待确认
  const order4 = await prisma.order.create({
    data: {
      buyerId: dave.id,
      sellerId: carol.id,
      productId: products[4].id,
      amount: products[4].price,
      status: 'PENDING',
    },
  });

  await prisma.product.update({
    where: { id: products[4].id },
    data: { status: 'SOLD' },
  });

  console.log('✅ 订单和评价创建完成 (4个订单, 1个评价)');

  console.log('\n📋 测试账号：');
  console.log('  管理员: admin@campus.com / Password123');
  console.log('  用户1:  alice@campus.com / Password123');
  console.log('  用户2:  bob@campus.com / Password123');
  console.log('  用户3:  carol@campus.com / Password123');
  console.log('  用户4:  dave@campus.com / Password123');

  console.log('\n🎉 种子数据填充完成！');
}

main()
  .catch((e) => {
    console.error('❌ 种子数据填充失败:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
