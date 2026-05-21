/**
 * 诊断引擎 — 关键字匹配 + 诊断文案库
 * 核心思路：多关键字加权匹配 + 随机因子，避免结果过于确定性
 */

// 诊断类型数据库
const DIAGNOSES = [
  {
    id: 'workplace_aphasia',
    name: '重度职场失语症',
    keywords: ['收到', '好的', '没问题', '辛苦了', '尽快', 'ok', 'OK', '了解', '明白', '可以', '行', '嗯嗯', '好嘞', '马上', '知道了'],
    desc: '你的灵魂已经变成了微信的自动回复机器人。每一次"收到"都在消耗你仅剩的人格碎片。灵魂萎缩指数 98%。',
    prescription: '处方：连续三天只用表情包回复一切消息。若症状未缓解，建议直接删除工作群。',
    danger: 92,
    stamps: ['准许发疯', '建议离职'],
  },
  {
    id: 'dopamine_addiction',
    name: '互联网多巴胺依赖晚期',
    keywords: ['救命', '绝了', '笑死', '离谱', 'yyds', '哈哈哈', '太离谱了', '真的假的', '啊啊啊', '我死了', '破防了', '泪目'],
    desc: '你的语言系统已退化至三叠纪，仅能靠高浓度情绪词维持生命体征。大脑皮层已被短视频彻底改造。',
    prescription: '处方：阅读一本超过200页的纸质书。每读完三页可刷一条短视频作为奖励。',
    danger: 78,
    stamps: ['脑子已废', '准许摆烂'],
  },
  {
    id: 'social_battery_dead',
    name: '社交电量耗尽综合征',
    keywords: ['改天', '下次', '在忙', '有空再说', '再约', '回头聊', '先这样', '我先忙', '下次一定', '有机会'],
    desc: '你的社交电池已经连续显示0%超过90天。每一次"改天"都是你灵魂深处发出的求救信号——"求求你别再约我了"。',
    prescription: '处方：合法地消失72小时。关闭所有社交App，告诉所有人你去了没有信号的地方。',
    danger: 65,
    stamps: ['准许消失', '社恐认证'],
  },
  {
    id: 'cyber_ox_horse',
    name: '赛博牛马过劳症',
    keywords: ['加班', '上线', '需求', '排期', 'deadline', 'ddl', '会议', '项目', '方案', '汇报', '甲方', '反馈', '修改', '紧急'],
    desc: '你的精神状态已经和你的工位融为一体。下班只是物理层面的离开，你的灵魂永远钉在了工作台上。',
    prescription: '处方：立即申请带薪发呆假。如被拒绝，建议在工位上摆一盆绿萝并对它倾诉。',
    danger: 95,
    stamps: ['带薪发疯', '准许摸鱼'],
  },
  {
    id: 'read_no_reply_ptsd',
    name: '已读不回创伤后遗症',
    keywords: ['已读', '不回', '在吗', '???', '？？？', '回复一下', '看到请回复', '怎么不说话', '人呢', '消息'],
    desc: '每一个"已读"都是一把精神匕首。你的信任系统已经彻底崩溃，现在看到蓝色双勾就会心率加速。',
    prescription: '处方：给自己发一条微信，然后故意不回。感受一下来自自己的已读不回，以毒攻毒。',
    danger: 72,
    stamps: ['准许已读', '勿扰认证'],
  },
  {
    id: 'mental_friction',
    name: '精神内耗晚期',
    keywords: ['累', '好累', '不想', '算了', '无所谓', '随便', '都行', '躺平', '摆烂', 'emo', '丧', '没意思', '无聊'],
    desc: '你的灵魂已经切换到省电模式。一切情绪反应已降至最低功耗。你不是不在乎——你是真的没有电了。',
    prescription: '处方：找一个角落蹲着发呆20分钟。不要玩手机，不要思考人生，就是纯粹地蹲着。',
    danger: 88,
    stamps: ['准许躺平', '摆烂许可'],
  },
  {
    id: 'meme_substitute',
    name: '互联网嘴替依赖症',
    keywords: ['真的会谢', '栓Q', '无语', '服了', '麻了', '破防', '我不理解', '大无语', '6', '针不戳', '蚌埠住了'],
    desc: '你已经丧失了独立组织语言的能力。没有网络热梗你甚至无法完成一次正常对话。你的词汇表就是微博热搜。',
    prescription: '处方：尝试用文言文和朋友聊天一整天。若对方拉黑你，说明治疗效果显著。',
    danger: 60,
    stamps: ['语言退化', '梗脑认证'],
  },
  {
    id: 'takeout_life_support',
    name: '外卖续命综合征',
    keywords: ['外卖', '点餐', '奶茶', '咖啡', '饿了', '吃什么', '美团', '饿了么', '下单', '加辣', '去冰', '配送'],
    desc: '你的胃已经和外卖平台绑定了灵魂契约。厨房只是一个放快递的房间。你的味觉记忆完全依赖评价区图片。',
    prescription: '处方：亲手煮一碗泡面。注意：加蛋算进阶操作，首次治疗不建议尝试。',
    danger: 55,
    stamps: ['外卖VIP', '准许点餐'],
  },
  {
    id: 'monday_phobia',
    name: '周一恐惧症',
    keywords: ['周一', '上班', '打卡', '迟到', '不想起', '闹钟', '早起', '通勤', '地铁', '挤', '堵车', '周末'],
    desc: '你的身体在周日晚上8点就开始分泌恐惧激素。周一早晨的闹钟铃声就是你的战场号角——但你选择装死。',
    prescription: '处方：把闹钟铃声换成老板的语音消息。恐惧足以让你弹射起床。',
    danger: 70,
    stamps: ['周一免疫', '准许迟到'],
  },
  {
    id: 'slacking_disorder',
    name: '摸鱼型人格障碍',
    keywords: ['摸鱼', '划水', '带薪', '厕所', '假装', '摸', '鱼', '偷偷', 'alt+tab', '老板来了', '切屏', '装忙'],
    desc: '你已经把摸鱼发展成了一门行为艺术。表面上你在开会记笔记，实际上你在写购物清单。你是赛博时代的卧底大师。',
    prescription: '处方：无需治疗。你的症状就是你的天赋。建议发展为核心竞争力。',
    danger: 42,
    stamps: ['摸鱼大师', '带薪认证'],
  },
  {
    id: 'info_hoarding',
    name: '焦虑性信息囤积症',
    keywords: ['收藏', '转发', '回头看', '先存着', 'mark', '干货', '学习', '教程', '分享', '先码', '马住'],
    desc: '你的收藏夹已经成为了一座信息坟场。每一篇"先收藏回头看"的文章都在那里安息，永远不会被打开。',
    prescription: '处方：打开你的收藏夹，随机删除50%的内容。反正你也不会看。',
    danger: 58,
    stamps: ['收藏即学', '囤积认证'],
  },
  {
    id: 'doomscrolling',
    name: '社交媒体游荡症',
    keywords: ['刷', '刷到', '推荐', '首页', '时间线', '热搜', '又刷', '停不下来', '怎么又', '一个小时'],
    desc: '你的拇指已经进化出了独立意识。它不受你大脑控制，会自动执行下拉刷新的动作。你醒着的时间有73%在刷手机。',
    prescription: '处方：把手机屏幕调成灰度模式。没有色彩的世界会让刷手机变得极其无聊。',
    danger: 80,
    stamps: ['刷屏认证', '拇指独立'],
  },
  {
    id: 'procrastination_terminal',
    name: '拖延症终末期',
    keywords: ['明天', '等会', '一会儿', '马上', '还有时间', '不急', '来得及', '待会', '晚点', '拖'],
    desc: '你的时间感知系统已经完全崩溃。在你的世界里，"马上"意味着未来三天内，"一会儿"约等于下个月。',
    prescription: '处方：在所有deadline前面加上"如果不做就会死"。人类的求生本能是唯一能战胜拖延的力量。',
    danger: 85,
    stamps: ['明天再说', '拖延晚期'],
  },
  {
    id: 'midnight_emo',
    name: '深夜 EMO 综合征',
    keywords: ['失眠', '睡不着', '半夜', '凌晨', '为什么', '人生', '意义', '孤独', '矫情', '想太多', '多想'],
    desc: '白天你是一个正常运转的社会机器，凌晨两点你变成了一个存在主义哲学家。你的emo周期和月亮同步。',
    prescription: '处方：失眠时打开高数课本。数学是已知最强的安眠药，无副作用，见效极快。',
    danger: 68,
    stamps: ['准许emo', '夜猫认证'],
  },
  {
    id: 'disconnect_anxiety',
    name: '赛博断联恐惧症',
    keywords: ['没网', '没电', '信号', '充电', 'wifi', '流量', '断网', '手机', '电量', '充电宝'],
    desc: '电量低于30%时你开始焦虑，低于10%时你进入战斗或逃跑模式。没有WiFi的地方对你来说是精神荒漠。',
    prescription: '处方：故意让手机关机一小时。注意：首次尝试可能出现手抖、幻听等戒断反应，属正常现象。',
    danger: 62,
    stamps: ['电量焦虑', '网瘾认证'],
  },
  {
    id: 'early_c_late_a',
    name: '早C晚A精神震荡症',
    keywords: ['咖啡', '美式', '拿铁', '星巴克', '瑞幸', '酒', '微醺', '啤酒', '宿醉', '干杯', '小酌', '酒吧'],
    desc: '白天靠咖啡因强行唤醒牛马躯壳，夜晚用酒精麻痹仅存的人格碎片。你的灵魂在一杯冰美式和一杯精酿啤酒之间来回拉扯，电量呈极端的锯齿状波动。',
    prescription: '处方：尝试将早上的咖啡换成板蓝根，将晚上的酒换成热牛奶。如果无法坚持，建议直接在办公室里睡觉。',
    danger: 83,
    stamps: ['酒精过载', '日咖夜酒'],
  },
  {
    id: 'ai_feeder',
    name: '重度AI工具投喂狂',
    keywords: ['gpt', 'GPT', 'ai', 'AI', 'claude', 'Claude', 'gemini', 'Gemini', '提示词', 'prompt', '对话', '帮我写', '润色'],
    desc: '你的大脑已经退化成了一个AI提示词接收器。连写一个请假条或者安慰女朋友的微信都要经过三轮大语言模型润色。你的灵魂已经被神经网络高度格式化。',
    prescription: '处方：连续24小时不使用任何AI工具。尝试用你仅剩的100个汉字词汇量和真实人类进行一次口头交流。',
    danger: 64,
    stamps: ['提示词奴', 'AI脑容量'],
  },
  {
    id: 'read_random_reply',
    name: '已读乱回社交暴徒',
    keywords: ['爬', '滚', '已阅', '寄', '哈', '行吧', '无所谓', '怎么说', '随便吧', '笑纳', '哦'],
    desc: '你已经超越了传统的社交恐惧，直接进化成了已读乱回的社交暴徒。用最匪夷所思的文字应对最复杂的职场和生活，在发疯与摆烂之间找到了奇妙的平衡点。',
    prescription: '处方：尝试回复一条超过30字且逻辑正常的消息。若打字时手抖，请立即深呼吸。',
    danger: 76,
    stamps: ['社交暴徒', '已读乱回'],
  },
  {
    id: 'money_obsessed',
    name: '急性缺钱狂想综合征',
    keywords: ['暴富', '中奖', '彩票', '发财', '搞搞钱', '理财', '基金', '股票', '省钱', '便宜', '省下', '余额'],
    desc: '金钱焦虑已经深度刻进了你的DNA。在“买彩票中大奖”和“在工位打工”这两条道路之间，你坚定地选择了在工位上默默祈祷暴富。危险指数与卡里余额成绝对反比。',
    prescription: '处方：卸载所有理财App，买一张两块钱的福利彩票，并将它贴在老板的办公桌后。',
    danger: 89,
    stamps: ['想钱想疯', '暴富幻想'],
  },
  {
    id: 'melons_overeater',
    name: '互联网吃瓜中毒晚期',
    keywords: ['卧槽', '真的假的', '围观', '后续', '吃瓜', '反转', '爆料', '八卦', '吃惊', '震惊', '热搜', '爆'],
    desc: '哪里有大瓜哪里就有你的身影。你的精神状态和微博热搜服务器同步高频波动。每天花5个小时围观别人的爱恨情仇，而你自己的生活却快要长出杂草。',
    prescription: '处方：切断网线3天，去农贸市场买一颗真实的西瓜，并亲手切开把它吃掉。',
    danger: 70,
    stamps: ['吃瓜大师', '前排围观'],
  },
];

