


const BANK = {
  "📝 Test": [
    ["Amir Temur qachon tug‘ilgan?", ["1336-yil", "1405-yil", "1220-yil", "1501-yil"], 0],
    ["Temuriylar davlatining poytaxti?", ["Buxoro", "Samarqand", "Xiva", "Toshkent"], 1],
    ["Jaloliddin Manguberdi kimlarga qarshi kurashgan?", ["Arablar", "Rimliklar", "Mo‘g‘ullar", "Yunonlar"], 2],
    ["O‘zbekiston mustaqilligi qachon e’lon qilingan?", ["1990", "1991", "1992", "1993"], 1],
    ["Mirzo Ulug‘bek qaysi fan bilan mashhur?", ["Astronomiya", "Tibbiyot", "Kimyo", "Geografiya"], 0]
  ],
  "🧠 Zakovat": [
    ["Algoritm atamasi qaysi olim nomi bilan bog‘liq?", ["Al-Xorazmiy", "Beruniy", "Ibn Sino", "Farg‘oniy"], 0],
    ["Qadimgi demokratiya markazi qaysi shahar?", ["Sparta", "Afina", "Rim", "Bobil"], 1],
    ["Quyoshga eng yaqin sayyora?", ["Venera", "Mars", "Merkuriy", "Yupiter"], 2],
    ["Qog‘oz ilk bor qaysi mamlakatda ixtiro qilingan?", ["Misr", "Xitoy", "Hindiston", "Yunoniston"], 1],
    ["Dunyodagi eng katta okean?", ["Atlantika", "Hind", "Shimoliy Muz", "Tinch"], 3]
  ],
  "🔗 Moslashtirish": [
    ["Amir Temur — qaysi davlat asoschisi?", ["Temuriylar", "Boburiylar", "Shayboniylar", "Qoraxoniylar"], 0],
    ["Mirzo Ulug‘bek — qaysi shahar bilan bog‘liq?", ["Xiva", "Samarqand", "Qo‘qon", "Termiz"], 1],
    ["Zahiriddin Bobur — qaysi sulola asoschisi?", ["Ashtarxoniylar", "Mang‘itlar", "Boburiylar", "Saljuqiylar"], 2],
    ["Jadidlarning asosiy maqsadi nima edi?", ["Ma’rifat", "Bosqinchilik", "Savdoni to‘xtatish", "Soliq oshirish"], 0],
    ["Al-Xorazmiy qaysi fan rivojiga hissa qo‘shgan?", ["Musiqa", "Algebra", "Me’morchilik", "Adabiyot"], 1]
  ],
  "🔍 Kimligini top": [
    ["Samarqandda rasadxona qurdirganman. Men kimman?", ["Amir Temur", "Ulug‘bek", "Bobur", "Beruniy"], 1],
    ["Hindistonda Boburiylar davlatiga asos solganman. Kimman?", ["Bobur", "Akbar", "Humoyun", "Shoh Jahon"], 0],
    ["Mo‘g‘ullarga qarshi kurashgan Xorazmshoh shahzodasiman. Kimman?", ["Jaloliddin Manguberdi", "Alp Arslon", "Mahmud G‘aznaviy", "To‘xtamish"], 0],
    ["“Tib qonunlari” asarini yozganman. Kimman?", ["Beruniy", "Ibn Sino", "Farg‘oniy", "Navoiy"], 1],
    ["“Xamsa” asarini yaratganman. Kimman?", ["Bobur", "Navoiy", "Ulug‘bek", "Mashrab"], 1]
  ],
  "🗺 Xarita": [
    ["O‘zbekiston qaysi davlat bilan shimolda chegaradosh?", ["Afg‘oniston", "Qozog‘iston", "Eron", "Xitoy"], 1],
    ["Amir Temur davlatining poytaxti?", ["Samarqand", "Buxoro", "Toshkent", "Xiva"], 0],
    ["Qadimgi Misr qaysi daryo bo‘yida rivojlangan?", ["Dajla", "Frot", "Nil", "Amudaryo"], 2],
    ["Hindiston qaysi qit’ada joylashgan?", ["Afrika", "Osiyo", "Yevropa", "Avstraliya"], 1],
    ["Xorazmning tarixiy markazlaridan biri?", ["Xiva", "Rim", "Afina", "Parij"], 0]
  ],
  "⚡ Tezkor savol": [
    ["O‘zbekiston poytaxti?", ["Samarqand", "Toshkent", "Buxoro", "Andijon"], 1],
    ["Ikkinchi jahon urushi qaysi yilda tugagan?", ["1941", "1943", "1945", "1950"], 2],
    ["Buyuk Ipak yo‘li nimani bog‘lagan?", ["Sharq va G‘arb", "Shimol va Janub", "Faqat Afrikani", "Faqat Amerikani"], 0],
    ["Qadimgi Misr hukmdori qanday atalgan?", ["Xon", "Fir’avn", "Amir", "Bek"], 1],
    ["Birinchi sun’iy Yer yo‘ldoshi qachon uchirilgan?", ["1957", "1961", "1969", "1975"], 0]
  ],
  "🧩 Mantiqiy boshqotirma": [
    ["Bir asr necha yil?", ["10", "50", "100", "1000"], 2],
    ["Uchta olma bor. Ikkitasini oldingiz. Sizda nechta olma bor?", ["1", "2", "3", "5"], 1],
    ["Haftada necha kun bor?", ["5", "6", "7", "8"], 2],
    ["Qaysi oyda 28 kun bor?", ["Faqat fevral", "Faqat yanvar", "Barcha oylarda", "Faqat mart"], 2],
    ["Ikki ota va ikki o‘g‘il uchta olmani bittadan yedi. Ular nechta kishi?", ["2", "3", "4", "5"], 1]
  ]
};

