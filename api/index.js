



const { Redis } = require("@upstash/redis");
const { getLesson7, formatLesson7 } = require("./lessons7");
const { handleGame } = require("./games");

const {
  setNickname,
  addPoints,
  getProfile,
  getRanking,
  getUserPosition
} = require("./ranking");

const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
});

const BOT_TOKEN = process.env.BOT_TOKEN;
const API = `https://api.telegram.org/bot${BOT_TOKEN}`;
const MINI_APP_URL = "https://arabboy-ai.vercel.app/app.html";

const TOPICS = {
  "7-sinf": [
    "Ajdodlarimizning ma’naviy qadriyatlari",
    "IV–VII asrlarda Xorazm",
    "Xioniylar va kidariylar",
    "Eftaliylar davlati",
    "Turk xoqonligi",
    "G‘arbiy Turk xoqonligi",
    "Mahalliy hokimliklar",
    "Turon xalqlarining harbiy san’ati",
    "Turon xalqlarining madaniy hayoti",
    "Arab xalifaligi va Movarounnahr",
    "Qarluqlar va o‘g‘uzlar",
    "Somoniylar davlati",
    "Somoniylar davrida iqtisodiy hayot",
    "G‘aznaviylar davlati",
    "Qoraxoniylar davlati",
    "Saljuqiylar davlati",
    "Xorazmshohlar davlati",
    "O‘zbek xalqining shakllanishi",
    "Islom dinining yoyilishi",
    "IX–XII asrlarda ilm-fan",
    "Muhammad al-Xorazmiy",
    "Ahmad Farg‘oniy",
    "Abu Nasr Forobiy",
    "Abu Rayhon Beruniy",
    "Abu Ali ibn Sino"
  ],

  "8-sinf": [
    "XIII asr boshlarida Xorazm",
    "Xorazm va Mo‘g‘ullar munosabati",
    "Muhammad Xorazmshoh va mamlakat mudofaasi",
    "Jaloliddin Manguberdi",
    "Jaloliddin Manguberdi davlatni tiklash yo‘lida",
    "Chig‘atoy ulusining tashkil topishi",
    "Chig‘atoy ulusida ijtimoiy-iqtisodiy hayot",
    "XIII–XIV asrlarda ilm-fan",
    "XIV asr o‘rtalarida Turon",
    "Amir Temur — Movarounnahr hukmdori",
    "Amir Temur markazlashgan davlat tuzishi",
    "Amir Temur davlat chegaralari",
    "Amir Temurning tashqi siyosati",
    "Amir Temur qo‘shini",
    "Amir Temur davlat boshqaruvi",
    "Amir Temurning jahon tarixidagi o‘rni",
    "Temuriylar davrida bunyodkorlik",
    "Temuriylar davrida Movarounnahr va Xuroson",
    "Mirzo Ulug‘bek",
    "Sulton Husayn Boyqaro",
    "Temuriylar davrida iqtisodiy munosabatlar",
    "Ikkinchi Renessans asoschilari",
    "Temuriylar me’morchiligi",
    "Xattotlik va miniatyura",
    "Temuriylar hunarmandchiligi",
    "Alisher Navoiy"
  ],

  "9-sinf": [
    "Qipchoq dashti va Movarounnahr",
    "Shayboniylar hukmronligining o‘rnatilishi",
    "Shayboniylar davlat boshqaruvi",
    "Shayboniylar davrida ijtimoiy-iqtisodiy hayot",
    "Shayboniylar davrida savdo",
    "Shayboniylar davrida madaniyat",
    "Shayboniylar me’morchiligi",
    "Shayboniylarning tashqi siyosati",
    "Ashtarxoniylar hukmronligi",
    "Ashtarxoniylar boshqaruvi va tashqi siyosati",
    "Ashtarxoniylar davrida iqtisodiy hayot",
    "Ashtarxoniylar davrida ta’lim va me’morchilik",
    "Mang‘itlar boshqaruvi",
    "Mang‘itlar davrida iqtisodiy hayot",
    "Mang‘itlar davrida madaniyat",
    "Xiva xonligining tashkil topishi",
    "Xiva xonligining tashqi siyosati",
    "Qo‘ng‘irotlar davrida Xiva",
    "Xiva me’morchiligi",
    "Qoraqalpoqlar tarixi",
    "Qoraqalpoqlarning qo‘shni xalqlar bilan aloqalari",
    "Qoraqalpoqlarning turmush tarzi",
    "Qoraqalpoqlarning madaniyati",
    "Qoraqalpoqlarning milliy kiyimlari",
    "Qo‘qon xonligida Minglar sulolasi",
    "Qo‘qon xonligida davlat boshqaruvi",
    "Qo‘qon xonligida iqtisodiy hayot",
    "Qo‘qon xonligida kiyinish madaniyati",
    "Qo‘qon xonligida savdo va soliq",
    "Qo‘qon xonligida ta’lim va madaniyat",
    "Qo‘qon adabiy muhiti",
    "Qo‘qon xonligining tashqi siyosati",
    "O‘zbek davlatlarining harbiy salohiyati",
    "Uch xonlikka bo‘linish va uning oqibatlari",
    "O‘zbek davlatlari tarixiga oid manbalar"
  ],

  "10-sinf": [
    "Rossiya imperiyasining O‘rta Osiyoni bosib olishi",
    "Turkiston general-gubernatorligi",
    "Buxoro va Xivaning Rossiya protektoratiga aylanishi",
    "Turkistonda mustamlaka boshqaruvi",
    "Milliy ozodlik harakatlari",
    "Birinchi jahon urushi va Turkiston",
    "1916-yilgi qo‘zg‘olon",
    "Buxoro amirligi XIX asr oxiri – XX asr boshida",
    "Xiva xonligi XIX asr oxiri – XX asr boshida",
    "Qoraqalpoq madaniyati",
    "Jadidchilik harakati",
    "Jadid namoyandalari",
    "Turkistonda ilm-fan va madaniyat",
    "1917-yilgi siyosiy voqealar",
    "Yosh buxoroliklar harakati",
    "Xiva xonligining tugatilishi",
    "Turkiston muxtoriyati",
    "Sovet hokimiyatining o‘rnatilishi",
    "Qurolli qarshilik harakati",
    "O‘rta Osiyoda milliy-hududiy chegaralanish",
    "O‘zbekiston SSR tashkil topishi",
    "Sovet islohotlari va sanoatlashtirish",
    "Sovet madaniy siyosati",
    "Qatag‘on siyosati",
    "O‘zbekiston Ikkinchi jahon urushi yillarida",
    "O‘zbekistonlik jangchilarning jasorati",
    "General Sobir Rahimov",
    "Urush yillarida ilm-fan va madaniyat",
    "Urushdan keyingi iqtisodiyot",
    "O‘zbekiston 1980–1990-yillarda",
    "Sharof Rashidov",
    "Mustaqillik sari intilishning kuchayishi"
  ]
};