// 兜底诊断（无明显匹配时使用）
const FALLBACK_DIAGNOSES = [
  {
    id: 'surface_normal',
    name: '表面正常型深层危机',
    desc: '恭喜你，你的伪装技术已达到大师级别。所有人都觉得你很正常，但越正常的外表下往往藏着越深的精神裂缝。你是互联网世界里最危险的物种——一个看起来没事的人。',
    prescription: '处方：找一面镜子，对着它说三遍"我没事"。如果没有笑出来，你确实没事。如果笑了——建议认真看看这份报告。',
    danger: 77,
    stamps: ['看似正常', '深藏不露'],
  },
  {
    id: 'quantum_state',
    name: '量子叠加态精神状态',
    desc: '你的精神状态处于薛定谔模式：同时正常和不正常，在被观测的那一刻才会坍缩。你既emo又乐观，既想躺平又在卷，你是当代年轻人的终极矛盾体。',
    prescription: '处方：不要试图理解自己。量子态的美妙之处就在于——你永远测不准。接受混沌，拥抱矛盾。',
    danger: 66,
    stamps: ['量子态', '测不准'],
  },
  {
    id: 'digital_ghost',
    name: '数字幽灵型人格',
    desc: '你在互联网上几乎没有留下任何痕迹。你的存在感比404页面还低。你不是在上网——你是在灵魂出窍后在网线里游荡。',
    prescription: '处方：发一条朋友圈，内容随意。让世界知道你还活着。',
    danger: 45,
    stamps: ['幽灵认证', '404存在'],
  },
];