const LEVELS = {
  "🟢 Oson": 2,
  "🟡 O‘rta": 4,
  "🔴 Qiyin": 5
};

const STOP = "🔚 O‘yinni tugatish";
const GAME_MENU = [
  ["📝 Test", "🧠 Zakovat"],
  ["🔗 Moslashtirish", "🔍 Kimligini top"],
  ["🗺 Xarita", "⚡ Tezkor savol"],
  ["🧩 Mantiqiy boshqotirma"],
  ["⬅️ Bosh menyu"]
];

function parseState(value) {
  if (!value) return null;
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }
  return value;
}

async function saveState(redis, key, state) {
  await redis.set(key, JSON.stringify(state));
}

function result(answer, keyboard) {
  return { answer, keyboard: [...keyboard, [STOP]] };
}

function questionMessage(state, feedback = "") {
  const q = state.questions[state.index];

  return result(
    `${feedback ? feedback + "\n\n" : ""}` +
    `🎮 ${state.type}\n\n${state.level}\n` +
    `Savol ${state.index + 1}/${state.questions.length}\n\n${q[0]}`,
    [q[1]]
  );
}

async function handleGame(chatId, userText, redis) {
  if (!redis || typeof redis.get !== "function") {
    throw new Error("Redis bilan ulanish mavjud emas.");
  }

  const key = `game:${chatId}`;
  let state = parseState(await redis.get(key));

  if (userText === "🎮 O‘yinlar") {
    await redis.del(key);
    return {
      answer: "🎮 ARABBOY AI — O‘YINLAR\n\nO‘yin turini tanlang:",
      keyboard: GAME_MENU
    };
  }

  if (userText === STOP) {
    await redis.del(key);
    return {
      answer: "🛑 O‘yin yakunlandi!\n\nYana o‘ynash uchun o‘yin turini tanlang.",
      keyboard: GAME_MENU
    };
  }

  if (BANK[userText]) {
    state = {
      type: userText,
      stage: "level",
      score: 0
    };

    await saveState(redis, key, state);

    return {
      answer: `🎮 ${userText}\n\nQiyinlik darajasini tanlang:`,
      keyboard: [
        ["🟢 Oson", "🟡 O‘rta"],
        ["🔴 Qiyin"],
        [STOP]
      ]
    };
  }

  if (!state) return null;

  if (state.stage === "level") {
    if (!LEVELS[userText]) {
      return {
        answer: "Iltimos, qiyinlik darajasini tanlang:",
        keyboard: [
          ["🟢 Oson", "🟡 O‘rta"],
          ["🔴 Qiyin"],
          [STOP]
        ]
      };
    }

    state.level = userText;
    state.questions = BANK[state.type].slice(0, LEVELS[userText]);
    state.index = 0;
    state.score = 0;
    state.stage = "playing";

    await saveState(redis, key, state);
    return questionMessage(state);
  }

  if (
    state.stage !== "playing" ||
    !Array.isArray(state.questions) ||
    !state.questions[state.index]
  ) {
    await redis.del(key);
    return {
      answer: "O‘yin holati tiklandi. Iltimos, qaytadan boshlang.",
      keyboard: GAME_MENU
    };
  }

  const q = state.questions[state.index];
  const selected = q[1].indexOf(userText);

  if (selected === -1) {
    return {
      answer: "Javob variantlaridan birini tanlang:",
      keyboard: [q[1], [STOP]]
    };
  }

  const correct = selected === q[2];
  if (correct) state.score++;

  const feedback = correct
    ? "✅ To‘g‘ri javob!"
    : `❌ Noto‘g‘ri javob.\nTo‘g‘ri javob: ${q[1][q[2]]}`;

  state.index++;

  if (state.index >= state.questions.length) {
    await redis.del(key);

    return {
      answer:
        `${feedback}\n\n🏁 O‘YIN YAKUNLANDI!\n\n` +
        `🎯 O‘yin: ${state.type}\n` +
        `📊 Daraja: ${state.level}\n` +
        `🏆 Natija: ${state.score}/${state.questions.length}\n\n` +
        (state.score === state.questions.length
          ? "🥇 Ajoyib! Barcha savollarga to‘g‘ri javob berdingiz!"
          : "💪 Yaxshi harakat! Yana urinib ko‘ring."),
      keyboard: GAME_MENU
    };
  }

  await saveState(redis, key, state);
  return questionMessage(state, feedback);
}

module.exports = { handleGame };
