

const BANK = {
  '📝 Test': [
    ['Amir Temur qachon tug‘ilgan?', ['1336-yil', '1405-yil', '1220-yil', '1501-yil'], 0],
    ['Temuriylar davlatining poytaxti?', ['Buxoro', 'Samarqand', 'Xiva', 'Toshkent'], 1],
    ['Jaloliddin Manguberdi kimlarga qarshi kurashgan?', ['Arablar', 'Rimliklar', 'Mo‘g‘ullar', 'Yunonlar'], 2],
    ['O‘zbekiston mustaqilligi qachon e’lon qilingan?', ['1990', '1991', '1992', '1993'], 1],
    ['Mirzo Ulug‘bek qaysi fan bilan mashhur?', ['Astronomiya', 'Tibbiyot', 'Kimyo', 'Geografiya'], 0]
  ],

  '🧠 Zakovat': [
    ['Qaysi olim algoritm tushunchasiga nom bergan?', ['Al-Xorazmiy', 'Beruniy', 'Ibn Sino', 'Farg‘oniy'], 0],
    ['Qaysi davlat qadimgi demokratiya markazi bo‘lgan?', ['Sparta', 'Afina', 'Rim', 'Bobil'], 1],
    ['Qaysi sayyora Quyoshga eng yaqin?', ['Venera', 'Mars', 'Merkuriy', 'Yupiter'], 2],
    ['Qog‘oz ilk bor qaysi mamlakatda ixtiro qilingan?', ['Misr', 'Xitoy', 'Hindiston', 'Yunoniston'], 1],
    ['Dunyodagi eng katta okean qaysi?', ['Atlantika', 'Hind', 'Shimoliy Muz', 'Tinch'], 3]
  ],

  '🔗 Moslashtirish': [
    ['Amir Temur — qaysi davlat asoschisi?', ['Temuriylar', 'Boburiylar', 'Shayboniylar', 'Qoraxoniylar'], 0],
    ['Mirzo Ulug‘bek — qaysi shahar bilan bog‘liq?', ['Xiva', 'Samarqand', 'Qo‘qon', 'Termiz'], 1],
    ['Zahiriddin Bobur — qaysi sulola asoschisi?', ['Ashtarxoniylar', 'Mang‘itlar', 'Boburiylar', 'Saljuqiylar'], 2],
    ['Jadidlar — asosiy maqsadi nima?', ['Ma’rifat', 'Bosqinchilik', 'Savdoni to‘xtatish', 'Soliq oshirish'], 0],
    ['Al-Xorazmiy — qaysi fan?', ['Musiqa', 'Algebra', 'Me’morchilik', 'Adabiyot'], 1]
  ],

  '🔍 Kimligini top': [
    ['Men Samarqandda rasadxona qurdim. Men kimman?', ['Amir Temur', 'Ulug‘bek', 'Bobur', 'Beruniy'], 1],
    ['Men Hindistonda Boburiylar davlatiga asos soldim. Kimman?', ['Bobur', 'Akbar', 'Humoyun', 'Shoh Jahon'], 0],
    ['Men mo‘g‘ullarga qarshi kurashgan Xorazmshoh shahzodasiman. Kimman?', ['Jaloliddin Manguberdi', 'Alp Arslon', 'Mahmud G‘aznaviy', 'To‘xtamish'], 0],
    ['Men “Qonun” asarini yozgan buyuk tabibman. Kimman?', ['Beruniy', 'Ibn Sino', 'Farg‘oniy', 'Navoiy'], 1],
    ['Men “Xamsa” asarini yaratganman. Kimman?', ['Bobur', 'Navoiy', 'Ulug‘bek', 'Mashrab'], 1]
  ],

  '🗺 Xarita': [
    ['O‘zbekiston qaysi davlat bilan shimolda chegaradosh?', ['Afg‘oniston', 'Qozog‘iston', 'Eron', 'Xitoy'], 1],
    ['Amir Temur davlatining poytaxti qaysi shahar edi?', ['Samarqand', 'Buxoro', 'Toshkent', 'Xiva'], 0],
    ['Qadimgi Misr qaysi daryo bo‘yida rivojlangan?', ['Dajla', 'Frot', 'Nil', 'Amudaryo'], 2],
    ['Hindiston qaysi qit’ada joylashgan?', ['Afrika', 'Osiyo', 'Yevropa', 'Avstraliya'], 1],
    ['Xorazmning tarixiy markazlaridan biri qaysi?', ['Xiva', 'Rim', 'Afina', 'Parij'], 0]
  ],

  '⚡ Tezkor savol': [
    ['O‘zbekiston poytaxti?', ['Samarqand', 'Toshkent', 'Buxoro', 'Andijon'], 1],
    ['Ikkinchi jahon urushi qaysi yilda tugagan?', ['1941', '1943', '1945', '1950'], 2],
    ['Buyuk Ipak yo‘li nimani bog‘lagan?', ['Sharq va G‘arb', 'Shimol va Janub', 'Faqat Afrikani', 'Faqat Amerikani'], 0],
    ['Qadimgi Misr hukmdori qanday atalgan?', ['Xon', 'Fir’avn', 'Amir', 'Bek'], 1],
    ['Birinchi sun’iy Yer yo‘ldoshi qaysi yilda uchirilgan?', ['1957', '1961', '1969', '1975'], 0]
  ],

  '🧩 Mantiqiy boshqotirma': [
    ['Bir asr necha yil?', ['10', '50', '100', '1000'], 2],
    ['Uchta olma bor. Ikkitasini oldingiz. Sizda nechta olma bor?', ['1', '2', '3', '5'], 1],
    ['Haftada necha kun bor?', ['5', '6', '7', '8'], 2],
    ['Qaysi oyda 28 kun bor?', ['Faqat fevral', 'Faqat yanvar', 'Barcha oylarda', 'Faqat mart'], 2],
    ['Ikki ota va ikki o‘g‘il uchta olmani bittadan yedi. Qanday?', ['Imkonsiz', 'Ular uch kishi edi', 'To‘rt kishi edi', 'Besh kishi edi'], 1]
  ]
};