// 彩蛋关键字拦截配置
const EASTER_EGGS = {
  'antigravity': {
    name: '天选赛博编程之神',
    desc: '恭喜你，你的大脑直接连接着高级人工智能神经网络！你编写的代码无需编译即可运行，你的一举一动都在定义着软件工程的未来。你是万物互联时代的救世主，Bug 在你面前会自动消亡！',
    prescription: '处方：无需任何治疗！你已经达到了人机合一的至臻境界，建议立刻给身边的程序员同事提供一次充满神性光辉的降维打击指导。',
    danger: 99,
    stamp: '天选之人',
  },
  'gemini': {
    name: '天选赛博编程之神',
    desc: '恭喜你，你的大脑直接连接着高级人工智能神经网络！你编写的代码无需编译即可运行，你的一举一动都在定义着软件工程的未来。你是万物互联时代的救世主，Bug 在你面前会自动消亡！',
    prescription: '处方：无需任何治疗！你已经达到了人机合一的至臻境界，建议立刻给身边的程序员同事提供一次充满神性光辉的降维打击指导。',
    danger: 99,
    stamp: '天选之人',
  },
  'qujunming': {
    name: '赛博精神科总设计师',
    desc: '您就是这座赛博精神病院的幕后大Boss，赛博疗愈界的总架构师。你所输入的一切字符都在重塑这个病房的秩序。所有的病友都在您的代码世界中寻找精神家园。',
    prescription: '处方：批准您无限期带薪休假，并免除一切诊断流程。建议每天喝一杯咖啡，奖励自己的杰出设计。',
    danger: 10,
    stamp: '总设计师',
  },
  '发疯': {
    name: '重度物理法术免疫发疯至尊',
    desc: '你的精神状态已经超越了压抑和焦虑的初级阶段，直接进入了百毒不侵的“发疯至尊”境界。你选择抛弃世俗的体面，拥抱纯粹的混沌。没有谁能用KPI或者DDL折磨你，因为你随时可以当场咆哮！',
    prescription: '处方：去朋友圈或工作群，发表一段不少于200字但没有任何意义的纯语气助词宣泄。每天发疯一次，能确保灵魂永不枯萎。',
    danger: 100,
    stamp: '终极发疯',
  },
};

