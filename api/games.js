
const questions = [
  {
    q: "Amir Temur qachon tug‘ilgan?",
    a: ["1336-yil", "1405-yil", "1220-yil", "1501-yil"],
    correct: 0
  },
  {
    q: "Amir Temur davlatining poytaxti qaysi shahar edi?",
    a: ["Buxoro", "Samarqand", "Xiva", "Toshkent"],
    correct: 1
  },
  {
    q: "Jaloliddin Manguberdi kimlarga qarshi kurashgan?",
    a: ["Arablar", "Rimliklar", "Mo‘g‘ullar", "Yunonlar"],
    correct: 2
  },
  {
    q: "O‘zbekiston mustaqilligi qachon e’lon qilingan?",
    a: ["1990-yil", "1991-yil", "1992-yil", "1993-yil"],
    correct: 1
  },
  {
    q: "Mirzo Ulug‘bek qaysi fan bilan mashhur?",
    a: ["Astronomiya", "Tibbiyot", "Kimyo", "Geografiya"],
    correct: 0
  },
  {
    q: "Zahiriddin Muhammad Bobur qaysi sulolaga asos solgan?",
    a: ["Temuriylar", "Shayboniylar", "Boburiylar", "Ashtarxoniylar"],
    correct: 2
  },
  {
    q: "Jadidchilik harakatining asosiy maqsadi nima edi?",
    a: ["Ma’rifat va ta’limni rivojlantirish", "Savdoni to‘xtatish", "Urush boshlash", "Yangi soliq joriy qilish"],
    correct: 0
  },
  {
    q: "Qadimgi Misr hukmdorlari qanday atalgan?",
    a: ["Xon", "Sulton", "Fir’avn", "Amir"],
    correct: 2
  },
  {
    q: "Buyuk Ipak yo‘li nimani bog‘lagan?",
    a: ["Sharq va G‘arbni", "Faqat Afrikani", "Faqat Amerikani", "Shimol va Janubni"],
    correct: 0
  },
  {
    q: "Al-Xorazmiy qaysi fan rivojiga katta hissa qo‘shgan?",
    a: ["Musiqa", "Algebra", "Adabiyot", "Me’morchilik"],
    correct: 1
  }
];

async function handleGame(chatId, userText, redis) {
  const key = `game:${chatId}`;
  let state = await redis.get(key);

  if (userText === "📝 Test") {
    state = { index: 0, score: 0 };
    await redis.set(key, state);
    return sendQuestion(state, redis, key);
  }

  if (userText === "🔚 Testni tugatish") {
    await redis.del(key);
    return {
      answer: "Test yakunlandi!",
      keyboard: [["🎮 O‘yinlar"]]
    };
  }

  if (!state) return null;

  const question = questions[state.index];
  if (!question) {
    await redis.del(key);
    return null;
  }

  const selected = question.a.indexOf(userText);

  if (selected === -1) return null;

  if (selected === question.correct) {
    state.score++;
  }

  const result = selected === question.correct
    ? "✅ To‘g‘ri javob!"
    : `❌ Noto‘g‘ri. To‘g‘ri javob: ${question.a[question.correct]}`;

  state.index++;

  if (state.index >= questions.length) {
    await redis.del(key);
    return {
      answer: `${result}\n\n🏁 TEST YAKUNLANDI!\n\nNatija: ${state.score}/${questions.length}\n\n${state.score >= 8 ? "Ajoyib natija! 🏆" : "Yana mashq qiling! 💪"}`,
      keyboard: [["📝 Test", "🎮 O‘yinlar"]]
    };
  }

  await redis.set(key, state);

  const next = await sendQuestion(state, redis, key);
  return {
    answer: `${result}\n\n${next.answer}`,
    keyboard: next.keyboard
  };
}

async function sendQuestion(state) {
  const q = questions[state.index];

  return {
    answer: `📝 TARIXIY TEST\n\nSavol ${state.index + 1}/${questions.length}\n\n${q.q}`,
    keyboard: [
      q.a,
      ["🔚 Testni tugatish"]
    ]
  };
}

module.exports = { handleGame };