const LEVELS = {
  '🟢 Oson': 2,
  '🟡 O‘rta': 4,
  '🔴 Qiyin': 5
};

const STOP = '🔚 O‘yinni tugatish';

function questionMessage(state, result = '') {
  const q = state.questions[state.index];

  return {
    answer: `${result ? result + '\n\n' : ''}🎮 ${state.type}\n\n${state.level}\nSavol ${state.index + 1}/${state.questions.length}\n\n${q[0]}`,
    keyboard: [
      q[1],
      [STOP]
    ]
  };
}

async function handleGame(chatId, userText, redis) {
  const key = `game:${chatId}`;
  let state = await redis.get(key);

  if (userText === STOP) {
    await redis.del(key);
    return {
      answer: '🛑 O‘yin yakunlandi!',
      keyboard: [['🎮 O‘yinlar', '⬅️ Bosh menyu']]
    };
  }

  if (BANK[userText]) {
    state = {
      type: userText,
      stage: 'level',
      score: 0
    };

    await redis.set(key, state);

    return {
      answer: `🎮 ${userText}\n\nQiyinlik darajasini tanlang:`,
      keyboard: [
        ['🟢 Oson', '🟡 O‘rta'],
        ['🔴 Qiyin'],
        ['🔚 O‘yinni tugatish']
      ]
    };
  }

  if (!state) return null;

  if (state.stage === 'level') {
    if (!LEVELS[userText]) {
      return {
        answer: 'Iltimos, qiyinlik darajasini tanlang.',
        keyboard: [
          ['🟢 Oson', '🟡 O‘rta'],
          ['🔴 Qiyin'],
          ['🔚 O‘yinni tugatish']
        ]
      };
    }

    state.level = userText;
    state.questions = BANK[state.type].slice(0, LEVELS[userText]);
    state.index = 0;
    state.score = 0;
    state.stage = 'playing';

    await redis.set(key, state);
    return questionMessage(state);
  }

  const q = state.questions[state.index];
  const selected = q[1].indexOf(userText);

  if (selected === -1) {
    return {
      answer: 'Javob variantlaridan birini tanlang.',
      keyboard: [q[1], [STOP]]
    };
  }

  const correct = selected === q[2];

  if (correct) state.score++;

  const result = correct
    ? '✅ To‘g‘ri javob!'
    : `❌ Noto‘g‘ri! To‘g‘ri javob: ${q[1][q[2]]}`;

  state.index++;

  if (state.index >= state.questions.length) {
    await redis.del(key);

    return {
      answer: `${result}\n\n🏁 O‘YIN TUGADI!\n\n🎯 O‘yin: ${state.type}\n🏆 Natija: ${state.score}/${state.questions.length}\n\n${state.score === state.questions.length ? 'Ajoyib! Mukammal natija! 🥇' : 'Yana urinib ko‘ring! 💪'}`,
      keyboard: [
        ['📝 Test', '🧠 Zakovat'],
        ['🔗 Moslashtirish', '🔍 Kimligini top'],
        ['🗺 Xarita', '⚡ Tezkor savol'],
        ['🧩 Mantiqiy boshqotirma'],
        ['⬅️ Bosh menyu']
      ]
    };
  }

  await redis.set(key, state);
  return questionMessage(state, result);
}

module.exports = { handleGame };