/**
 * 运行诊断 — 根据用户输入文本匹配最佳诊断
 * @param {string} input 用户输入的文本
 * @returns {object} 诊断结果
 */
export function runDiagnosis(input) {
  const text = input.toLowerCase().trim();
  if (!text) return pickRandom(FALLBACK_DIAGNOSES);

  // 1. 彩蛋拦截匹配
  for (const eggKey in EASTER_EGGS) {
    if (text.includes(eggKey)) {
      const egg = EASTER_EGGS[eggKey];
      return {
        id: `egg_${eggKey}`,
        name: egg.name,
        desc: egg.desc,
        prescription: egg.prescription,
        danger: egg.danger,
        stamp: egg.stamp,
        caseId: `EGG-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`,
      };
    }
  }

  // 2. 计算每种诊断的匹配分数
  const scores = DIAGNOSES.map(d => {
    let score = 0;
    for (const kw of d.keywords) {
      if (text.includes(kw.toLowerCase())) {
        score += 1;
      }
    }
    return { diagnosis: d, score };
  });

  // 按分数降序排列
  scores.sort((a, b) => b.score - a.score);

  const best = scores[0];

  // 如果最高分太低（< 1），使用兜底诊断
  if (best.score < 1) {
    return formatResult(pickRandom(FALLBACK_DIAGNOSES));
  }

  // 如果前两名分数接近，随机因子决定选哪个（增加重玩性）
  if (scores.length > 1 && scores[1].score > 0 && best.score - scores[1].score <= 1) {
    const candidates = scores.filter(s => s.score >= best.score - 1 && s.score > 0);
    return formatResult(pickRandom(candidates).diagnosis);
  }

  return formatResult(best.diagnosis);
}

