const frame = (content) => `<svg viewBox="0 0 240 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false"><ellipse cx="120" cy="180" rx="75" ry="9" fill="#000" opacity=".2"/>${content}</svg>`;

const art = {
  dino: `<path d="M75 132Q34 141 22 110Q25 159 80 160L92 181H112L108 149L138 150L143 182H166L159 138Q188 121 174 100L194 90Q211 81 207 58Q204 32 179 29L149 32Q124 39 130 77L110 99Q80 95 75 132Z" fill="#9ec868" stroke="#648b39" stroke-width="3"/><path d="M137 84Q168 100 201 76L197 88L174 100L158 117Q134 124 119 117" fill="#dfe7a8"/><path d="M156 53l3 11 8-10m8 0 4 10 7-11" fill="#fff"/><circle cx="172" cy="45" r="5" fill="#203225"/><circle cx="173" cy="43" r="1.7" fill="#fff"/><path d="M119 102l-12 18 16 2m5-16-8 17 12 1" stroke="#648b39" stroke-width="7" stroke-linecap="round" fill="none"/><path d="m90 111-12-8 4 18m19-16-9-14 0 17" fill="#648b39"/>`,
  apple: `<path d="M120 66Q100 35 68 54Q35 76 50 126Q62 178 95 177Q112 168 124 177Q158 189 182 137Q207 79 171 55Q144 37 120 66Z" fill="#ed665f" stroke="#c64943" stroke-width="3"/><path d="M122 65Q115 41 130 26" fill="none" stroke="#805638" stroke-width="8" stroke-linecap="round"/><path d="M128 42Q154 12 173 30Q160 52 128 42Z" fill="#a0bc60"/><path d="M75 71Q59 84 63 110" stroke="#ffb8a5" stroke-width="10" stroke-linecap="round" fill="none"/><path d="M114 164Q126 159 135 164" stroke="#c64943" stroke-width="3" fill="none"/>`,
  dog: `<path d="M155 137Q195 116 200 130Q198 148 167 151" fill="none" stroke="#c79362" stroke-width="13" stroke-linecap="round"/><ellipse cx="125" cy="142" rx="50" ry="35" fill="#e7bd8b"/><path d="M89 143l-9 34q11 10 23 0l7-29m33-2 3 33q15 6 24-3l-7-34" fill="#e7bd8b" stroke="#c79362" stroke-width="2"/><path d="M70 50Q34 35 38 85Q38 120 67 102M159 52Q196 38 193 85Q191 122 164 104" fill="#a7754f"/><path d="M65 55Q111 19 162 54L171 91Q171 127 118 131Q59 127 58 93Z" fill="#e7bd8b"/><ellipse cx="117" cy="101" rx="32" ry="25" fill="#fff0d4"/><circle cx="88" cy="79" r="6" fill="#392c25"/><circle cx="146" cy="79" r="6" fill="#392c25"/><path d="M106 95Q117 87 128 95L118 105Z" fill="#392c25"/><path d="M107 109Q116 122 128 108" fill="#ed8b87" stroke="#392c25" stroke-width="2"/><path d="M77 126Q118 141 159 125" stroke="#ed665f" stroke-width="8" fill="none"/><circle cx="120" cy="137" r="7" fill="#ffdf22"/>`,
  book: `<path d="M30 51Q76 34 120 58Q167 35 210 52L206 163Q165 147 120 174Q74 149 34 164Z" fill="#f3cf6f" stroke="#d8a447" stroke-width="4"/><path d="M37 47Q76 31 120 56Q161 31 203 48L199 152Q159 136 120 165Q79 141 41 154Z" fill="#fff6d8"/><path d="M120 56v108" stroke="#cbb990" stroke-width="3"/><circle cx="76" cy="86" r="19" fill="#ffdf22"/><path d="m45 134 24-27 17 15 17-29 9 45" fill="#9ec868"/><path d="M141 72h44m-44 13h38m-38 13h42m-42 13h33" stroke="#a8a6a0" stroke-width="4" stroke-linecap="round"/><path d="m157 134 10-18 11 18-10 13Z" fill="#ed665f"/>`,
  unclear: `<circle cx="120" cy="99" r="59" fill="#52574e" opacity=".5"/><path d="M104 79Q103 58 124 60Q144 61 143 79Q141 90 124 97L122 113" fill="none" stroke="#a4aa9c" stroke-width="10" stroke-linecap="round"/><circle cx="121" cy="135" r="6" fill="#a4aa9c"/>`,
};

export const cameraArt = (item = 'dino') => frame(art[item] || art.unclear);

