/**
 * 鸭兰红旅 · 数字向导 — 集中文案配置与内联 SVG 图形模块
 * 说明：所有页面展示文案、史料出处、绣品信息与明信片默认字段均集中维护于此，便于调研汇报后续修订。
 */
(function (global) {
  'use strict';

  var YALAN_DATA = {
    meta: {
      appTitle: '鸭兰红旅 · 数字向导',
      badgeText: '公开资料整理 · 调研演示版',
      guideName: '鸭兰向导',
      storageKey: 'yalan_red_tour_favorites_v1',
      hallStorageKey: 'yalan_red_tour_hall_content_v1',
      aiConfigStorageKey: 'yalan_red_tour_ai_config_v1',
      stampsStorageKey: 'yalan_red_tour_stamps_v1',
      blindSpotsStorageKey: 'yalan_red_tour_blindspots_v1',
      mediaDbName: 'yalan_red_tour_media_db_v1',
      speechUnsupportedTip: '当前浏览器暂不支持语音朗读，可直接阅读页面文字讲解，或在“馆员维护”中上传真人讲解音频。',
      speechErrorTip: '语音朗读未能启动，请检查设备音量或使用馆员真人讲解音频。'
    },

    /* 三站轻集章配置：把展馆→工坊→哒克兰岛串成完整乡村漫游闭环 */
    stamps: [
      {
        id: 'hall',
        short: '薪火',
        name: '薪火章',
        scene: 'hall',
        hint: '展馆完成听讲或接头暗号体验即可点亮'
      },
      {
        id: 'craft',
        short: '绣艺',
        name: '绣艺章',
        scene: 'craft',
        hint: '工坊细看针脚或试配 AI 纹样即可点亮'
      },
      {
        id: 'bus',
        short: '水乡',
        name: '水乡章',
        scene: 'bus',
        hint: '抵达哒克兰岛候车点位自动点亮'
      }
    ],

    scenes: {
      hall: { id: 'hall', chip: '点位 ① · 展馆', navLabel: '① 展馆听故事' },
      craft: { id: 'craft', chip: '点位 ② · 工坊', navLabel: '② 工坊看绣品' },
      bus: { id: 'bus', chip: '点位 ③ · 候车', navLabel: '③ 候车存明信片' }
    },

    /* ======================================================================
       页面 1：展馆扫码听故事（hall）
       ====================================================================== */
    hall: {
      eyebrow: '展馆核心史料',
      eraLabel: '1928 · 四月 · 千亩墩太平庵',
      readTime: '约 30 秒读完',
      title: '《1928 · 千亩墩孤岛密会》',
      keyFacts: ['1928年4月', '千亩墩太平庵', '四面环水靠船进出', '党员接送警戒'],
      story:
        '1928年4月，中共杭县党员代表会议在鸭兰村千亩墩太平庵秘密召开。太平庵所在小岛四面环水，进出只能靠船。鸭兰村支部党员分头接送代表、沿途警戒，保障会议顺利举行并安全撤离。',
      storySpeech:
        '1928年，千亩墩孤岛密会。1928年4月，中共杭县党员代表会议在鸭兰村千亩墩太平庵秘密召开。太平庵所在小岛四面环水，进出只能靠船。鸭兰村支部党员分头接送代表、沿途警戒，保障会议顺利举行并安全撤离。',
      storySource: '来源：浙江省保密局、浙江省政府门户网站公开党史资料',
      /* 分人群讲解口吻配置（解决小村讲解员接待不同群体痛点） */
      audienceModes: [
        { id: 'general', label: '通俗游览', badge: '散客友好 · 约 30 秒' },
        { id: 'youth', label: '青少年研学', badge: '互动启发 · 地理与智慧' },
        { id: 'party', label: '党员学习', badge: '党史坐标 · 组织担当' }
      ],
      /* 三段核心红色史料（默认直入 1928，补齐 1927 支部诞生与抗战马国华地下斗争） */
      chapters: [
        {
          id: 'c-1927',
          tabLabel: '1927 支部诞生',
          eyebrow: '展馆核心史料 · 星火初燃',
          eraLabel: '1927 · 六月 · 马九成家中',
          readTime: '约 25 秒读完',
          title: '《1927 · 杭州第一个农村党支部》',
          artType: 'branch',
          keyFacts: ['1927年6月', '马东林主持', '马九成家中', '杭州第一个农村党支部'],
          story:
            '1927年6月，马东林来到鸭兰村，与马国华、马九成等党员在村民马九成家中秘密召开党员会议，正式成立中共鸭兰村支部，由马国华任书记、马九成任副书记。这是余杭第一个中共支部，也是杭州地区第一个农村党支部。',
          audienceTexts: {
            general:
              '1927年6月，马东林来到鸭兰村，与马国华、马九成等党员在村民马九成家中秘密召开党员会议，正式成立中共鸭兰村支部，由马国华任书记、马九成任副书记。这是余杭第一个中共支部，也是杭州地区第一个农村党支部。',
            youth:
              '想一想，九十多年前为什么革命星火会先在一座江南水乡小村点亮？1927年6月，马东林在鸭兰村村民马九成家中主持召开会议，成立了中共鸭兰村支部，由马国华担任书记、马九成担任副书记——这也是杭州地区最早的农村党支部。',
            party:
              '1927年6月，在革命形势严峻之际，马东林深入基层，在鸭兰村马九成家中主持成立中共鸭兰村支部，马国华任书记、马九成任副书记。作为杭州地区第一个农村党支部，它为后续区域党组织发展与群众动员奠定了组织根基。'
          },
          source: '来源：浙江省政府门户网站公开史料及地方党史文献'
        },
        {
          id: 'c-1928',
          tabLabel: '1928 千亩墩密会',
          eyebrow: '展馆核心史料',
          eraLabel: '1928 · 四月 · 千亩墩太平庵',
          readTime: '约 30 秒读完',
          title: '《1928 · 千亩墩孤岛密会》',
          artType: 'island',
          keyFacts: ['1928年4月', '千亩墩太平庵', '四面环水靠船进出', '党员接送警戒'],
          story:
            '1928年4月，中共杭县党员代表会议在鸭兰村千亩墩太平庵秘密召开。太平庵所在小岛四面环水，进出只能靠船。鸭兰村支部党员分头接送代表、沿途警戒，保障会议顺利举行并安全撤离。',
          audienceTexts: {
            general:
              '1928年4月，中共杭县党员代表会议在鸭兰村千亩墩太平庵秘密召开。太平庵所在小岛四面环水，进出只能靠船。鸭兰村支部党员分头接送代表、沿途警戒，保障会议顺利举行并安全撤离。',
            youth:
              '为什么这次重要会议要选在一座只能坐船上去的小岛？1928年4月，中共杭县党员代表会议在四面环水的千亩墩太平庵秘密召开。水网既是天然屏障，党员们又用《东南日报》和“捋头发”核验身份、分头摇船接送警戒，保障会议安全撤离。',
            party:
              '1928年4月，中共杭县党员代表会议（杭县第一次党代会）在千亩墩太平庵秘密召开。面对严峻斗争环境，鸭兰村党支部依托水乡地形严密布哨、规范接头暗号、有序组织接送与撤离，展现了早期基层党组织极强的保密纪律与凝聚力。'
          },
          source: '来源：浙江省保密局、浙江省政府门户网站公开党史资料'
        },
        {
          id: 'c-war',
          tabLabel: '抗战 · 地下斗争',
          eyebrow: '展馆核心史料 · 烽火担当',
          eraLabel: '抗战时期 · 马国华夫妇地下斗争',
          readTime: '约 25 秒读完',
          title: '《抗战时期 · 鸭兰地下斗争》',
          artType: 'resistance',
          keyFacts: ['抗战时期', '马国华夫妇', '收集敌军情报', '破坏军列与碉楼'],
          story:
            '抗日战争时期，鸭兰村支部首任书记马国华与夫人带领当地党员坚持敌后地下斗争，积极收集敌军情报，参与摧毁日军军用火车、炸毁日军碉楼，并在险境中保护当地群众，使鸭兰红色薪火绵延不绝。',
          audienceTexts: {
            general:
              '抗日战争时期，鸭兰村支部首任书记马国华与夫人带领当地党员坚持敌后地下斗争，积极收集敌军情报，参与摧毁日军军用火车、炸毁日军碉楼，并在险境中保护当地群众，使鸭兰红色薪火绵延不绝。',
            youth:
              '从和平年代的水乡回望抗战烽火：鸭兰村支部书记马国华和夫人曾带领党员隐蔽收集情报，配合打击日军军用火车与碉楼，还想方设法保护乡亲安全。如今村里打造“鸭兰薪火”品牌，正是希望年轻一代记住这份默默守护。',
            party:
              '抗战时期，马国华夫妇率领鸭兰村党员扎根基层开展地下斗争，既承担情报收集、破袭日军军用火车与碉楼等高风险任务，又始终把保护人民群众放在首位，诠释了基层党组织在危难关头的初心与使命。'
          },
          source: '来源：鸭兰村地方党史展陈及社会实践调研整理'
        }
      ],
      /* 15 秒“1928 接头暗号”微互动（严守公开史料，不编造虚构台词） */
      signalQuiz: {
        title: '15 秒情景核验 · 1928 赴会接头暗号',
        subtitle: '依据公开史料，选出当年代表登岛前核验身份的两重暗号，完成即可点亮「薪火章」',
        tokenLabel: '第一重 · 手持信物',
        tokenOptions: [
          { id: 'newspaper', label: '手拿《东南日报》，特意露出“东南”二字', correct: true },
          { id: 'lantern', label: '提一盏红纸水乡灯笼', correct: false },
          { id: 'hat', label: '反戴竹编斗笠作为标记', correct: false }
        ],
        actionLabel: '第二重 · 辨认动作',
        actionOptions: [
          { id: 'knock', label: '轻敲木船船舷三下', correct: false },
          { id: 'hair', label: '配合“捋头发”动作确认身份', correct: true },
          { id: 'song', label: '低声哼唱江南船歌', correct: false }
        ],
        successMsg: '核验通过！1928 年赴会代表正是凭手拿《东南日报》露“东南”与“捋头发”两重暗号安全登岛，已点亮「薪火章」。',
        retryMsg: '再核对一下史料要点：信物是露出特定字样的报纸，动作是自然不惹眼的日常手势。',
        source: '来源：浙江省保密局公开报道（2025年11月）'
      },
      archives: [],
      curator: {
        entryLabel: '馆员维护',
        drawerTitle: '博物馆内容维护工作台',
        drawerSubtitle: '本地离线保存 · 实时同步游客展馆页',
        backLabel: '返回游客视图',
        tabStory: '① 展馆资料与配音',
        tabQa: '② 示例与 AI 知识库',
        humanVoiceHint: '由展馆讲解员上传录音或现场录制后，游客端会优先播放真人原声。'
      },
      qaTitle: '数字向导 · 语音 / 文字自由问答',
      qaHint: '基于本地馆藏 · 可选联网 AI',
      qaPlaceholder: '点左侧麦克风开口问，或直接打字提问，比如“他们怎么接头”“马东林是谁”“绣花怎么变成工费”；也可以直接点上方示例。',
      qaInputPlaceholder: '输入你想了解的鸭兰村史料、非遗或景点…',
      /* 内置公开可核实基础知识库（供本地离线 RAG 检索使用，严禁编造无实据细节） */
      knowledgeBase: [
        {
          id: 'kb-village-overview',
          title: '鸭兰村与杭州第一个农村党支部',
          keywords: ['鸭兰村', '临平', '杭州', '在哪', '位置', '简介', '红色', '第一个', '农村党支部', '什么村'],
          content:
            '鸭兰村位于浙江省杭州市临平区（原杭县一带），是典型的江南水乡红色村落。1927年6月，中共鸭兰村支部在这里秘密成立，成为杭州地区第一个农村党支部；如今鸭兰村依托红色党史展馆、杭州市非遗“刺绣（鸭兰村绣花）”以及哒克兰岛水乡景观，探索红色文化赋能乡村振兴。',
          source: '来源：浙江省政府门户网站公开党史资料、杭州市文旅公开信息'
        },
        {
          id: 'kb-madonglin',
          title: '马东林、马国华与马九成',
          keywords: ['马东林', '马国华', '马九成', '谁主持', '书记', '副书记', '成立', '1927', '党支部', '家里', '人物'],
          content:
            '1927年6月，马东林在鸭兰村村民马九成家中主持召开党员会议，正式成立中共鸭兰村支部，由马国华担任书记、马九成担任副书记，这是杭州第一个农村党支部。',
          source: '来源：浙江省政府门户网站公开史料及地方党史文献'
        },
        {
          id: 'kb-1928-meeting',
          title: '1928年千亩墩太平庵秘密会议',
          keywords: ['1928', '千亩墩', '太平庵', '密会', '孤岛', '党员代表会议', '杭县', '四月', '警戒', '撤离', '开会'],
          content:
            '1928年4月，中共杭县党员代表会议在鸭兰村千亩墩太平庵秘密召开。千亩墩太平庵是一座四面环水的小岛，当年交通闭塞、进出只能靠船，天然隐蔽性强。鸭兰村支部党员分头划船接送赴会代表并沿途警戒，保障会议顺利举行并安全撤离。',
          source: '来源：浙江省保密局、浙江省政府门户网站公开党史资料'
        },
        {
          id: 'kb-secret-signal',
          title: '赴会代表接头两重暗号',
          keywords: ['接头', '暗号', '东南日报', '报纸', '捋头发', '头发', '辨认', '确认身份', '联络', '怎么认'],
          content:
            '1928年千亩墩会议期间，赴会代表与接应人员通过两重暗号核验身份：一是手拿一张《东南日报》，并特意露出“东南”两个字；二是配合“捋头发”的动作完成身份辨认。',
          source: '来源：浙江省保密局公开报道（2025年11月）'
        },
        {
          id: 'kb-embroidery-ich',
          title: '杭州市非遗：刺绣（鸭兰村绣花）',
          keywords: ['刺绣', '绣花', '非遗', '手绢', '帆布袋', '针脚', '起针', '手艺', '文创', '工坊', '买什么'],
          content:
            '“刺绣（鸭兰村绣花）”是杭州市文旅部门公布的正式非物质文化遗产代表性项目。工坊常见代表绣品包括刺绣手绢（看点在花样起针处与细腻匀称的手工针脚）和刺绣帆布袋（将传统刺绣融入日常器物，看点在袋面花纹布局与最费工的局部绣纹）。',
          source: '来源：杭州市文旅部门非遗名录及调研整理资料'
        },
        {
          id: 'kb-panlanmei-wealth',
          title: '“邻里绣娘团”与四步工费共富模式',
          keywords: ['潘兰梅', '绣娘', '邻里绣娘团', '工费', '收入', '共同富裕', '共富', '致富', '乡村振兴', '赚钱', '样品', '绣料', '验收', '结算'],
          content:
            '鸭兰村“邻里绣娘团”骨干潘兰梅曾向媒体介绍，村里通过“① 绣样品 → ② 发绣料 → ③ 验收成品 → ④ 结算工费”四步机制运作：她平时负责给村里姐妹绣样品、分发绣料、验收成品并结算工费，让居家妇女凭一针一线获得实打实的收入。',
          source: '来源：杭州网、浙江在线公开报道'
        },
        {
          id: 'kb-dakelan-island',
          title: '哒克兰岛大香樟树、巴士面馆与湿地农产',
          keywords: ['哒克兰岛', '香樟树', '大香樟', '秋千', '打卡', '风景', '好玩', '明信片', '候车', '拍照', '景点', '巴士面馆', '陆秋芬', '吃什么', '面馆', '咖啡', '藕粉', '莲藕', '大米', '特产'],
          content:
            '哒克兰岛保留了原始江南湿地风貌，岸边有枝繁叶茂的大香樟树与木秋千，非常适合候车前拍照打卡。岛上还串联了返乡村民陆秋芬经营的“巴士面馆”、咖啡吧、文创小店以及本地连片种植的莲藕、茭白、荸荠、慈姑和大米、藕粉等特产小站，把红色展馆与水乡漫游自然衔接起来。',
          source: '来源：鸭兰村实地调研整理'
        },
        {
          id: 'kb-war-maguohua',
          title: '抗战时期马国华夫妇地下斗争事迹',
          keywords: ['抗战', '日军', '火车', '军用火车', '碉楼', '炸碉楼', '情报', '地下斗争', '马国华夫妇', '保护群众', '抗日'],
          content:
            '抗日战争时期，鸭兰村首任支部书记马国华与夫人带领当地党员坚持敌后地下斗争，收集敌军情报，参与摧毁日军军用火车、炸毁日军碉楼，并全力保护当地群众安全。',
          source: '来源：鸭兰村地方党史展陈及社会实践调研整理'
        },
        {
          id: 'kb-yalan-xinhuo',
          title: '“鸭兰薪火”品牌与红色文旅活化',
          keywords: ['鸭兰薪火', '薪火', '品牌', '大运河红旅第一村', '红旅', '意义', '年轻', '传承', '活化'],
          content:
            '“鸭兰薪火”寓意革命精神代代相传，旨在让红色资源从静态展板走向可感知、可参与的沉浸体验，吸引更多年轻人铭记革命历史，并把参观人气进一步带向非遗工坊与水乡岛屿。',
          source: '来源：鸭兰村文旅公开资料及实地调研整理'
        },
        {
          id: 'kb-ich-ai-boundary',
          title: '非遗刺绣青年断层与 AI 辅助分工边界',
          keywords: ['断层', '年轻人', '青年', 'AI', '人工智能', '线脚法', '替代', '辅助设计', '纹样', '定制', '机器', '默会知识'],
          content:
            '实地调研发现，鸭兰村绣花目前多由肯静下心来的本地妇女坚守，年轻人参与较少。AI 难以分辨传统织物种类与“线脚法”等手工默会知识，无法替代绣娘的核心手艺；但 AI 可以承担纹样构图与配色起稿，让游客在工坊 10 秒生成定制参考单，再交由绣娘手工绣制，形成清晰的人机分工。',
          source: '来源：鸭兰村非遗工坊实地调研整理'
        }
      ],
      /* 轻量中文同义词映射表，增强离线自由提问命中率 */
      synonyms: {
        '咋': '怎么',
        '如何': '怎么',
        '为啥': '为什么',
        '为何': '为什么',
        '过河': '坐船上岛',
        '划船': '坐船上岛',
        '船': '坐船上岛',
        '密码': '暗号',
        '口令': '暗号',
        '认人': '接头',
        '手帕': '手绢',
        '布袋': '帆布袋',
        '袋子': '帆布袋',
        '绣娘团': '邻里绣娘团',
        '工资': '工费',
        '挣钱': '工费',
        '报酬': '工费',
        '树': '香樟树',
        '樟树': '香樟树',
        '区别': '同一件事',
        '关系': '同一件事',
        '吃面': '巴士面馆',
        '吃饭': '巴士面馆',
        '小吃': '巴士面馆',
        '特产': '藕粉',
        '水产': '莲藕',
        '打鬼子': '抗战',
        '炸火车': '军用火车',
        '机器人': 'AI',
        '画图': '辅助设计'
      },
      /* 默认 AI 联网配置（默认关闭，离线 0 费用稳定运行；绝不硬编码任何 API Key） */
      defaultAiConfig: {
        mode: 'local',          /* 'local' | 'hybrid' */
        endpoint: '',           /* OpenAI 兼容 Chat Completions 地址 */
        model: '',              /* 如 deepseek-chat / qwen-plus / gpt-4o-mini */
        apiKey: '',             /* 仅保存在当前浏览器 localStorage，不写死代码 */
        strictGrounding: true   /* 优先严格依据本地馆藏作答，减少编造 */
      },
      questions: [
        {
          id: 'q-boat',
          index: '01',
          question: '为什么要坐船上岛？',
          answer:
            '太平庵所在的千亩墩是一座四面环水的小岛，当年交通闭塞、进出只能靠船，天然隐蔽性强，有利于在严峻环境下保障秘密会议安全；鸭兰村支部党员负责分头划船接送代表并沿途警戒。',
          source: '来源：浙江省保密局公开报道（2025年11月）'
        },
        {
          id: 'q-signal',
          index: '02',
          question: '赴会的人怎么接头？',
          answer:
            '赴会代表与接应人员通过两重暗号确认身份——手拿一张《东南日报》，特意露出“东南”两个字，再配合“捋头发”的动作完成辨认。',
          source: '来源：浙江省保密局公开报道（2025年11月）'
        },
        {
          id: 'q-1927',
          index: '03',
          question: '这和 1927 年成立鸭兰村支部是同一件事吗？',
          answer:
            '不是同一件事，这是两次不同的重要会议。1927年6月，马东林在村民马九成家中主持召开党员会议，成立了中共鸭兰村支部（马国华任书记、马九成任副书记），这是杭州第一个农村党支部；而 1928年4月在千亩墩太平庵召开的是中共杭县党员代表会议。',
          source: '来源：浙江省政府门户网站公开史料及地方党史文献'
        }
      ],
      redlineNote:
        '有界问答说明：仅展示公开可核实史料，未见实据的人物对白、天气与追捕情节均不编造。'
    },

    /* ======================================================================
       页面 2：工坊扫码看绣品（craft）
       ====================================================================== */
    craft: {
      officialCategory: '杭州市非物质文化遗产代表性项目',
      ichName: '刺绣（鸭兰村绣花）',
      guideIntro:
        '鸭兰村绣花讲究针脚细密平整、纹样清雅实用。下面展示工坊两类常见在售绣品的细部看点，也可进一步了解一件绣品如何变成村里绣娘的一笔工费。',
      guideSpeech:
        '杭州市非物质文化遗产代表性项目，刺绣，鸭兰村绣花。鸭兰村绣花讲究针脚细密平整、纹样清雅实用。你可以先细看刺绣手绢与刺绣帆布袋的手工起针与花纹布局，再了解一件绣品怎样变成村民的一笔工费。',
      products: [
        {
          id: 'handkerchief',
          name: '刺绣手绢',
          tag: '传统手工日常织物',
          artType: 'handkerchief',
          description:
            '这是当地绣娘世代延续的传统手艺，在素雅细棉方帕一角手工勾勒折枝兰梅，轻盈耐看。',
          highlightLabel: '细看要点',
          highlightText: '留意花样起针处的藏线收尾，以及花叶之间细腻匀称的手工针脚。'
        },
        {
          id: 'totebag',
          name: '刺绣帆布袋',
          tag: '非遗融入日常器物',
          artType: 'totebag',
          description:
            '绣娘将传统鸭兰村绣花融入耐磨原色帆布袋，让水乡纹样自然走进日常通勤与出行场景。',
          highlightLabel: '细看要点',
          highlightText: '留意袋面疏朗有致的花纹布局，以及花瓣叠色与水波纹等最费工的局部绣纹。'
        }
      ],
      /* AI 纹样辅助起稿 × 绣娘手工定制参考单（响应“AI 辅助设计 + 手工线脚不可替代”） */
      aiStudio: {
        eyebrow: '人机分工实验 · 破解非遗沟通门槛',
        title: '《AI 纹样辅助起稿 × 绣娘手工参考单》',
        intro:
          '年轻游客可 10 秒组合鸭兰水乡元素生成纹样草图，省去与绣娘反复口头改稿的门槛；真正核心的起针藏线与传统线脚法仍由绣娘手工完成（本单仅作工艺沟通参考，不含定价与交易）。',
        motifs: [
          {
            id: 'lanmei',
            name: '折枝兰梅',
            desc: '呼应鸭兰雅韵，疏枝配五瓣梅花',
            stitchAdvice: '花瓣宜用套针叠色，枝干采用滚针压线、背面藏线收尾'
          },
          {
            id: 'canal',
            name: '运河水波',
            desc: '取意大运河江南水纹，线条舒展流动',
            stitchAdvice: '波纹转折处需手控丝线松紧，采用细密齐针保持匀称光泽'
          },
          {
            id: 'boat',
            name: '千亩墩轻舟',
            desc: '化用孤岛轻舟与芦苇意象，融红旅于器物',
            stitchAdvice: '船篷与水影需手工虚实过渡，AI 难以把控细线疏密节奏'
          },
          {
            id: 'lotus',
            name: '湿地莲藕',
            desc: '源自哒克兰岛连片水生作物，清雅质朴',
            stitchAdvice: '荷叶叶脉采用手工拉锁针勾勒，起针与回针均隐于布背'
          }
        ],
        carriers: [
          { id: 'handkerchief', name: '刺绣手绢', sizeNote: '细棉方帕 · 角落折枝构图' },
          { id: 'totebag', name: '刺绣帆布袋', sizeNote: '原色棉帆布 · 袋面居中构图' }
        ],
        palettes: [
          { id: 'teal', name: '青瓷黛蓝', primary: '#2F5568', secondary: '#7EA0A8', accent: '#C59A51' },
          { id: 'seal', name: '朱砂印红', primary: '#B5382A', secondary: '#C59A51', accent: '#2F5568' },
          { id: 'gold', name: '宣纸金褐', primary: '#7D5B20', secondary: '#C59A51', accent: '#486A60' },
          { id: 'lotus', name: '荷塘翠青', primary: '#3A6B5C', secondary: '#83A896', accent: '#B5382A' }
        ],
        aiRoleTitle: 'AI 辅助起稿（10 秒出图）',
        aiRoleDesc: '快速完成鸭兰纹样排版、配色试配与文字位置预览，降低年轻人参与门槛。',
        artisanRoleTitle: '绣娘核心手工（AI 不可替代）',
        artisanRoleDesc: '起针藏线、丝线张力、花瓣叠色与传统“线脚法”等默会手艺，必须由鸭兰绣娘一针一线完成。',
        craftWisdomTitle: '绣娘“指尖智慧”数字化沉淀（破解经验断档）',
        craftWisdomSteps: [
          {
            step: '01',
            name: '起针藏线判断',
            tip: '依据棉麻经纬疏密确定落针起角，线头隐入布背花茎下方，正面不露线结。'
          },
          {
            step: '02',
            name: '丝线松紧控力',
            tip: '遇水波转折或弧形花边手控抽线张力，过紧易起皱、过松失光泽，机器难模仿。'
          },
          {
            step: '03',
            name: '套针叠色收尾',
            tip: '花瓣由浅入深错落压针，把老师傅的配色与判断路径拆解归档，辅助新人学艺。'
          }
        ],
        downloadBtnText: '保存《绣娘手工定制参考单》PNG',
        downloadFilename: '鸭兰村-绣娘手工定制参考单.png'
      },
      wealthStory: {
        eyebrow: '共同富裕 · 真实工坊故事',
        title: '《一件绣品，怎样变成村民的一笔工费？》',
        steps: [
          { num: '①', name: '绣样品', sub: '骨干先打样定针法' },
          { num: '②', name: '发绣料', sub: '布料绣线分到户' },
          { num: '③', name: '验收成品', sub: '逐件核对针脚品质' },
          { num: '④', name: '结算工费', sub: '按件结清实得收入' }
        ],
        flowSummary: '① 绣样品 → ② 发绣料 → ③ 验收成品 → ④ 结算工费',
        body:
          '鸭兰村“邻里绣娘团”骨干潘兰梅曾向媒体介绍，她平时负责给村里姐妹绣样品、分发绣料、验收成品并结算工费，让居家妇女凭一针一线获得实打实的收入。',
        speech:
          '一件绣品，怎样变成村民的一笔工费？基本流程是四步：第一步绣样品，第二步发绣料，第三步验收成品，第四步结算工费。鸭兰村邻里绣娘团骨干潘兰梅曾向媒体介绍，她平时负责给村里姐妹绣样品、分发绣料、验收成品并结算工费，让居家妇女凭一针一线获得实打实的收入。',
        source: '来源：杭州网、浙江在线公开报道'
      }
    },

    /* ======================================================================
       页面 3：候车扫码做明信片（bus）
       ====================================================================== */
    bus: {
      guideTip:
        '等车时，已经为你画好今天的《哒克兰岛 · 大香樟树与秋千》电子明信片，点下方按钮就能存进相册。',
      signaturePresets: ['鸭兰村调研留念', '江南红村行记', '不加落款'],
      postcard: {
        title: '哒克兰岛 · 大香樟树与秋千',
        location: '杭州临平 · 鸭兰村',
        phrase: '在水乡树影里，带走一段鸭兰记忆',
        sealTop: '鸭兰',
        sealBottom: '留念',
        filename: '鸭兰村-哒克兰岛明信片.png',
        width: 900,
        height: 1260
      },
      saveButtonText: '一键保存明信片',
      saveSuccessText: '明信片已保存，可发给家人好友',
      /* 候车/上岛实用指南（面向游客真需求，把红旅客流自然引向岛上村民业态） */
      islandGuideTitle: '哒克兰岛 · 候车顺路实用贴士',
      islandGuideSub: '逛完展馆与工坊，上岛歇脚正合适，顺路支持本地村民小店与农产',
      islandSpots: [
        {
          id: 'camphor',
          tag: '树荫打卡',
          name: '大香樟树与木秋千',
          desc: '临水岸边标志性树荫景观，适合候车前小憩合影，与手中明信片同框留念。'
        },
        {
          id: 'noodle',
          tag: '村民经营',
          name: '岛上“巴士面馆”',
          desc: '由返乡村民陆秋芬主理的特色小馆，走累了可以在此吃一碗热面歇歇脚。'
        },
        {
          id: 'produce',
          tag: '地道物产',
          name: '湿地时令农产小站',
          desc: '可顺路了解岛上连片水田出产的莲藕、茭白、荸荠、慈姑，以及本地大米与藕粉。'
        },
        {
          id: 'wetland',
          tag: '慢游步道',
          name: '原始湿地疗愈漫步',
          desc: '保留水乡湿地原貌，沿着岸边咖啡吧与文创小站慢行，感受红旅与水乡融合。'
        }
      ]
    }
  };

  /* ========================================================================
     原创内联 SVG 图形生成器（全部代码内建，零外链）
     ======================================================================== */
  var YALAN_SVG = {
    /**
     * 顶部品牌朱红印章徽标
     */
    brandSeal: function () {
      return (
        '<svg viewBox="0 0 36 36" width="34" height="34" xmlns="http://www.w3.org/2000/svg">' +
          '<rect x="2" y="2" width="32" height="32" rx="7" fill="#B5382A"/>' +
          '<rect x="4.5" y="4.5" width="27" height="27" rx="5" fill="none" stroke="#FFFCF7" stroke-width="1" stroke-opacity="0.72"/>' +
          '<path d="M18 9.5 C16.4 13.4 13.8 16.4 10.6 18.6 C14.1 17.8 16.5 16.1 18 13.8 C19.5 16.1 21.9 17.8 25.4 18.6 C22.2 16.4 19.6 13.4 18 9.5 Z" fill="#FFFCF7" fill-opacity="0.95"/>' +
          '<path d="M18 14.5 V25.5" stroke="#FFFCF7" stroke-width="1.5" stroke-linecap="round"/>' +
          '<path d="M12.5 23.6 Q18 20.6 23.5 23.6" fill="none" stroke="#FFFCF7" stroke-width="1.4" stroke-linecap="round"/>' +
          '<circle cx="18" cy="11.2" r="1.2" fill="#F3D9A6"/>' +
        '</svg>'
      );
    },

    /**
     * 共用静态数字向导（素雅江南青年形象，温润亲切）
     * @param {string} uid - 用于避免多实例 SVG defs ID 冲突
     */
    guideAvatar: function (uid) {
      var id = uid || 'g';
      return (
        '<svg viewBox="0 0 120 120" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="鸭兰村江南青年数字向导">' +
          '<defs>' +
            '<linearGradient id="' + id + '-sky" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#F7F2E6"/>' +
              '<stop offset="100%" stop-color="#E7EFEF"/>' +
            '</linearGradient>' +
            '<clipPath id="' + id + '-clip">' +
              '<circle cx="60" cy="60" r="58"/>' +
            '</clipPath>' +
          '</defs>' +
          '<g clip-path="url(#' + id + '-clip)">' +
            /* 宣纸天青圆底与远山微澜 */
            '<rect width="120" height="120" fill="url(#' + id + '-sky)"/>' +
            '<circle cx="88" cy="28" r="14" fill="#F5E5C4" opacity="0.65"/>' +
            '<path d="M0 78 Q24 62 48 73 T96 67 T120 75 V120 H0 Z" fill="#2F5568" opacity="0.14"/>' +
            '<path d="M0 86 Q32 76 64 84 T120 82 V120 H0 Z" fill="#2F5568" opacity="0.1"/>' +
            /* 肩部与江南黛青中式立领外衣 */
            '<path d="M22 122 C24 94 38 83 60 83 C82 83 96 94 98 122 Z" fill="#2F5568"/>' +
            /* 素白中式衬领 */
            '<path d="M47 83 L60 95 L73 83 C69 80 51 80 47 83 Z" fill="#FFFCF7"/>' +
            '<path d="M49 84 L60 98 L71 84" fill="none" stroke="#C59A51" stroke-width="1.4" stroke-linecap="round"/>' +
            /* 印章红中式盘扣细节 */
            '<line x1="60" y1="96" x2="60" y2="118" stroke="#E4DCCD" stroke-width="1.2" opacity="0.75"/>' +
            '<circle cx="60" cy="102" r="2.2" fill="#B5382A"/>' +
            '<path d="M55.5 102 H64.5" stroke="#B5382A" stroke-width="1.3" stroke-linecap="round"/>' +
            '<circle cx="60" cy="111" r="1.8" fill="#C59A51"/>' +
            /* 颈部 */
            '<path d="M52 72 H68 V85 C64 88 56 88 52 85 Z" fill="#F2D7BF"/>' +
            '<path d="M52 79 Q60 83 68 79" fill="none" stroke="#DDB89A" stroke-width="1.4"/>' +
            /* 后发廓形 */
            '<path d="M35 55 C34 31 46 21 60 21 C74 21 86 31 85 55 C85 62 82 67 79 70 L41 70 C38 67 35 62 35 55 Z" fill="#262B2E"/>' +
            /* 双耳 */
            '<ellipse cx="39" cy="57" rx="3.4" ry="5.4" fill="#F2D7BF"/>' +
            '<ellipse cx="81" cy="57" rx="3.4" ry="5.4" fill="#F2D7BF"/>' +
            /* 温润脸庞 */
            '<path d="M40 52 C40 37 48 31 60 31 C72 31 80 37 80 52 C80 67 71 78 60 78 C49 78 40 67 40 52 Z" fill="#F7E0CA"/>' +
            /* 柔和腮红 */
            '<ellipse cx="47.5" cy="61.5" rx="4.2" ry="2.2" fill="#E39D8E" opacity="0.28"/>' +
            '<ellipse cx="72.5" cy="61.5" rx="4.2" ry="2.2" fill="#E39D8E" opacity="0.28"/>' +
            /* 儒雅前刘海 */
            '<path d="M37 50 C38 30 48 22 61 22 C74 22 83 31 83 50 C80 42 74 37 66 36 C63 40 58 43 53 43 C55 39 56 36 56 34 C49 36 42 42 37 50 Z" fill="#262B2E"/>' +
            '<path d="M57 25 C64 25 72 28 76 34" fill="none" stroke="#454E53" stroke-width="1.3" stroke-linecap="round" opacity="0.65"/>' +
            /* 温和眉眼与亲切微笑 */
            '<path d="M46 49.5 Q50.5 47.2 55 49" fill="none" stroke="#262B2E" stroke-width="1.6" stroke-linecap="round"/>' +
            '<path d="M65 49 Q69.5 47.2 74 49.5" fill="none" stroke="#262B2E" stroke-width="1.6" stroke-linecap="round"/>' +
            '<circle cx="50.8" cy="54.8" r="2.2" fill="#262B2E"/>' +
            '<circle cx="69.2" cy="54.8" r="2.2" fill="#262B2E"/>' +
            '<circle cx="51.6" cy="54" r="0.7" fill="#FFFCF7"/>' +
            '<circle cx="70" cy="54" r="0.7" fill="#FFFCF7"/>' +
            '<path d="M59.5 56.5 Q58.5 61 60.2 62" fill="none" stroke="#CFA98C" stroke-width="1.3" stroke-linecap="round"/>' +
            '<path d="M54.2 66.8 Q60 71 65.8 66.8" fill="none" stroke="#9B4D42" stroke-width="1.8" stroke-linecap="round"/>' +
            /* 右下角小巧卷轴/讲解册意象 */
            '<path d="M84 96 L97 92 L101 114 L87 118 Z" fill="#FFFCF7" stroke="#C59A51" stroke-width="1.2"/>' +
            '<line x1="88" y1="101" x2="96" y2="99" stroke="#5E686D" stroke-width="1.1" stroke-linecap="round"/>' +
            '<line x1="89" y1="106" x2="97" y2="104" stroke="#5E686D" stroke-width="1.1" stroke-linecap="round"/>' +
          '</g>' +
        '</svg>'
      );
    },

    /**
     * 页面 1 展馆精细微动态水墨画卷：千亩墩孤岛太平庵与夜渡轻舟（560×210 高精度）
     */
    hallIslandStrip: function () {
      return (
        '<svg viewBox="0 0 560 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="1928年千亩墩四面环水小岛太平庵与渡船水墨画卷">' +
          '<defs>' +
            '<linearGradient id="hallSkyGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#ECE7DA"/>' +
              '<stop offset="48%" stop-color="#F5EFE0"/>' +
              '<stop offset="100%" stop-color="#D9E4E5"/>' +
            '</linearGradient>' +
            '<radialGradient id="hallSunGlow" cx="76%" cy="28%" r="42%">' +
              '<stop offset="0%" stop-color="#FFF5D6" stop-opacity="0.95"/>' +
              '<stop offset="45%" stop-color="#E8C988" stop-opacity="0.32"/>' +
              '<stop offset="100%" stop-color="#E8C988" stop-opacity="0"/>' +
            '</radialGradient>' +
            '<linearGradient id="hallWaterGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#B9CFD6"/>' +
              '<stop offset="45%" stop-color="#CDE0E3"/>' +
              '<stop offset="100%" stop-color="#E8EFEA"/>' +
            '</linearGradient>' +
            '<linearGradient id="hallMtnFar" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#436A7B" stop-opacity="0.28"/>' +
              '<stop offset="100%" stop-color="#E6E7DF" stop-opacity="0.04"/>' +
            '</linearGradient>' +
            '<linearGradient id="hallMtnNear" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#2F5568" stop-opacity="0.36"/>' +
              '<stop offset="100%" stop-color="#D3E0E2" stop-opacity="0.08"/>' +
            '</linearGradient>' +
          '</defs>' +
          /* 宣纸晨雾天幕与暖金朝霞 */
          '<rect width="560" height="210" fill="url(#hallSkyGrad)"/>' +
          '<rect width="560" height="145" fill="url(#hallSunGlow)"/>' +
          '<circle cx="426" cy="56" r="22" fill="#FFF8E2" opacity="0.88"/>' +
          /* 轻云薄岚 */
          '<ellipse cx="145" cy="50" rx="64" ry="11" fill="#FFFCF7" opacity="0.58"/>' +
          '<ellipse cx="348" cy="42" rx="54" ry="9" fill="#FFFCF7" opacity="0.5"/>' +
          /* 三层江南水墨远山 */
          '<path d="M0 124 Q68 62 152 96 T316 74 T468 94 L560 72 V136 H0 Z" fill="url(#hallMtnFar)"/>' +
          '<path d="M0 130 Q104 92 214 114 T424 98 T560 112 V138 H0 Z" fill="url(#hallMtnNear)"/>' +
          /* 泛波湖面 */
          '<rect x="0" y="130" width="560" height="80" fill="url(#hallWaterGrad)"/>' +
          /* 朝阳水面倒影 */
          '<ellipse cx="426" cy="158" rx="92" ry="20" fill="#F8E2B0" opacity="0.45"/>' +
          /* 孤岛倒影 */
          '<ellipse cx="310" cy="144" rx="94" ry="12" fill="#2F5568" opacity="0.16"/>' +
          /* 四面环水孤岛：千亩墩主体 */
          '<path d="M204 136 Q248 106 312 108 Q372 110 416 136 Z" fill="#44656A" opacity="0.88"/>' +
          '<path d="M222 136 Q268 118 318 120 Q368 121 402 136 Z" fill="#2F5568" opacity="0.92"/>' +
          '<path d="M242 136 Q298 126 362 134 L384 136 H242 Z" fill="#7D967B" opacity="0.42"/>' +
          /* 太平庵古建（翘角飞檐 + 粉墙黛瓦 + 院门细节） */
          '<g transform="translate(274, 80)">' +
            '<rect x="12" y="25" width="48" height="20" fill="#F7F4EC" stroke="#D5CCB8" stroke-width="0.9"/>' +
            '<rect x="30" y="31" width="12" height="14" rx="1" fill="#4A5559"/>' +
            '<rect x="18" y="31" width="7" height="7" fill="#5E686D" opacity="0.72"/>' +
            '<rect x="47" y="31" width="7" height="7" fill="#5E686D" opacity="0.72"/>' +
            /* 黛瓦飞檐 */
            '<path d="M4 26 Q36 20 68 26 L56 12 Q36 16 16 12 Z" fill="#262B2E"/>' +
            '<path d="M0 26.5 Q36 19.5 72 26.5" fill="none" stroke="#262B2E" stroke-width="2.4" stroke-linecap="round"/>' +
            '<path d="M15 12 Q36 7 57 12" fill="none" stroke="#3D464A" stroke-width="1.6" stroke-linecap="round"/>' +
          '</g>' +
          /* 岛上层叠古树香樟与松柏 */
          '<circle cx="256" cy="112" r="14" fill="#325757" opacity="0.9"/>' +
          '<circle cx="268" cy="105" r="12" fill="#3F6962" opacity="0.92"/>' +
          '<circle cx="244" cy="119" r="10" fill="#4E7569" opacity="0.86"/>' +
          '<circle cx="354" cy="110" r="15" fill="#2E5255" opacity="0.9"/>' +
          '<circle cx="368" cy="115" r="12" fill="#466F66" opacity="0.88"/>' +
          '<circle cx="342" cy="106" r="10" fill="#63876E" opacity="0.78"/>' +
          /* 流动水波组（微动画） */
          '<g class="svg-water-drift">' +
            '<path d="M22 152 Q68 148 114 152 T212 152" fill="none" stroke="#2F5568" stroke-width="1.3" stroke-opacity="0.32" stroke-linecap="round"/>' +
            '<path d="M236 162 Q294 158 352 162 T478 160" fill="none" stroke="#FFFCF7" stroke-width="1.6" stroke-opacity="0.72" stroke-linecap="round"/>' +
            '<path d="M342 178 Q402 174 462 178 T546 177" fill="none" stroke="#2F5568" stroke-width="1.2" stroke-opacity="0.26" stroke-linecap="round"/>' +
            '<path d="M74 186 Q130 182 186 186 T292 185" fill="none" stroke="#FFFCF7" stroke-width="1.4" stroke-opacity="0.58" stroke-linecap="round"/>' +
          '</g>' +
          /* 微动态渡水乌篷轻舟（党员划船接送赴会代表） */
          '<g class="svg-boat-bob" transform="translate(88, 148)">' +
            /* 船影 */
            '<ellipse cx="44" cy="24" rx="44" ry="5" fill="#2F5568" opacity="0.2"/>' +
            /* 船身 */
            '<path d="M0 14 Q42 24 92 11 L82 20 Q42 27 8 20 Z" fill="#262B2E"/>' +
            '<path d="M12 16 Q42 22 76 14" fill="none" stroke="#C59A51" stroke-width="1" stroke-opacity="0.55"/>' +
            /* 乌篷 */
            '<path d="M24 15 Q42 0 60 15 Z" fill="#2F5568"/>' +
            '<path d="M31 15 Q42 4 53 15" fill="none" stroke="#4F798B" stroke-width="1.2"/>' +
            /* 船尾摇橹人（戴斗笠） */
            '<circle cx="71" cy="7" r="3" fill="#262B2E"/>' +
            '<path d="M64 6 Q71 2 78 6 Z" fill="#6F5638"/>' +
            '<path d="M71 10 L69 16" stroke="#262B2E" stroke-width="2.4" stroke-linecap="round"/>' +
            '<line x1="72" y1="11" x2="88" y2="25" stroke="#3B2E24" stroke-width="1.8" stroke-linecap="round"/>' +
          '</g>' +
          /* 前景水岸轻曳芦苇 */
          '<g stroke="#3F5C5E" stroke-linecap="round" fill="none" opacity="0.72">' +
            '<path d="M18 210 Q25 174 35 148" stroke-width="1.8"/>' +
            '<path d="M28 210 Q37 180 44 160" stroke-width="1.4"/>' +
            '<path d="M40 210 Q46 188 54 174" stroke-width="1.2"/>' +
            '<path d="M538 210 Q530 172 518 148" stroke-width="1.8"/>' +
            '<path d="M526 210 Q518 182 508 164" stroke-width="1.4"/>' +
            '<path d="M512 210 Q506 190 498 178" stroke-width="1.2"/>' +
          '</g>' +
          /* 左上古典宣纸竖排题签 */
          '<g transform="translate(18, 16)">' +
            '<rect width="28" height="106" rx="4" fill="#FFFCF7" fill-opacity="0.82" stroke="#D5C8B2" stroke-width="1"/>' +
            '<text x="14" y="24" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">千</text>' +
            '<text x="14" y="40" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">亩</text>' +
            '<text x="14" y="56" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">墩</text>' +
            '<text x="14" y="70" text-anchor="middle" fill="#C59A51" font-size="11" font-weight="700">·</text>' +
            '<text x="14" y="85" text-anchor="middle" fill="#5E686D" font-size="11" font-family="Songti SC, STSong, serif">孤</text>' +
            '<text x="14" y="100" text-anchor="middle" fill="#5E686D" font-size="11" font-family="Songti SC, STSong, serif">岛</text>' +
          '</g>' +
          /* 右上朱砂红方章：1928 · 四月 */
          '<g transform="translate(476, 16)">' +
            '<rect width="66" height="30" rx="5" fill="#B5382A" fill-opacity="0.94"/>' +
            '<rect x="2.5" y="2.5" width="61" height="25" rx="3.5" fill="none" stroke="#FFFCF7" stroke-opacity="0.55" stroke-width="0.9"/>' +
            '<text x="33" y="19.5" text-anchor="middle" fill="#FFFCF7" font-size="12" font-weight="700" font-family="Georgia, serif" letter-spacing="0.8">1928.04</text>' +
          '</g>' +
        '</svg>'
      );
    },

    /**
     * 页面 1 展馆水墨画卷（1927 · 杭州第一个农村党支部：江南水乡农舍与窗前星火）
     */
    hallBranchStrip: function () {
      return (
        '<svg viewBox="0 0 560 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="1927年马九成家中成立中共鸭兰村支部水墨画卷">' +
          '<defs>' +
            '<linearGradient id="brSkyGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#E6E4DC"/>' +
              '<stop offset="55%" stop-color="#F4EFE2"/>' +
              '<stop offset="100%" stop-color="#DAE3E2"/>' +
            '</linearGradient>' +
            '<radialGradient id="brLampGlow" cx="56%" cy="54%" r="34%">' +
              '<stop offset="0%" stop-color="#F6C86E" stop-opacity="0.72"/>' +
              '<stop offset="50%" stop-color="#D97E54" stop-opacity="0.18"/>' +
              '<stop offset="100%" stop-color="#F4EFE2" stop-opacity="0"/>' +
            '</radialGradient>' +
            '<linearGradient id="brWaterGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#B7CDD4"/>' +
              '<stop offset="100%" stop-color="#E6EEE9"/>' +
            '</linearGradient>' +
          '</defs>' +
          '<rect width="560" height="210" fill="url(#brSkyGrad)"/>' +
          '<path d="M0 128 Q90 76 196 106 T398 84 T560 108 V142 H0 Z" fill="#2F5568" opacity="0.18"/>' +
          '<rect x="0" y="138" width="560" height="72" fill="url(#brWaterGrad)"/>' +
          /* 江南粉墙黛瓦农舍群（马九成家） */
          '<path d="M168 140 Q278 122 418 140 Z" fill="#4C6D6B" opacity="0.82"/>' +
          '<g transform="translate(226, 66)">' +
            '<rect x="20" y="34" width="128" height="40" fill="#FFFCF7" stroke="#D5C8B2" stroke-width="1.1"/>' +
            '<path d="M8 36 Q84 26 160 36 L142 12 Q84 18 26 12 Z" fill="#262B2E"/>' +
            '<path d="M2 37 Q84 26 166 37" fill="none" stroke="#262B2E" stroke-width="2.6" stroke-linecap="round"/>' +
            /* 窗棂暖灯星火 */
            '<rect x="68" y="45" width="32" height="20" rx="2" fill="#E8A948" stroke="#6E4E27" stroke-width="1.2"/>' +
            '<line x1="84" y1="45" x2="84" y2="65" stroke="#6E4E27" stroke-width="1"/>' +
            '<line x1="68" y1="55" x2="100" y2="55" stroke="#6E4E27" stroke-width="1"/>' +
            '<rect x="34" y="47" width="16" height="27" rx="1" fill="#465257"/>' +
            '<rect x="116" y="48" width="18" height="14" rx="1" fill="#5E686D" opacity="0.6"/>' +
          '</g>' +
          '<rect width="560" height="210" fill="url(#brLampGlow)"/>' +
          /* 河面暖灯倒影与轻涟漪 */
          '<ellipse cx="310" cy="162" rx="46" ry="9" fill="#EBB962" opacity="0.42"/>' +
          '<path d="M94 166 Q160 162 224 166" fill="none" stroke="#FFFCF7" stroke-width="1.3" opacity="0.65"/>' +
          '<path d="M352 178 Q420 174 494 178" fill="none" stroke="#FFFCF7" stroke-width="1.2" opacity="0.55"/>' +
          /* 屋旁翠竹 */
          '<g stroke="#2F5568" stroke-linecap="round" fill="none" opacity="0.72">' +
            '<path d="M192 142 Q186 104 176 74" stroke-width="2"/>' +
            '<path d="M204 142 Q200 112 194 88" stroke-width="1.5"/>' +
          '</g>' +
          '<g transform="translate(18, 16)">' +
            '<rect width="28" height="106" rx="4" fill="#FFFCF7" fill-opacity="0.82" stroke="#D5C8B2" stroke-width="1"/>' +
            '<text x="14" y="24" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">星</text>' +
            '<text x="14" y="40" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">火</text>' +
            '<text x="14" y="56" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">初</text>' +
            '<text x="14" y="72" text-anchor="middle" fill="#B5382A" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">燃</text>' +
            '<text x="14" y="96" text-anchor="middle" fill="#5E686D" font-size="10.5" font-family="Songti SC, STSong, serif">鸭兰</text>' +
          '</g>' +
          '<g transform="translate(476, 16)">' +
            '<rect width="66" height="30" rx="5" fill="#B5382A" fill-opacity="0.94"/>' +
            '<rect x="2.5" y="2.5" width="61" height="25" rx="3.5" fill="none" stroke="#FFFCF7" stroke-opacity="0.55" stroke-width="0.9"/>' +
            '<text x="33" y="19.5" text-anchor="middle" fill="#FFFCF7" font-size="12" font-weight="700" font-family="Georgia, serif" letter-spacing="0.8">1927.06</text>' +
          '</g>' +
        '</svg>'
      );
    },

    /**
     * 页面 1 展馆水墨画卷（抗战时期 · 马国华夫妇地下斗争：暮色水乡石桥与暗夜烽火意象）
     */
    hallResistanceStrip: function () {
      return (
        '<svg viewBox="0 0 560 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="抗战时期鸭兰村地下斗争水墨画卷">' +
          '<defs>' +
            '<linearGradient id="warSkyGrad" x1="0" y1="0" x2="0" y2="1">' +
              '<stop offset="0%" stop-color="#D7DCE0"/>' +
              '<stop offset="56%" stop-color="#ECE7DB"/>' +
              '<stop offset="100%" stop-color="#C8D6D8"/>' +
            '</linearGradient>' +
            '<radialGradient id="warBeaconGlow" cx="68%" cy="46%" r="36%">' +
              '<stop offset="0%" stop-color="#B5382A" stop-opacity="0.28"/>' +
              '<stop offset="60%" stop-color="#C59A51" stop-opacity="0.1"/>' +
              '<stop offset="100%" stop-color="#ECE7DB" stop-opacity="0"/>' +
            '</radialGradient>' +
          '</defs>' +
          '<rect width="560" height="210" fill="url(#warSkyGrad)"/>' +
          '<rect width="560" height="210" fill="url(#warBeaconGlow)"/>' +
          /* 远山与暮云 */
          '<path d="M0 124 Q84 72 190 100 T390 76 T560 98 V140 H0 Z" fill="#2F5568" opacity="0.24"/>' +
          '<path d="M0 134 Q140 104 280 124 T560 112 V146 H0 Z" fill="#3D5964" opacity="0.34"/>' +
          /* 河面 */
          '<rect x="0" y="136" width="560" height="74" fill="#B3C6CE"/>' +
          /* 江南单孔拱桥剪影 */
          '<path d="M120 142 Q268 88 424 142 L424 150 L344 150 Q272 110 200 150 L120 150 Z" fill="#262B2E" opacity="0.88"/>' +
          '<path d="M150 126 Q272 82 396 126" fill="none" stroke="#D8CEBC" stroke-width="1.6" opacity="0.7"/>' +
          /* 远岸微红信号星火与河面倒影 */
          '<circle cx="386" cy="100" r="6" fill="#B5382A" opacity="0.9"/>' +
          '<circle cx="386" cy="100" r="14" fill="#B5382A" opacity="0.18"/>' +
          '<ellipse cx="386" cy="166" rx="28" ry="6" fill="#B5382A" opacity="0.22"/>' +
          '<path d="M196 168 Q272 152 348 168" fill="none" stroke="#262B2E" stroke-width="1.6" opacity="0.24"/>' +
          '<path d="M74 182 Q158 178 242 182" fill="none" stroke="#FFFCF7" stroke-width="1.2" opacity="0.55"/>' +
          '<g transform="translate(18, 16)">' +
            '<rect width="28" height="106" rx="4" fill="#FFFCF7" fill-opacity="0.82" stroke="#D5C8B2" stroke-width="1"/>' +
            '<text x="14" y="24" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">烽</text>' +
            '<text x="14" y="40" text-anchor="middle" fill="#2F5568" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">火</text>' +
            '<text x="14" y="56" text-anchor="middle" fill="#B5382A" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">薪</text>' +
            '<text x="14" y="72" text-anchor="middle" fill="#B5382A" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">传</text>' +
            '<text x="14" y="96" text-anchor="middle" fill="#5E686D" font-size="10.5" font-family="Songti SC, STSong, serif">护民</text>' +
          '</g>' +
          '<g transform="translate(476, 16)">' +
            '<rect width="66" height="30" rx="5" fill="#B5382A" fill-opacity="0.94"/>' +
            '<rect x="2.5" y="2.5" width="61" height="25" rx="3.5" fill="none" stroke="#FFFCF7" stroke-opacity="0.55" stroke-width="0.9"/>' +
            '<text x="33" y="19.5" text-anchor="middle" fill="#FFFCF7" font-size="11.5" font-weight="700" font-family="Songti SC, STSong, serif">抗战时期</text>' +
          '</g>' +
        '</svg>'
      );
    },

    /**
     * 页面 2 绣品 1 针脚微距放大模式（3x 工艺批注）
     */
    craftHandkerchiefZoom: function () {
      return (
        '<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="刺绣手绢3倍针脚微距工艺批注图">' +
          '<defs>' +
            '<pattern id="linenZoom" width="12" height="12" patternUnits="userSpaceOnUse">' +
              '<path d="M0 6 H12 M6 0 V12" stroke="#E5DAC6" stroke-width="1" opacity="0.65"/>' +
            '</pattern>' +
          '</defs>' +
          '<rect width="360" height="210" fill="#FAF6EC"/>' +
          '<rect width="360" height="210" fill="url(#linenZoom)"/>' +
          /* 木质绣绷圆框边缘意象 */
          '<circle cx="180" cy="105" r="96" fill="none" stroke="#C59A51" stroke-width="5" stroke-opacity="0.32"/>' +
          '<circle cx="180" cy="105" r="91" fill="none" stroke="#9D7637" stroke-width="1.2" stroke-dasharray="4 3" stroke-opacity="0.55"/>' +
          /* 手工卷边锁针微距 */
          '<path d="M26 178 H334" stroke="#D5C5A6" stroke-width="8" stroke-linecap="round" opacity="0.5"/>' +
          '<path d="M32 178 H328" stroke="#C59A51" stroke-width="2.4" stroke-dasharray="7 5" stroke-linecap="round"/>' +
          /* 黛青平针密集排列（展现匀称针脚光泽） */
          '<g stroke-linecap="round">' +
            '<line x1="92" y1="138" x2="128" y2="102" stroke="#2F5568" stroke-width="6"/>' +
            '<line x1="104" y1="140" x2="140" y2="104" stroke="#3E6B7D" stroke-width="6"/>' +
            '<line x1="116" y1="141" x2="152" y2="105" stroke="#2F5568" stroke-width="6"/>' +
            '<line x1="128" y1="139" x2="164" y2="103" stroke="#3E6B7D" stroke-width="6"/>' +
            '<line x1="140" y1="135" x2="176" y2="99" stroke="#2F5568" stroke-width="6"/>' +
            '<line x1="152" y1="130" x2="188" y2="94" stroke="#4D7988" stroke-width="6"/>' +
            /* 丝线浅色高光 */
            '<line x1="98" y1="132" x2="122" y2="108" stroke="#A7C4CE" stroke-width="1.2" opacity="0.65"/>' +
            '<line x1="122" y1="135" x2="146" y2="111" stroke="#A7C4CE" stroke-width="1.2" opacity="0.65"/>' +
            /* 朱红梅瓣套针微距 */
            '<line x1="176" y1="90" x2="216" y2="62" stroke="#B5382A" stroke-width="6"/>' +
            '<line x1="186" y1="96" x2="226" y2="68" stroke="#C94F40" stroke-width="6"/>' +
            '<line x1="196" y1="100" x2="236" y2="72" stroke="#B5382A" stroke-width="6"/>' +
            '<line x1="206" y1="102" x2="244" y2="76" stroke="#C94F40" stroke-width="5.5"/>' +
            /* 金色打籽花蕊 */
            '<circle cx="198" cy="84" r="5" fill="#C59A51"/>' +
            '<circle cx="209" cy="78" r="4" fill="#E3BC70"/>' +
          '</g>' +
          /* 起针藏线定位环 + 工艺批注标牌 */
          '<circle cx="96" cy="136" r="14" fill="rgba(181,56,42,0.12)" stroke="#B5382A" stroke-width="1.6" stroke-dasharray="3 2"/>' +
          '<path d="M84 128 L44 90 H14" fill="none" stroke="#B5382A" stroke-width="1.3"/>' +
          '<rect x="10" y="66" width="96" height="24" rx="12" fill="#FFFCF7" stroke="#B5382A" stroke-width="1.1"/>' +
          '<text x="58" y="81.5" text-anchor="middle" fill="#B5382A" font-size="10.5" font-weight="700">① 藏线起针处</text>' +
          '<path d="M232 68 L266 44 H276" fill="none" stroke="#2F5568" stroke-width="1.3"/>' +
          '<rect x="242" y="24" width="108" height="24" rx="12" fill="#FFFCF7" stroke="#2F5568" stroke-width="1.1"/>' +
          '<text x="296" y="39.5" text-anchor="middle" fill="#2F5568" font-size="10.5" font-weight="700">② 匀称手工平针</text>' +
          '<rect x="228" y="152" width="114" height="22" rx="11" fill="#FFFCF7" stroke="#C59A51" stroke-width="1.1"/>' +
          '<text x="285" y="166.5" text-anchor="middle" fill="#7D5B20" font-size="10" font-weight="700">③ 细密卷边锁针</text>' +
        '</svg>'
      );
    },

    /**
     * 页面 2 绣品 2 局部费工绣纹放大模式（3x 工艺批注）
     */
    craftToteBagZoom: function () {
      return (
        '<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="刺绣帆布袋3倍局部费工绣纹工艺批注图">' +
          '<defs>' +
            '<pattern id="canvasZoom" width="9" height="9" patternUnits="userSpaceOnUse">' +
              '<path d="M0 9 L9 0" stroke="#DDD0BA" stroke-width="1" opacity="0.65"/>' +
            '</pattern>' +
          '</defs>' +
          '<rect width="360" height="210" fill="#F6F0E2"/>' +
          '<rect width="360" height="210" fill="url(#canvasZoom)"/>' +
          /* 粗帆布底上的叠色套针兰梅花朵（最费工局部） */
          '<g transform="translate(178, 86)">' +
            '<ellipse cx="0" cy="-26" rx="16" ry="24" fill="#B5382A"/>' +
            '<ellipse cx="-24" cy="-10" rx="15" ry="22" transform="rotate(-56 -24 -10)" fill="#C64D3E"/>' +
            '<ellipse cx="24" cy="-10" rx="15" ry="22" transform="rotate(56 24 -10)" fill="#C64D3E"/>' +
            '<ellipse cx="-16" cy="14" rx="13" ry="18" transform="rotate(-128 -16 14)" fill="#A33023"/>' +
            '<ellipse cx="16" cy="14" rx="13" ry="18" transform="rotate(128 16 14)" fill="#A33023"/>' +
            /* 套针渐层丝线细丝 */
            '<path d="M0 -42 V-10 M-34 -16 L-8 -4 M34 -16 L8 -4 M-22 20 L-6 6 M22 20 L6 6" stroke="#F6DFB0" stroke-width="2" stroke-linecap="round"/>' +
            '<circle cx="0" cy="-2" r="9" fill="#C59A51"/>' +
            '<circle cx="-3" cy="-5" r="2.2" fill="#FFF3D2"/>' +
            '<circle cx="3" cy="1" r="2" fill="#FFF3D2"/>' +
          '</g>' +
          /* 下方双色锁链针水波纹 */
          '<path d="M52 146 Q92 132 132 146 T212 146 T292 146" fill="none" stroke="#2F5568" stroke-width="5.5" stroke-dasharray="10 4" stroke-linecap="round"/>' +
          '<path d="M72 162 Q112 150 152 162 T232 162 T304 162" fill="none" stroke="#537B8B" stroke-width="4.2" stroke-dasharray="8 4" stroke-linecap="round"/>' +
          '<path d="M92 175 Q140 167 188 175 T284 175" fill="none" stroke="#C59A51" stroke-width="3" stroke-dasharray="6 4" stroke-linecap="round"/>' +
          /* 工艺批注标牌 */
          '<path d="M150 56 L112 34 H96" fill="none" stroke="#B5382A" stroke-width="1.3"/>' +
          '<rect x="12" y="20" width="114" height="24" rx="12" fill="#FFFCF7" stroke="#B5382A" stroke-width="1.1"/>' +
          '<text x="69" y="35.5" text-anchor="middle" fill="#B5382A" font-size="10.5" font-weight="700">① 套针叠色花瓣</text>' +
          '<path d="M260 144 L280 120" fill="none" stroke="#2F5568" stroke-width="1.3"/>' +
          '<rect x="236" y="96" width="114" height="24" rx="12" fill="#FFFCF7" stroke="#2F5568" stroke-width="1.1"/>' +
          '<text x="293" y="111.5" text-anchor="middle" fill="#2F5568" font-size="10.5" font-weight="700">② 双色锁链水纹</text>' +
        '</svg>'
      );
    },

    /**
     * 页面 2 绣品 1：刺绣手绢（含起针处与匀称手工针脚局部特写）
     */
    craftHandkerchief: function () {
      return (
        '<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="刺绣手绢纹样与手工针脚示意图">' +
          '<defs>' +
            '<pattern id="linenWeave" width="8" height="8" patternUnits="userSpaceOnUse">' +
              '<path d="M0 4 H8 M4 0 V8" stroke="#E8DFCF" stroke-width="0.6" opacity="0.55"/>' +
            '</pattern>' +
            '<filter id="softDropH" x="-8%" y="-8%" width="120%" height="120%">' +
              '<feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#262B2E" flood-opacity="0.1"/>' +
            '</filter>' +
          '</defs>' +
          /* 宣纸展台背景 */
          '<rect width="360" height="210" fill="#F2ECE0"/>' +
          '<circle cx="64" cy="40" r="68" fill="#E6DDCC" opacity="0.45"/>' +
          /* 斜置叠角棉麻手绢主体 */
          '<g transform="translate(32, 22)" filter="url(#softDropH)">' +
            '<path d="M16 14 L182 8 L194 154 L26 164 Z" fill="#FFFCF7" stroke="#DFD5C3" stroke-width="1.2"/>' +
            '<path d="M16 14 L182 8 L194 154 L26 164 Z" fill="url(#linenWeave)"/>' +
            /* 精致手工卷边锁针框 */
            '<path d="M24 22 L174 16 L185 146 L34 155 Z" fill="none" stroke="#C59A51" stroke-width="1.2" stroke-dasharray="3.5 2.5"/>' +
            /* 右下角柔折一角 */
            '<path d="M150 156 L194 154 L191 114 Z" fill="#EFE8DA" stroke="#DFD5C3" stroke-width="1"/>' +
            /* 手绢主体江南折枝兰梅刺绣 */
            /* 黛青兰叶（多层平针感线条） */
            '<path d="M62 128 Q84 96 122 72" fill="none" stroke="#2F5568" stroke-width="3.2" stroke-linecap="round"/>' +
            '<path d="M65 129 Q94 106 136 96" fill="none" stroke="#2F5568" stroke-width="2.4" stroke-linecap="round" opacity="0.88"/>' +
            '<path d="M74 124 Q82 88 94 58" fill="none" stroke="#3E6B7D" stroke-width="2.4" stroke-linecap="round"/>' +
            '<path d="M60 128 Q46 105 56 80" fill="none" stroke="#4D7988" stroke-width="2" stroke-linecap="round"/>' +
            /* 绣线浅金叶脉与起针丝光 */
            '<path d="M66 124 Q88 97 118 76" fill="none" stroke="#C59A51" stroke-width="1" stroke-dasharray="4 3"/>' +
            '<path d="M76 118 Q84 90 92 64" fill="none" stroke="#C59A51" stroke-width="1" stroke-dasharray="3 3"/>' +
            /* 印章红梅蕾与五瓣绣花 */
            '<g transform="translate(119, 71)">' +
              '<ellipse cx="0" cy="-6" rx="3.8" ry="5.5" fill="#B5382A"/>' +
              '<ellipse cx="6" cy="-1.5" rx="3.8" ry="5.5" transform="rotate(68 6 -1.5)" fill="#C54A3B"/>' +
              '<ellipse cx="3.8" cy="5.2" rx="3.6" ry="5.2" transform="rotate(142 3.8 5.2)" fill="#B5382A"/>' +
              '<ellipse cx="-4" cy="5" rx="3.6" ry="5.2" transform="rotate(-142 -4 5)" fill="#C54A3B"/>' +
              '<ellipse cx="-6" cy="-1.5" rx="3.8" ry="5.5" transform="rotate(-68 -6 -1.5)" fill="#B5382A"/>' +
              '<circle cx="0" cy="0" r="2.6" fill="#E8C27A"/>' +
            '</g>' +
            '<g transform="translate(94, 57)">' +
              '<circle cx="0" cy="0" r="4.5" fill="#B5382A"/>' +
              '<circle cx="4.5" cy="2" r="3" fill="#C95344"/>' +
              '<circle cx="-1" cy="-0.5" r="1.4" fill="#F2D7A0"/>' +
            '</g>' +
            '<circle cx="136" cy="96" r="3.4" fill="#B5382A"/>' +
            '<circle cx="143" cy="92" r="2.2" fill="#C59A51"/>' +
            /* 起针定位虚线圈 */
            '<circle cx="64" cy="126" r="11" fill="rgba(197,154,81,0.14)" stroke="#C59A51" stroke-width="1.3" stroke-dasharray="3 2"/>' +
          '</g>' +
          /* 牵引细线至右侧放大镜细节圆框 */
          '<path d="M107 148 Q174 150 226 112" fill="none" stroke="#C59A51" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          /* 局部放大特写：起针与匀称手工针脚 */
          '<g transform="translate(284, 96)">' +
            '<circle cx="0" cy="0" r="54" fill="#FFFCF7" stroke="#C59A51" stroke-width="2"/>' +
            '<circle cx="0" cy="0" r="49" fill="#FAF6ED" stroke="#E4DCCD" stroke-width="1"/>' +
            /* 清晰排布的手工平针斜向针脚 */
            '<g stroke-linecap="round">' +
              '<line x1="-30" y1="22" x2="-14" y2="6" stroke="#2F5568" stroke-width="3.2"/>' +
              '<line x1="-22" y1="24" x2="-6" y2="8" stroke="#3C687A" stroke-width="3.2"/>' +
              '<line x1="-14" y1="25" x2="2" y2="9" stroke="#2F5568" stroke-width="3.2"/>' +
              '<line x1="-6" y1="24" x2="10" y2="8" stroke="#3C687A" stroke-width="3.2"/>' +
              '<line x1="2" y1="21" x2="18" y2="5" stroke="#2F5568" stroke-width="3.2"/>' +
              /* 浅金起针点与收线 */
              '<line x1="-26" y1="-2" x2="-6" y2="-16" stroke="#B5382A" stroke-width="3"/>' +
              '<line x1="-18" y1="1" x2="2" y2="-13" stroke="#C84E3F" stroke-width="3"/>' +
              '<line x1="-10" y1="2" x2="10" y2="-12" stroke="#B5382A" stroke-width="3"/>' +
              '<line x1="-2" y1="1" x2="18" y2="-13" stroke="#C84E3F" stroke-width="3"/>' +
              /* 金色绣针意象 */
              '<line x1="12" y1="-22" x2="34" y2="-32" stroke="#8C6D34" stroke-width="1.6"/>' +
              '<path d="M12 -22 Q4 -12 18 -4" fill="none" stroke="#C59A51" stroke-width="1.3" stroke-dasharray="2.5 2"/>' +
            '</g>' +
            '<text x="0" y="36" text-anchor="middle" fill="#5E686D" font-size="9.5" font-weight="600">起针 · 匀称平针</text>' +
          '</g>' +
          '<text x="284" y="168" text-anchor="middle" fill="#2F5568" font-size="11" font-family="Songti SC, STSong, serif">针脚细部特写</text>' +
        '</svg>'
      );
    },

    /**
     * 页面 2 绣品 2：刺绣帆布袋（含袋面构图布局与费工局部绣纹特写）
     */
    craftToteBag: function () {
      return (
        '<svg viewBox="0 0 360 210" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="刺绣帆布袋袋面布局与局部绣纹示意图">' +
          '<defs>' +
            '<pattern id="canvasGrain" width="6" height="6" patternUnits="userSpaceOnUse">' +
              '<path d="M0 6 L6 0" stroke="#DDD2BE" stroke-width="0.65" opacity="0.55"/>' +
            '</pattern>' +
            '<filter id="softDropT" x="-8%" y="-8%" width="120%" height="120%">' +
              '<feDropShadow dx="0" dy="5" stdDeviation="4" flood-color="#262B2E" flood-opacity="0.1"/>' +
            '</filter>' +
          '</defs>' +
          '<rect width="360" height="210" fill="#F2ECE0"/>' +
          '<circle cx="290" cy="48" r="64" fill="#E6DDCC" opacity="0.45"/>' +
          /* 左侧局部特写：最费工的花瓣叠色与水波锁链绣 */
          '<g transform="translate(74, 108)">' +
            '<circle cx="0" cy="0" r="50" fill="#FFFCF7" stroke="#2F5568" stroke-width="1.8"/>' +
            '<circle cx="0" cy="0" r="45" fill="#FAF6ED" stroke="#E4DCCD" stroke-width="1"/>' +
            /* 锁链针水波 */
            '<path d="M-28 12 Q-18 6 -8 12 T12 12 T28 12" fill="none" stroke="#2F5568" stroke-width="2.4" stroke-dasharray="5 2.5" stroke-linecap="round"/>' +
            '<path d="M-24 19 Q-14 14 -4 19 T14 19 T24 19" fill="none" stroke="#537B8B" stroke-width="2" stroke-dasharray="4 2.5" stroke-linecap="round"/>' +
            /* 套针叠色兰梅花瓣 */
            '<ellipse cx="0" cy="-16" rx="8" ry="11.5" fill="#B5382A" opacity="0.9"/>' +
            '<ellipse cx="-12" cy="-7" rx="7" ry="9.5" transform="rotate(-55 -12 -7)" fill="#C95645"/>' +
            '<ellipse cx="12" cy="-7" rx="7" ry="9.5" transform="rotate(55 12 -7)" fill="#C95645"/>' +
            '<path d="M0 -24 V-9 M-14 -9 L-3 -5 M14 -9 L3 -5" stroke="#F4DFB0" stroke-width="1.2" stroke-linecap="round"/>' +
            '<circle cx="0" cy="-5" r="3.4" fill="#C59A51"/>' +
            '<text x="0" y="34" text-anchor="middle" fill="#5E686D" font-size="9" font-weight="600">套针 · 锁链水纹</text>' +
          '</g>' +
          '<text x="74" y="175" text-anchor="middle" fill="#2F5568" font-size="11" font-family="Songti SC, STSong, serif">局部费工绣纹</text>' +
          /* 牵引线指向帆布袋中心绣纹 */
          '<path d="M124 106 Q152 106 186 116" fill="none" stroke="#2F5568" stroke-width="1.3" stroke-dasharray="4 3"/>' +
          /* 原色手工帆布袋主体 */
          '<g transform="translate(166, 12)" filter="url(#softDropT)">' +
            /* 双股提手 */
            '<path d="M36 52 V24 C36 8 50 4 68 4 C86 4 100 8 100 24 V52" fill="none" stroke="#E7DCCA" stroke-width="9" stroke-linecap="round"/>' +
            '<path d="M36 52 V24 C36 8 50 4 68 4 C86 4 100 8 100 24 V52" fill="none" stroke="#C5B79E" stroke-width="1.2" stroke-dasharray="3 2.5"/>' +
            /* 袋身廓形 */
            '<path d="M12 48 H124 L132 178 C132 183 128 186 123 186 H13 C8 186 4 183 4 178 Z" fill="#F8F3E6" stroke="#D5C8B2" stroke-width="1.4"/>' +
            '<path d="M12 48 H124 L132 178 C132 183 128 186 123 186 H13 C8 186 4 183 4 178 Z" fill="url(#canvasGrain)"/>' +
            /* 袋口折边车缝双明线 */
            '<line x1="11" y1="60" x2="125" y2="60" stroke="#CBBCA2" stroke-width="1" stroke-dasharray="4 2.5"/>' +
            '<line x1="11" y1="64" x2="125" y2="64" stroke="#D8CCB7" stroke-width="0.9"/>' +
            /* 袋面疏朗江南刺绣构图 */
            /* 细线绣框寓意布局边界 */
            '<rect x="20" y="76" width="96" height="90" rx="6" fill="none" stroke="#C59A51" stroke-width="0.9" stroke-dasharray="3 3" opacity="0.65"/>' +
            /* 黛青远山与小桥流水 */
            '<path d="M28 134 Q50 112 74 126 T108 120" fill="none" stroke="#2F5568" stroke-width="2" stroke-linecap="round" opacity="0.8"/>' +
            '<path d="M48 142 Q68 124 88 142" fill="none" stroke="#2F5568" stroke-width="2.6" stroke-linecap="round"/>' +
            '<line x1="42" y1="142" x2="94" y2="142" stroke="#2F5568" stroke-width="1.6" stroke-linecap="round"/>' +
            /* 锁链水波绣纹 */
            '<path d="M28 150 Q46 146 64 150 T106 150" fill="none" stroke="#4D7586" stroke-width="1.6" stroke-dasharray="4 2"/>' +
            '<path d="M36 157 Q56 154 76 157 T102 157" fill="none" stroke="#C59A51" stroke-width="1.3" stroke-dasharray="3 2.5"/>' +
            /* 左上斜出折枝兰梅（费工焦点） */
            '<path d="M32 108 Q50 96 76 92" fill="none" stroke="#2F5568" stroke-width="2.2" stroke-linecap="round"/>' +
            '<path d="M36 106 Q46 92 60 84" fill="none" stroke="#456E7E" stroke-width="1.8" stroke-linecap="round"/>' +
            '<circle cx="77" cy="91" r="4.8" fill="#B5382A"/>' +
            '<circle cx="77" cy="91" r="1.6" fill="#F0CF87"/>' +
            '<circle cx="62" cy="84" r="3.4" fill="#C94E3E"/>' +
            '<circle cx="91" cy="96" r="2.6" fill="#C59A51"/>' +
            /* 局部焦点虚线圈 */
            '<circle cx="72" cy="100" r="17" fill="rgba(47,85,104,0.06)" stroke="#2F5568" stroke-width="1.2" stroke-dasharray="3 2"/>' +
          '</g>' +
        '</svg>'
      );
    },

    /**
     * 通用界面线性图标
     */
    icon: function (name, filled) {
      switch (name) {
        case 'hall':
          return (
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M3 10.5 L12 4.5 L21 10.5"/>' +
              '<path d="M5 10.5 H19"/>' +
              '<path d="M6.5 10.5 V19 M12 10.5 V19 M17.5 10.5 V19"/>' +
              '<path d="M3.5 19 H20.5"/>' +
            '</svg>'
          );
        case 'craft':
          return (
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="11.5" cy="13" r="6.8"/>' +
              '<path d="M9 14.5 Q11.5 10 14 14.5"/>' +
              '<path d="M16 4.5 L20 8.5"/>' +
              '<path d="M18.2 6.3 L12.5 12"/>' +
              '<circle cx="11.5" cy="4.8" r="1.2"/>' +
            '</svg>'
          );
        case 'bus':
          return (
            '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/>' +
              '<path d="M6.5 15 L10 11 L13 13.8 L15.2 11.8 L17.5 15"/>' +
              '<circle cx="8.5" cy="9" r="1.2"/>' +
            '</svg>'
          );
        case 'speaker':
          return (
            '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M5 9.5 H8.5 L13.5 5.5 V18.5 L8.5 14.5 H5 Z"/>' +
              '<path d="M16.5 9.2 C17.9 10.7 17.9 13.3 16.5 14.8"/>' +
              '<path d="M19 6.8 C21.4 9.7 21.4 14.3 19 17.2"/>' +
            '</svg>'
          );
        case 'source':
          return (
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M6 4.5 H14.5 L18.5 8.5 V19.5 H6 Z"/>' +
              '<path d="M14.5 4.5 V8.5 H18.5"/>' +
              '<path d="M9 12.5 H15.5 M9 15.8 H13.5"/>' +
            '</svg>'
          );
        case 'chevron':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M9 6 L15 12 L9 18"/>' +
            '</svg>'
          );
        case 'heart':
          return filled
            ? '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' +
                '<path d="M12 20.2 C12 20.2 4.5 15.4 4.5 9.6 C4.5 6.8 6.7 4.8 9.2 4.8 C10.7 4.8 11.6 5.6 12 6.5 C12.4 5.6 13.3 4.8 14.8 4.8 C17.3 4.8 19.5 6.8 19.5 9.6 C19.5 15.4 12 20.2 12 20.2 Z"/>' +
              '</svg>'
            : '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
                '<path d="M12 20.2 C12 20.2 4.5 15.4 4.5 9.6 C4.5 6.8 6.7 4.8 9.2 4.8 C10.7 4.8 11.6 5.6 12 6.5 C12.4 5.6 13.3 4.8 14.8 4.8 C17.3 4.8 19.5 6.8 19.5 9.6 C19.5 15.4 12 20.2 12 20.2 Z"/>' +
              '</svg>';
        case 'download':
          return (
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 4.5 V15"/>' +
              '<path d="M7.5 11 L12 15.5 L16.5 11"/>' +
              '<path d="M5 19 H19"/>' +
            '</svg>'
          );
        case 'spark':
          return (
            '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 3.5 L14.2 9.2 L20 11.5 L14.2 13.8 L12 19.5 L9.8 13.8 L4 11.5 L9.8 9.2 Z"/>' +
            '</svg>'
          );
        case 'edit':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 20 H20"/>' +
              '<path d="M16.5 3.5 A2.1 2.1 0 0 1 19.5 6.5 L8 18 L4 19 L5 15 Z"/>' +
            '</svg>'
          );
        case 'back':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M15 6 L9 12 L15 18"/>' +
            '</svg>'
          );
        case 'upload':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 15.5 V5"/>' +
              '<path d="M7.5 9.5 L12 5 L16.5 9.5"/>' +
              '<path d="M5 19 H19"/>' +
            '</svg>'
          );
        case 'mic':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="9" y="3.5" width="6" height="11" rx="3"/>' +
              '<path d="M5.5 11.5 A6.5 6.5 0 0 0 18.5 11.5"/>' +
              '<path d="M12 18 V21 M8.5 21 H15.5"/>' +
            '</svg>'
          );
        case 'play':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="none">' +
              '<path d="M7.5 5.5 L18.5 12 L7.5 18.5 Z"/>' +
            '</svg>'
          );
        case 'stop':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" stroke="none">' +
              '<rect x="6.5" y="6.5" width="11" height="11" rx="2"/>' +
            '</svg>'
          );
        case 'plus':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
              '<path d="M12 5 V19 M5 12 H19"/>' +
            '</svg>'
          );
        case 'trash':
          return (
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M4.5 7 H19.5"/>' +
              '<path d="M9.5 7 V4.5 H14.5 V7"/>' +
              '<path d="M7 7 L8 19.5 H16 L17 7"/>' +
            '</svg>'
          );
        case 'arrowUp':
          return (
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 18 V6 M7 11 L12 6 L17 11"/>' +
            '</svg>'
          );
        case 'arrowDown':
          return (
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M12 6 V18 M7 13 L12 18 L17 13"/>' +
            '</svg>'
          );
        case 'reset':
          return (
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M4.5 10 A7.5 7.5 0 1 1 6.5 16.8"/>' +
              '<path d="M4.5 5.5 V10 H9"/>' +
            '</svg>'
          );
        case 'image':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/>' +
              '<circle cx="8.5" cy="9.5" r="1.4"/>' +
              '<path d="M5 17 L10 12 L13.5 15 L16 12.5 L19 16"/>' +
            '</svg>'
          );
        case 'send':
          return (
            '<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M20.5 4.5 L10 15"/>' +
              '<path d="M20.5 4.5 L14 20.5 L10 14 L3.5 10 Z"/>' +
            '</svg>'
          );
        case 'globe':
          return (
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="12" r="8.5"/>' +
              '<path d="M3.5 12 H20.5"/>' +
              '<path d="M12 3.5 A13 13 0 0 1 15.5 12 A13 13 0 0 1 12 20.5 A13 13 0 0 1 8.5 12 A13 13 0 0 1 12 3.5 Z"/>' +
            '</svg>'
          );
        case 'database':
          return (
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<ellipse cx="12" cy="6.5" rx="7.5" ry="2.8"/>' +
              '<path d="M4.5 6.5 V12 C4.5 13.6 7.9 14.8 12 14.8 C16.1 14.8 19.5 13.6 19.5 12 V6.5"/>' +
              '<path d="M4.5 12 V17.5 C4.5 19.1 7.9 20.3 12 20.3 C16.1 20.3 19.5 19.1 19.5 17.5 V12"/>' +
            '</svg>'
          );
        case 'fullscreen':
          return (
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M4 9 V4 H9"/>' +
              '<path d="M15 4 H20 V9"/>' +
              '<path d="M20 15 V20 H15"/>' +
              '<path d="M9 20 H4 V15"/>' +
            '</svg>'
          );
        case 'exitFullscreen':
          return (
            '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M9 4 V9 H4"/>' +
              '<path d="M20 9 H15 V4"/>' +
              '<path d="M15 20 V15 H20"/>' +
              '<path d="M4 15 H9 V20"/>' +
            '</svg>'
          );
        case 'stamp':
          return (
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="5" y="15" width="14" height="4" rx="1.2"/>' +
              '<path d="M8.5 15 L9.8 10.2 C8.7 9.4 8 8.2 8 6.8 A4 4 0 0 1 16 6.8 C16 8.2 15.3 9.4 14.2 10.2 L15.5 15"/>' +
            '</svg>'
          );
        case 'check':
          return (
            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
              '<path d="M5 12.5 L10 17.5 L19 7.5"/>' +
            '</svg>'
          );
        case 'compass':
          return (
            '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
              '<circle cx="12" cy="12" r="8.5"/>' +
              '<polygon points="15.8,8.2 13.4,13.4 8.2,15.8 10.6,10.6"/>' +
            '</svg>'
          );
        default:
          return '';
      }
    }
  };

  global.YALAN_DATA = YALAN_DATA;
  global.YALAN_SVG = YALAN_SVG;
})(window);
