// 把一轮问答压成"一句话摘要 + 话题标签"：家长端一级只展示摘要，
// 原始问答收在二级（点开才看），避免默认把逐字稿摊在家长面前。

const topics = [
  { tag: '安全', words: ['危险', '受伤', '打人', '陌生人', '安全', '欺负', '走丢'] },
  { tag: '情绪', words: ['难过', '生气', '害怕', '孤单', '哭', '开心', '想妈妈'] },
  { tag: '科普', words: ['为什么', '恐龙', '宇宙', '月亮', '太阳', '海洋', '动物', '星星'] },
  { tag: '故事', words: ['孙悟空', '西游记', '哪吒', '故事', '公主', '三国'] },
  { tag: '生活', words: ['吃饭', '睡觉', '刷牙', '幼儿园', '朋友', '喝水', '穿衣服'] },
  { tag: '学习', words: ['作业', '英语', '数学', '阅读', '写字', '背诵'] },
];

const firstSentence = (text) => String(text || '')
  .split(/[。！？!?；;\n]/)
  .map((part) => part.trim())
  .filter(Boolean)[0] || '';

export function summarizeTurn({ question = '', answer = '', englishMode = false } = {}) {
  const text = `${question} ${answer}`;
  const isEn = Boolean(englishMode) || (/[a-z]{3,}/i.test(question) && /[a-z]{3,}/i.test(answer));
  const tags = topics
    .filter(({ words }) => words.some((word) => text.includes(word)))
    .map(({ tag }) => tag)
    .slice(0, 2);
  if (isEn && !tags.includes('英语')) tags.unshift('英语');
  if (!tags.length) tags.push('闲聊');
  const gist = firstSentence(answer) || String(question).trim();
  const summary = gist.length > 26 ? `${gist.slice(0, 26)}…` : gist || '和波波聊了一会儿';
  return { summary, tags };
}


// Spoken questions often arrive without punctuation, while transport commands also appear in chat history.
export const isCuriosityQuestion = text => /[?？]|为什[么麼]|怎么|怎样|如何|什么|谁|哪里|哪儿|哪个|是不是|会不会|能不能|想知道|好奇|讲讲|说说|告诉我|[吗呢][呀啊吧]?[。！!\s]*$/u.test(text || '');