export const cameraItems = {
  dino: { label: '霸王龙', english: 'Tyrannosaurus', shortEnglish: 'T-Rex', cardId: 'dinosaur', albumId: 'science-animals', albumTitle: '动物的100个秘密',
    followUp: '霸王龙为什么前爪很短？', followUpAnswer: {
      '0-3': '它主要用大嘴巴咬东西，前爪就显得短短的。',
      '3-6': '它有大大的脑袋和有力的嘴。短前爪能做什么，科学家还在研究呢。',
      '6-9': '霸王龙主要用巨大的头和牙齿捕食。与身体相比，前肢很短，但肌肉很强壮。',
      '9-12': '化石表明霸王龙的头和颌骨适于捕食。短前肢具体有什么作用仍有不同解释，需要更多证据。',
    }, answers: {
    '0-3': '这是一只大恐龙！看看它大大的牙齿。',
    '3-6': '霸王龙有大大的牙齿，还有两只短短的前爪。',
    '6-9': '霸王龙生活在白垩纪末期。它用两条后腿走路，前肢很短。',
    '9-12': '霸王龙是白垩纪末期的肉食恐龙。它的牙齿粗而结实，能咬穿骨头，化石中也发现了它留下的咬痕。',
  } },
  apple: { label: '苹果', english: 'Apple', cardId: 'apple', albumId: 'science-why', albumTitle: '十万个为什么',
    followUp: '切开的苹果为什么会变色？', followUpAnswer: {
      '0-3': '苹果切开后碰到空气，颜色会慢慢变深。',
      '3-6': '切开的苹果遇到空气，就会一点点变成浅棕色。',
      '6-9': '苹果切开后，里面的物质与空气中的氧发生反应，果肉就慢慢变褐。',
      '9-12': '果肉细胞被切破后，多酚氧化酶帮助多酚与氧反应，生成让果肉变褐的物质。',
    }, answers: {
    '0-3': '圆圆的，红红的，是苹果呀。',
    '3-6': '这是红苹果。你见过绿苹果吗？吃之前都要洗一洗。',
    '6-9': '苹果是一种水果，含有水分和膳食纤维。切开能在中间看到种子。',
    '9-12': '切开的苹果接触空气后会变褐色。这是一种酶促氧化反应，滴几滴柠檬汁可以让它慢一点。',
  } },
  dog: { label: '小狗', english: 'Dog', cardId: 'dog', albumId: 'science-animals', albumTitle: '动物的100个秘密',
    followUp: '小狗为什么喜欢闻来闻去？', followUpAnswer: {
      '0-3': '小狗用鼻子认识朋友和周围的东西。',
      '3-6': '小狗闻一闻，就知道谁来过这里，也能找到熟悉的气味。',
      '6-9': '狗的鼻子能分出许多细微的气味，嗅闻帮助它了解同伴和环境。',
      '9-12': '小狗反复吸气，让气味分子到达鼻腔的嗅觉区域，从中分辨食物、动物和周围环境的线索。',
    }, answers: {
    '0-3': '汪汪，是小狗！不认识的小狗，先别摸。',
    '3-6': '小狗会摇尾巴，也会用鼻子闻。想摸不认识的小狗，先请大人帮忙问一问。',
    '6-9': '狗的嗅觉很灵敏，有些狗会经过训练帮忙找人。遇到不熟悉的狗，先问主人再靠近。',
    '9-12': '狗能分辨许多很淡的气味，因此可以接受搜救训练。观察陌生狗时保持距离，尾巴摇动也不一定代表想让人靠近。',
  } },
  book: { label: '图画书', english: 'Picture book', shortEnglish: 'Book', cardId: 'book', albumId: 'stories-sleeping-beauty', albumTitle: '睡美人',
    followUp: '图画书里的图画有什么秘密？', followUpAnswer: {
      '0-3': '找找小动物的表情，它是开心还是困啦？',
      '3-6': '看看角落和人物的表情，图画会悄悄告诉你文字没说的事。',
      '6-9': '留意颜色、眼神和背景里的小物件，它们常常暗示接下来会发生什么。',
      '9-12': '把相邻两页放在一起看，人物位置、画面色调和视角的改变，可能交代了时间或情绪的变化。',
    }, answers: {
    '0-3': '是图画书。翻一页，看看有什么。',
    '3-6': '我们可以边看画边听故事。你猜下一页会发生什么？',
    '6-9': '图画书常用图画和文字一起讲故事。找一找有没有画出来、文字却没提到的线索。',
    '9-12': '图画和文字有时讲的是同一件事的不同角度。试着比较文字里的叙述和画面里的线索，你看到了什么差别？',
  } },
  unclear: { label: '我没看清', english: '', answers: {
    '0-3': '拿稳，再拍一次。',
    '3-6': '把想拍的东西放到中间，拿稳一点。',
    '6-9': '把物体放在画面中间，找个亮一点的地方再拍。',
    '9-12': '让画面里只保留要识别的物体，确认光线够亮、轮廓清楚，再拍一次。',
  } },
};