const MAIN_MENU = {
  keyboard: [
    [{
      text: "🚀 ARABBOY AI Mini App",
      web_app: { url: MINI_APP_URL }
    }],
    ["🇺🇿 O‘zbekiston tarixi"],
    ["🗺 Tarixiy atlas", "🎮 O‘yinlar"],
    ["📅 Muhim sanalar", "👤 Tarixiy shaxslar"],
    ["🏆 Reyting", "👤 Mening profilim"],
    ["🏷 Taxallus tanlash"],
    ["ℹ️ Yordam"]
  ],
  resize_keyboard: true
};

function gradeMenu() {
  return {
    keyboard: [
      ["7-sinf", "8-sinf"],
      ["9-sinf", "10-sinf"],
      ["⬅️ Bosh menyu"]
    ],
    resize_keyboard: true
  };
}

function topicMenu(grade) {
  const topics = TOPICS[grade] || [];
  const keyboard = topics.map(topic => [topic]);

  keyboard.push(["⬅️ Sinflar ro‘yxati"]);
  keyboard.push(["🏠 Bosh menyu"]);

  return {
    keyboard,
    resize_keyboard: true
  };
}

// TELEGRAM XABAR YUBORISH
async function send(chatId, text, replyMarkup) {
  const body = {
    chat_id: chatId,
    text: String(text),
    disable_web_page_preview: true
  };

  if (replyMarkup) body.reply_markup = replyMarkup;

  const response = await fetch(`${API}/sendMessage`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await response.json();

  if (!data.ok) {
    console.error("Telegram xatosi:", data);
  }

  return data;
}

// TYPING HOLATINI YANGILASH
function startTyping(chatId) {
  let stopped = false;
  let timer = null;

  const sendTyping = async () => {
    if (stopped) return;

    try {
      await fetch(`${API}/sendChatAction`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: chatId,
          action: "typing"
        })
      });
    } catch (error) {
      console.error("Typing xatosi:", error.message);
    }
  };

  sendTyping();

  timer = setInterval(sendTyping, 4000);

  return () => {
    stopped = true;
    if (timer) clearInterval(timer);
  };
}