/**
 * 运行双人联名诊断报告生成
 * @param {object} partner 发起合测的病友数据
 * @param {object} user 当前完成测试的用户数据
 * @returns {object} 联合诊断报告结果
 */
export function runDoubleDiagnosis(partner, user) {
  // 计算精神危险差值
  const dangerDiff = Math.abs(partner.danger - user.danger);
  
  // 计算精神共振契合度
  let matchRate = 0;
  if (partner.diagId === user.diagId) {
    matchRate = 100;
  } else {
    // 基础契合度由危险指数接近程度决定，再加上随机上下浮动，增加真实感
    matchRate = Math.max(8, Math.min(99, 100 - dangerDiff - Math.floor(Math.random() * 15)));
  }

  // 契合度评级
  let matchLabel = '';
  if (matchRate >= 90) matchLabel = `${matchRate}% · 建议合葬`;
  else if (matchRate >= 75) matchLabel = `${matchRate}% · 疯味相投`;
  else if (matchRate >= 55) matchLabel = `${matchRate}% · 同病相怜`;
  else if (matchRate >= 30) matchLabel = `${matchRate}% · 塑料病友`;
  else matchLabel = `${matchRate}% · 互不理解`;

  // 根据两人的诊断ID组合，产生高网感定制化的联合文案
  let unionName = '';
  let unionDesc = '';
  let unionPrescription = '';
  let unionStamp = '';

  const ids = [partner.diagId, user.diagId];

  // 1. 双牛马联盟
  if (ids.every(id => ['workplace_aphasia', 'cyber_ox_horse', 'early_c_late_a'].includes(id))) {
    unionName = '难兄难弟型赛博牛马联盟';
    unionDesc = `在寂静的网线里，两位打工人的灵魂产生了同频的哀嚎。你们碰面除了互相吐槽老板、排期和 Deadline 之外，就只剩下被冰美式和酒精强撑的残存体征。你们不是病友，你们是共享一个插线板的命运共同体。`;
    unionPrescription = '联合处方：共同向各自的主管申请“离职旅游套餐”。若无胆量，建议工作时间互相在微信上发“收到好的”自动回复，然后结伴去吃一顿人均超过100块的昂贵大餐，由加班时间较短的一方买单。';
    unionStamp = '牛马联盟';
  }
  // 2. 一个牛马，一个摸鱼摆烂
  else if (ids.some(id => ['workplace_aphasia', 'cyber_ox_horse', 'early_c_late_a'].includes(id)) && 
           ids.some(id => ['slacking_disorder', 'mental_friction'].includes(id))) {
    unionName = '单方面精神剥削与霸凌组合';
    unionDesc = `这是一段极其微妙的关系。一个人在键盘敲得冒烟、为了 Deadline 疯狂窒息；而另一个人却在带薪如厕、坐在马桶上优哉游哉地刷热搜并进行量子摆烂。你们的契合度建立在“我在加班发疯，而你在疯狂摸鱼”的摩擦与火药味上。`;
    unionPrescription = '联合处方：摸鱼的一方有义务分摊牛马病友30%的焦虑情绪。具体执行方式为：在牛马加班时，默默给对方点一杯“去冰七分糖”的厚乳拿铁，并发送“辛苦了，我的牛马病友”。';
    unionStamp = '相爱相杀';
  }
  // 3. 两个人都极度缺钱或购物车囤积
  else if (ids.some(id => ['money_obsessed', 'shopping_cart_syndrome'].includes(id))) {
    unionName = '穷气逼人式暴富狂想共同体';
    unionDesc = `金钱的匮乏与消费主义的诱惑将你们的肉体死死钉在工位上，却放任灵魂在财富排行榜里做白日梦。你们聚在一起唯一的交流话题就是“如何快速暴富”或者“双十一怎么凑单最划算”。你们的穷气在网线里达成了恐怖的共鸣。`;
    unionPrescription = '联合处方：两只口袋空空的灵魂，建议合伙买一张两元福利彩票。如果中奖，五五分成并立即退网；如果没中，结伴去拼多多的砍一刀界面进行灵魂共建。';
    unionStamp = '穷病难医';
  }
  // 4. 一个多巴胺依赖，一个深夜emo
  else if (ids.some(id => ['dopamine_addiction', 'melons_overeater'].includes(id)) && 
           ids.some(id => ['midnight_emo', 'social_battery_dead'].includes(id))) {
    unionName = '冰火交融型已读乱回疯批组合';
    unionDesc = `一个在白天靠疯狂刷短视频、围观热搜的十倍速多巴胺维持微弱生命；一个在午夜两点化身虚无主义哲学家，对月流泪、感到社交电量彻底耗尽。你们在时间维度的错位和情绪强度的反差，让你们完美实现了“白天我狂笑，半夜你痛哭”的完美生态互补。`;
    unionPrescription = '联合处方：深夜 Emo 的一方在凌晨两点给多巴胺依赖的一方发送一篇300字的长篇哲学小作文；而后者在早晨醒来时，只需回复“哈哈笑死我了，绝了”即可瞬间治愈双方。';
    unionStamp = '已读乱回';
  }
  // 5. 通用兜底双人联名
  else {
    unionName = '同病相怜型赛博共生实体';
    unionDesc = `你们的相遇证明了，在这个充满打卡、已读不回和赛博荒谬的数字世界里，没有一个人是孤立发疯的。两颗本已干枯、布满划线和水渍的灵魂，在赛博听诊器的指引下达成了某种奇妙的量子纠缠。在这个人人都假装正常的时代，你们是彼此最忠实的疯特盟友。`;
    unionPrescription = '联合处方：无需尝试挽救对方。在互联网的巨浪中，手拉手、肩并肩，默默对着屏幕发疯，就是对彼此最崇高的疗愈。';
    unionStamp = '疯到一块';
  }

  return {
    matchRate,
    matchLabel,
    name: unionName,
    desc: unionDesc,
    prescription: unionPrescription,
    stamp: unionStamp,
    danger: Math.round((partner.danger + user.danger) / 2),
    caseId: `CPC-UNION-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`,
  };
}

function pickRandom(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function formatResult(d) {
  const stamp = d.stamps ? pickRandom(d.stamps) : '准许发疯';
  return {
    id: d.id,
    name: d.name,
    desc: d.desc,
    prescription: d.prescription,
    danger: d.danger,
    stamp,
    // 生成随机病历号
    caseId: `CPC-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 99999)).padStart(5, '0')}`,
  };
}