async function withTyping(chatId, callback) {
  const stopTyping = startTyping(chatId);

  try {
    return await callback();
  } finally {
    stopTyping();
  }
}

async function sendLongText(chatId, text) {
  const limit = 3500;
  let remaining = String(text);

  while (remaining.length > limit) {
    let cut = remaining.lastIndexOf("\n", limit);

    if (cut < 1000) cut = limit;

    await send(chatId, remaining.slice(0, cut));
    remaining = remaining.slice(cut).trim();
  }

  if (remaining) await send(chatId, remaining);
}

// SINFNI SAQLASH
async function saveGrade(chatId, grade) {
  await redis.set(`arabboy_grade:${chatId}`, grade);
}

async function getGrade(chatId) {
  return await redis.get(`arabboy_grade:${chatId}`);
}

// TAXALLUS
async function askNickname(chatId) {
  await redis.set(`arabboy_waiting_nickname:${chatId}`, "1");

  await send(
    chatId,
    "🏷 O‘zingizga taxallus tanlang!\n\n" +
    "Masalan: Amirbek_07, Tarixchi, Temuriy\n\n" +
    "Talablar:\n" +
    "• Kamida 3 ta belgi\n" +
    "• Lotin harflari, raqamlar va _ belgisi\n" +
    "• Maksimal 20 ta belgi\n\n" +
    "Taxallusingizni yuboring:"
  );
}

async function showProfile(chatId) {
  const profile = await getProfile(chatId);

  if (!profile || !profile.nickname) {
    await send(
      chatId,
      "👤 Profilingiz hali yaratilmagan.\n\nAvval taxallus tanlang:",
      MAIN_MENU
    );

    await askNickname(chatId);
    return;
  }

  const position = await getUserPosition(chatId);

  await send(
    chatId,
    `👤 SHAXSIY PROFIL\n\n` +
    `🏷 Taxallus: ${profile.nickname}\n` +
    `⭐ Ballar: ${profile.points || 0}\n` +
    `📝 Testlar: ${profile.tests || 0}\n` +
    `✅ To‘g‘ri javoblar: ${profile.correct || 0}\n` +
    `🏆 Reytingdagi o‘rin: ${position || "—"}`,
    MAIN_MENU
  );
}

async function showRanking(chatId) {
  const ranking = await getRanking();

  if (!ranking.length) {
    await send(
      chatId,
      "🏆 Reyting hozircha bo‘sh.\n\nTest ishlang va birinchi bo‘lib ball to‘plang!",
      MAIN_MENU
    );
    return;
  }

  let result = "🏆 ARABBOY AI — TOP 10\n\n";
  const medals = ["🥇", "🥈", "🥉"];

  ranking.forEach((user, index) => {
    const medal = medals[index] || `${index + 1}.`;
    result += `${medal} ${user.nickname || "O‘quvchi"} — ${user.points || 0} ball\n`;
  });

  const profile = await getProfile(chatId);

  if (profile) {
    const position = await getUserPosition(chatId);
    result += `\n👤 Sizning o‘rningiz: ${position || "—"}\n`;
    result += `⭐ Sizning ballingiz: ${profile.points || 0}`;
  }

  await send(chatId, result, MAIN_MENU);
}

// TEST BOSHLASH
async function startQuiz(chatId, lesson) {
  if (!lesson.tests || !lesson.tests.length) {
    await send(chatId, "⚠️ Bu mavzu uchun test savollari topilmadi.", MAIN_MENU);
    return;
  }

  await redis.set(`lesson7quiz:${chatId}`, {
    title: lesson.title,
    questions: lesson.tests,
    index: 0,
    score: 0
  });

  await send(
    chatId,
    `📝 ${lesson.title}\n\nTest boshlandi!\n${lesson.tests.length} ta savolga javob bering.\n\n⭐ Har bir to‘g‘ri javob: 10 ball`
  );

  await showQuestion(chatId);
}

async function showQuestion(chatId) {
  const quiz = await redis.get(`lesson7quiz:${chatId}`);

  if (!quiz) {
    await send(chatId, "Avval darsni tanlang.", MAIN_MENU);
    return;
  }

  if (quiz.index >= quiz.questions.length) {
    const total = quiz.questions.length;
    const score = quiz.score;
    const percent = Math.round(score / total * 100);

    await redis.del(`lesson7quiz:${chatId}`);

    const bonus = 20;
    await addPoints(chatId, bonus, 0, 1);

    await send(
      chatId,
      `🏁 TEST YAKUNLANDI!\n\n` +
      `📚 Mavzu: ${quiz.title}\n` +
      `✅ To‘g‘ri javoblar: ${score}/${total}\n` +
      `📊 Natija: ${percent}%\n` +
      `⭐ Test yakuni bonusi: +${bonus} ball\n\n` +
      `Jami to‘plangan ballaringiz profilingizda saqlanadi!\n\nBarakalla!`,
      MAIN_MENU
    );

    return;
  }

  const question = quiz.questions[quiz.index];
  const buttons = question.a.map(answer => [answer]);

  buttons.push(["🏠 Bosh menyu"]);

  await send(
    chatId,
    `❓ ${quiz.index + 1}/${quiz.questions.length}\n\n${question.q}`,
    {
      keyboard: buttons,
      resize_keyboard: true
    }
  );
}

async function answerQuiz(chatId, answer) {
  const quiz = await redis.get(`lesson7quiz:${chatId}`);

  if (!quiz) return false;

  const question = quiz.questions[quiz.index];

  if (!question) return false;

  const selected = question.a.indexOf(answer);

  if (selected === -1) {
    await send(chatId, "Iltimos, javob variantlaridan birini tanlang.");
    return true;
  }

  if (selected === question.c) {
    quiz.score += 1;
    await addPoints(chatId, 10, 1, 0);
    await send(chatId, "✅ To‘g‘ri javob! +10 ball");
  } else {
    await send(
      chatId,
      `❌ Noto‘g‘ri javob.\n\nTo‘g‘ri javob: ${question.a[question.c]}`
    );
  }

  quiz.index += 1;

  await redis.set(`lesson7quiz:${chatId}`, quiz);
  await showQuestion(chatId);

  return true;
}

// DARSNI OCHISH
async function openLesson(chatId, title) {
  const grade = await getGrade(chatId);

  if (!grade || !TOPICS[grade]) {
    await send(chatId, "Avval sinfni tanlang.", gradeMenu());
    return;
  }

  if (!TOPICS[grade].includes(title)) {
    await send(chatId, "Bunday mavzu topilmadi.", topicMenu(grade));
    return;
  }

  await send(
    chatId,
    `⏳ ${title}\n\nDars tayyorlanmoqda. Iltimos, kuting...`
  );

  try {
    await withTyping(chatId, async () => {
      const lesson = await getLesson7(title, grade, redis);

      await sendLongText(chatId, formatLesson7(lesson));

      await redis.set(`arabboy_current_lesson:${chatId}`, title);

      await send(
        chatId,
        "Test ishlash uchun quyidagi tugmani bosing:",
        {
          keyboard: [
            ["📝 Testni boshlash"],
            ["📚 Boshqa mavzu"],
            ["🏠 Bosh menyu"]
          ],
          resize_keyboard: true
        }
      );
    });

  } catch (error) {
    console.error("Dars xatosi:", error);

    await send(
      chatId,
      `⚠️ Darsni tayyorlashda xatolik yuz berdi.\n\nSabab: ${error.message}\n\nBirozdan keyin qayta urinib ko‘ring.`,
      topicMenu(grade)
    );
  }
}

// MINI APP MA'LUMOTLARI
async function onWebAppData(message) {
  const chatId = message.chat.id;

  try {
    const rawData = message.web_app_data?.data;

    if (!rawData) {
      await send(chatId, "⚠️ Mini App ma’lumoti bo‘sh.", MAIN_MENU);
      return;
    }

    const data = JSON.parse(rawData);
    const grade = data.grade;
    const title = data.title;

    if (!TOPICS[grade] || !TOPICS[grade].includes(title)) {
      await send(chatId, "⚠️ Sinf yoki mavzu noto‘g‘ri tanlangan.", MAIN_MENU);
      return;
    }

    await saveGrade(chatId, grade);

    if (data.action === "open_lesson") {
      await openLesson(chatId, title);
      return;
    }

    if (data.action === "start_test") {
      await redis.set(`arabboy_current_lesson:${chatId}`, title);

      await withTyping(chatId, async () => {
        try {
          const lesson = await getLesson7(title, grade, redis);
          await startQuiz(chatId, lesson);
        } catch (error) {
          console.error("Mini App test xatosi:", error);

          await send(
            chatId,
            `⚠️ Testni tayyorlashda xatolik.\n\nSabab: ${error.message}`,
            MAIN_MENU
          );
        }
      });

      return;
    }

    await send(chatId, "Mini App buyrug‘i tanilmadi.", MAIN_MENU);

  } catch (error) {
    console.error("Mini App ma'lumot xatosi:", error);

    await send(
      chatId,
      "⚠️ Mini App ma’lumotini qayta ishlashda xatolik yuz berdi.",
      MAIN_MENU
    );
  }
}

// TELEGRAM XABARLARI
async function onMessage(message) {
  if (!message || !message.chat || !message.text) return;

  const chatId = message.chat.id;
  const text = message.text.trim();

  const waitingNickname = await redis.get(
    `arabboy_waiting_nickname:${chatId}`
  );

  if (waitingNickname) {
    const result = await setNickname(chatId, text);

    if (!result.ok) {
      await send(
        chatId,
        `⚠️ ${result.message}\n\nBoshqa taxallus yuboring:`
      );
      return;
    }

    await redis.del(`arabboy_waiting_nickname:${chatId}`);

    await send(
      chatId,
      `🎉 Taxallusingiz saqlandi!\n\n🏷 ${result.nickname}\n\nEndi testlarda ball to‘plashingiz mumkin!`,
      MAIN_MENU
    );

    return;
  }

  if (
    text === "/start" ||
    text === "🏠 Bosh menyu" ||
    text === "⬅️ Bosh menyu"
  ) {
    await redis.del(`lesson7quiz:${chatId}`);

    await send(
      chatId,
      "🚀 ARABBOY AI tarix botiga xush kelibsiz!\n\n" +
      "🇺🇿 O‘zbekiston tarixi bo‘yicha 7–10-sinflar darslari, tarixiy sanalar, shaxslar va testlar.\n\n" +
      "🏆 Testlarda qatnashing, ball to‘plang va reytingda yuqoriga ko‘tariling!\n\n" +
      "Mini App orqali barcha bo‘limlardan foydalanishingiz mumkin!",
      MAIN_MENU
    );

    return;
  }

  if (text === "🏷 Taxallus tanlash") {
    await askNickname(chatId);
    return;
  }

  if (text === "🏆 Reyting") {
    await showRanking(chatId);
    return;
  }

  if (text === "👤 Mening profilim") {
    await showProfile(chatId);
    return;
  }

  // TEST JAVOBLARI
  const answered = await answerQuiz(chatId, text);
  if (answered) return;

  if (text === "🇺🇿 O‘zbekiston tarixi") {
    await send(chatId, "📚 Sinfni tanlang:", gradeMenu());
    return;
  }

  if (TOPICS[text]) {
    await saveGrade(chatId, text);

    await send(
      chatId,
      `📚 ${text}\n\nO‘rganmoqchi bo‘lgan mavzuni tanlang:`,
      topicMenu(text)
    );

    return;
  }

  if (text === "⬅️ Sinflar ro‘yxati") {
    await send(chatId, "📚 Sinfni tanlang:", gradeMenu());
    return;
  }

  if (text === "📚 Boshqa mavzu") {
    const grade = await getGrade(chatId);

    if (grade && TOPICS[grade]) {
      await send(chatId, "Mavzuni tanlang:", topicMenu(grade));
    } else {
      await send(chatId, "Sinfni tanlang:", gradeMenu());
    }

    return;
  }

  if (text === "📝 Testni boshlash") {
    const title = await redis.get(
      `arabboy_current_lesson:${chatId}`
    );

    const grade = await getGrade(chatId);

    if (!title || !grade) {
      await send(
        chatId,
        "Avval dars mavzusini tanlang.",
        gradeMenu()
      );
      return;
    }

    await withTyping(chatId, async () => {
      try {
        const lesson = await getLesson7(title, grade, redis);
        await startQuiz(chatId, lesson);

      } catch (error) {
        console.error("Test xatosi:", error);

        await send(
          chatId,
          `⚠️ Testni ochishda xatolik.\n\nSabab: ${error.message}`,
          MAIN_MENU
        );
      }
    });

    return;
  }

  if (text === "🗺 Tarixiy atlas") {
    await send(
      chatId,
      "🗺 TARIXIY ATLAS\n\nTarixiy atlas sahifasi:\nhttps://arabboy-ai.vercel.app/atlas.html",
      MAIN_MENU
    );
    return;
  }

  if (text === "📅 Muhim sanalar") {
    await send(
      chatId,
      "📅 MUHIM TARIXIY SANALAR\n\n" +
      "• 552-yil — Turk xoqonligi tashkil topdi.\n" +
      "• 651-yil — Arablar Marvni egalladi.\n" +
      "• 819-yil — Somoniylar Movarounnahrda kuchaya boshladi.\n" +
      "• 999-yil — Qoraxoniylar Buxoroni egalladi.\n" +
      "• 1219-yil — Mo‘g‘ullarning Xorazmga yurishi boshlandi.\n" +
      "• 1221-yil — Jaloliddin Manguberdi mo‘g‘ullarga qarshi kurashdi.\n" +
      "• 1370-yil — Amir Temur hokimiyat tepasiga keldi.\n" +
      "• 1405-yil — Amir Temur vafot etdi.\n" +
      "• 1500-yil — Shayboniylar Movarounnahrni egallay boshladi.\n" +
      "• 1865-yil — Toshkent Rossiya imperiyasi tomonidan bosib olindi.\n" +
      "• 1867-yil — Turkiston general-gubernatorligi tashkil etildi.\n" +
      "• 1916-yil — Turkistonda xalq qo‘zg‘oloni bo‘lib o‘tdi.\n" +
      "• 1917-yil — Turkiston Muxtoriyati tashkil topdi.\n" +
      "• 1924-yil — O‘rta Osiyoda milliy-hududiy chegaralanish o‘tkazildi.\n" +
      "• 1925-yil — O‘zbekiston SSR tashkil topdi.\n" +
      "• 1991-yil 31-avgust — O‘zbekiston davlat mustaqilligi e’lon qilindi.",
      MAIN_MENU
    );
    return;
  }

  if (text === "👤 Tarixiy shaxslar") {
    await send(
      chatId,
      "👤 TARIXIY SHAXSLAR\n\n" +
      "• Jaloliddin Manguberdi — Xorazmshohlar davlatining jasur sarkardasi.\n" +
      "• Amir Temur — markazlashgan davlat asoschisi.\n" +
      "• Mirzo Ulug‘bek — astronom va davlat arbobi.\n" +
      "• Alisher Navoiy — buyuk shoir va davlat arbobi.\n" +
      "• Muhammad al-Xorazmiy — matematika va algebra rivojiga hissa qo‘shgan olim.\n" +
      "• Abu Rayhon Beruniy — qomusiy olim.\n" +
      "• Abu Ali ibn Sino — tabib va faylasuf.\n" +
      "• Mahmudxo‘ja Behbudiy — jadid ma’rifatparvari.\n" +
      "• Abdulla Avloniy — pedagog va jadid namoyandasi.\n" +
      "• Munavvarqori Abdurashidxonov — ma’rifatparvar.",
      MAIN_MENU
    );
    return;
  }

  if (text === "ℹ️ Yordam") {
    await send(
      chatId,
      "ℹ️ ARABBOY AI YORDAM\n\n" +
      "1. O‘zbekiston tarixini tanlang.\n" +
      "2. 7–10-sinflardan birini tanlang.\n" +
      "3. Kerakli mavzuni bosing.\n" +
      "4. Bot batafsil dars tayyorlaydi.\n" +
      "5. Darsdan keyin test ishlashingiz mumkin.\n" +
      "6. To‘g‘ri javoblar uchun 10 ball olasiz.\n" +
      "7. Reyting orqali o‘z o‘rningizni ko‘rasiz.",
      MAIN_MENU
    );
    return;
  }

  if (text === "🎮 O‘yinlar") {
    try {
      if (typeof handleGame === "function") {
        await handleGame(chatId, text, send);
      } else {
        await send(
          chatId,
          "🎮 O‘yinlar bo‘limi mavjud emas.",
          MAIN_MENU
        );
      }
    } catch (error) {
      console.error("O‘yin xatosi:", error);

      await send(
        chatId,
        "🎮 O‘yinlar bo‘limini ochishda xatolik yuz berdi.",
        MAIN_MENU
      );
    }

    return;
  }

  const grade = await getGrade(chatId);

  if (grade && TOPICS[grade] && TOPICS[grade].includes(text)) {
    await openLesson(chatId, text);
    return;
  }

  await send(
    chatId,
    "Kerakli bo‘limni menyudan tanlang.",
    MAIN_MENU
  );
}

// VERCEL WEBHOOK
module.exports = async function handler(req, res) {
  if (req.method === "GET") {
    return res.status(200).send(
      "ARABBOY AI webhook ishlayapti."
    );
  }

  if (req.method !== "POST") {
    return res.status(405).send("Method not allowed");
  }

  try {
    const update = req.body;

    if (update && update.message) {
      if (update.message.web_app_data) {
        await onWebAppData(update.message);
      } else {
        await onMessage(update.message);
      }
    }

    return res.status(200).json({ ok: true });

  } catch (error) {
    console.error("Webhook xatosi:", error);

    return res.status(200).json({ ok: true });
  }
};
