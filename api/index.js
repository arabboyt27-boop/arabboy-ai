

const { Redis } = require('@upstash/redis');
const { handleGame } = require('./games');
const { getLesson7, formatLesson7 } = require('./lessons7');

const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL,
  token: process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN
});

const TOKEN = process.env.BOT_TOKEN;
const ATLAS_URL = process.env.ATLAS_URL || 'https://arabboy-ai.vercel.app/atlas.html';
const API = `https://api.telegram.org/bot${TOKEN}`;

const MAIN_MENU = [
  ['📚 O‘zbekiston tarixi', '🗺 Tarixiy atlas'],
  ['🎮 O‘yinlar', '📅 Muhim sanalar'],
  ['👤 Tarixiy shaxslar', 'ℹ️ Yordam']
];

const GRADES = [
  ['7-sinf', '8-sinf'],
  ['9-sinf', '10-sinf'],
  ['⬅️ Bosh menyu']
];

const TOPICS = {
  '7-sinf': [
    'Ajdodlarimizning ma’naviy qadriyatlari',
    'IV–VII asrlarda Xorazm',
    'Xioniylar va kidariylar',
    'Eftaliylar davlati',
    'Turk xoqonligi',
    'G‘arbiy Turk xoqonligi',
    'Mahalliy hokimliklar',
    'Turon xalqlarining harbiy san’ati',
    'Turon xalqlarining madaniy hayoti',
    'Arab xalifaligi va Movarounnahr',
    'Qarluqlar va o‘g‘uzlar',
    'Somoniylar davlati',
    'Somoniylar davrida iqtisodiy hayot',
    'G‘aznaviylar davlati',
    'Qoraxoniylar davlati',
    'Saljuqiylar davlati',
    'Xorazmshohlar davlati',
    'O‘zbek xalqining shakllanishi',
    'Islom dinining yoyilishi',
    'IX–XII asrlarda ilm-fan',
    'Muhammad al-Xorazmiy',
    'Ahmad Farg‘oniy',
    'Abu Nasr Forobiy',
    'Abu Rayhon Beruniy',
    'Abu Ali ibn Sino'
  ],

  '8-sinf': [
    'XIII asr boshlarida Xorazm',
    'Xorazm va Mo‘g‘ullar munosabati',
    'Muhammad Xorazmshoh va mamlakat mudofaasi',
    'Jaloliddin Manguberdi',
    'Jaloliddin Manguberdi davlatni tiklash yo‘lida',
    'Chig‘atoy ulusining tashkil topishi',
    'Chig‘atoy ulusida ijtimoiy-iqtisodiy hayot',
    'XIII–XIV asrlarda ilm-fan',
    'XIV asr o‘rtalarida Turon',
    'Amir Temur — Movarounnahr hukmdori',
    'Amir Temur markazlashgan davlat tuzishi',
    'Amir Temur davlat chegaralari',
    'Amir Temurning tashqi siyosati',
    'Amir Temur qo‘shini',
    'Amir Temur davlat boshqaruvi',
    'Amir Temurning jahon tarixidagi o‘rni',
    'Temuriylar davrida bunyodkorlik',
    'Temuriylar davrida Movarounnahr va Xuroson',
    'Mirzo Ulug‘bek',
    'Sulton Husayn Boyqaro',
    'Temuriylar davrida iqtisodiy munosabatlar',
    'Ikkinchi Renessans asoschilari',
    'Temuriylar me’morchiligi',
    'Xattotlik va miniatyura',
    'Temuriylar hunarmandchiligi',
    'Alisher Navoiy'
  ],

  '9-sinf': [
    'Qipchoq dashti va Movarounnahr',
    'Shayboniylar hukmronligining o‘rnatilishi',
    'Shayboniylar davlat boshqaruvi',
    'Shayboniylar davrida ijtimoiy-iqtisodiy hayot',
    'Shayboniylar davrida savdo',
    'Shayboniylar davrida madaniyat',
    'Shayboniylar me’morchiligi',
    'Shayboniylarning tashqi siyosati',
    'Ashtarxoniylar hukmronligi',
    'Ashtarxoniylar boshqaruvi va tashqi siyosati',
    'Ashtarxoniylar davrida iqtisodiy hayot',
    'Ashtarxoniylar davrida ta’lim va me’morchilik',
    'Mang‘itlar boshqaruvi',
    'Mang‘itlar davrida iqtisodiy hayot',
    'Mang‘itlar davrida madaniyat',
    'Xiva xonligining tashkil topishi',
    'Xiva xonligining tashqi siyosati',
    'Qo‘ng‘irotlar davrida Xiva',
    'Xiva me’morchiligi',
    'Qoraqalpoqlar tarixi',
    'Qoraqalpoqlarning qo‘shni xalqlar bilan aloqalari',
    'Qoraqalpoqlarning turmush tarzi',
    'Qoraqalpoqlarning madaniyati',
    'Qoraqalpoqlarning milliy kiyimlari',
    'Qo‘qon xonligida Minglar sulolasi',
    'Qo‘qon xonligida davlat boshqaruvi',
    'Qo‘qon xonligida iqtisodiy hayot',
    'Qo‘qon xonligida kiyinish madaniyati',
    'Qo‘qon xonligida savdo va soliq',
    'Qo‘qon xonligida ta’lim va madaniyat',
    'Qo‘qon adabiy muhiti',
    'Qo‘qon xonligining tashqi siyosati',
    'O‘zbek davlatlarining harbiy salohiyati',
    'Uch xonlikka bo‘linish va uning oqibatlari',
    'O‘zbek davlatlari tarixiga oid manbalar'
  ],

  '10-sinf': [
    'Rossiya imperiyasining O‘rta Osiyoni bosib olishi',
    'Turkiston general-gubernatorligi',
    'Buxoro va Xivaning Rossiya protektoratiga aylanishi',
    'Turkistonda mustamlaka boshqaruvi',
    'Milliy ozodlik harakatlari',
    'Birinchi jahon urushi va Turkiston',
    '1916-yilgi qo‘zg‘olon',
    'Buxoro amirligi XIX asr oxiri – XX asr boshida',
    'Xiva xonligi XIX asr oxiri – XX asr boshida',
    'Qoraqalpoq madaniyati',
    'Jadidchilik harakati',
    'Jadid namoyandalari',
    'Turkistonda ilm-fan va madaniyat',
    '1917-yilgi siyosiy voqealar',
    'Yosh buxoroliklar harakati',
    'Xiva xonligining tugatilishi',
    'Turkiston muxtoriyati',
    'Sovet hokimiyatining o‘rnatilishi',
    'Qurolli qarshilik harakati',
    'O‘rta Osiyoda milliy-hududiy chegaralanish',
    'O‘zbekiston SSR tashkil topishi',
    'Sovet islohotlari va sanoatlashtirish',
    'Sovet madaniy siyosati',
    'Qatag‘on siyosati',
    'O‘zbekiston Ikkinchi jahon urushi yillarida',
    'O‘zbekistonlik jangchilarning jasorati',
    'General Sobir Rahimov',
    'Urush yillarida ilm-fan va madaniyat',
    'Urushdan keyingi iqtisodiyot',
    'O‘zbekiston 1980–1990-yillarda',
    'Sharof Rashidov',
    'Mustaqillik sari intilishning kuchayishi'
  ]
};

const INFO = {
  'Amir Temur': 'Amir Temur 1336-yil 9-aprelda Kesh vohasida tug‘ilgan. 1370-yilda Movarounnahr hukmdoriga aylangan. Samarqandni davlat poytaxtiga aylantirgan.',
  'Jaloliddin Manguberdi': 'Jaloliddin Manguberdi Xorazmshohlar davlatining hukmdori bo‘lgan. U mo‘g‘ullar istilosiga qarshi mardonavor kurashgan. 1231-yilda vafot etgan.',
  'Mirzo Ulug‘bek': 'Mirzo Ulug‘bek 1394–1449-yillarda yashagan temuriy hukmdor va astronom. Samarqandda rasadxona qurdirgan va “Ziji Ko‘ragoniy” asarini yaratgan.',
  'Alisher Navoiy': 'Alisher Navoiy 1441-yilda Hirotda tug‘ilgan. Buyuk shoir va davlat arbobi. “Xamsa” asari bilan mashhur.',
  'Zahiriddin Muhammad Bobur': 'Zahiriddin Muhammad Bobur 1483-yilda Andijonda tug‘ilgan. Boburiylar davlatiga asos solgan va “Boburnoma” asarini yozgan.',
  'Abu Rayhon Beruniy': 'Abu Rayhon Beruniy 973-yilda Xorazmda tug‘ilgan. Astronomiya, matematika, geografiya va tarix fanlariga katta hissa qo‘shgan.',
  'Ibn Sino': 'Abu Ali ibn Sino 980-yilda Afshonada tug‘ilgan. Buyuk tabib va faylasuf. “Tib qonunlari” asari bilan mashhur.',
  'Muhammad al-Xorazmiy': 'Muhammad al-Xorazmiy IX asrda yashagan buyuk matematik. Algebra fanining rivojiga ulkan hissa qo‘shgan.'
};

const DATES = [
  '1370-yil — Amir Temur Movarounnahr hukmdori bo‘ldi.',
  '1394-yil — Mirzo Ulug‘bek tug‘ildi.',
  '1441-yil — Alisher Navoiy tug‘ildi.',
  '1483-yil — Zahiriddin Muhammad Bobur tug‘ildi.',
  '1865-yil — Toshkent Rossiya imperiyasi tomonidan egallandi.',
  '1916-yil — Turkistonda xalq qo‘zg‘olonlari.',
  '1989-yil 21-oktabr — O‘zbek tiliga davlat tili maqomi berildi.',
  '1990-yil 20-iyun — Mustaqillik deklaratsiyasi qabul qilindi.',
  '1991-yil 31-avgust — O‘zbekiston mustaqilligi e’lon qilindi.',
  '1991-yil 1-sentabr — O‘zbekiston Mustaqillik kuni.'
];

async function telegram(method, data) {
  const response = await fetch(`${API}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });

  return response.json();
}

async function send(chatId, text, keyboard = MAIN_MENU) {
  return telegram('sendMessage', {
    chat_id: chatId,
    text,
    reply_markup: {
      keyboard,
      resize_keyboard: true,
      is_persistent: true
    },
    disable_web_page_preview: true
  });
}

async function onMessage(msg) {
  if (!msg || !msg.chat || !msg.text) return;

  const chatId = msg.chat.id;
  const text = msg.text.trim();

  if (text === '/start' || text === '⬅️ Bosh menyu') {
    await redis.del(`game:${chatId}`);
    await redis.del(`lesson7quiz:${chatId}`);

    return send(
      chatId,
      '🚀 ARABBOY AI tarix botiga xush kelibsiz!\n\nO‘zbekiston tarixini o‘rganing, xaritani ko‘ring va bilimingizni sinang.',
      MAIN_MENU
    );
  }

  // 7-sinf darsini ochish
  const lesson7 = getLesson7(text);

  if (lesson7) {
    await redis.set(`lesson7:${chatId}`, text);
    await redis.del(`lesson7quiz:${chatId}`);

    return send(chatId, formatLesson7(lesson7), [
      ['📝 Testni boshlash'],
      ['📚 Sinflar ro‘yxati', '⬅️ Bosh menyu']
    ]);
  }

  // 7-sinf testini boshlash
  if (text === '📝 Testni boshlash') {
    const title = await redis.get(`lesson7:${chatId}`);
    const lesson = title ? getLesson7(title) : null;

    if (!lesson) {
      return send(chatId, 'Avval 7-sinf darsini tanlang.', MAIN_MENU);
    }

    const state = {
      index: 0,
      score: 0,
      title
    };

    await redis.set(`lesson7quiz:${chatId}`, state);

    const q = lesson.tests[0];

    return send(
      chatId,
      `📝 TEST 1/${lesson.tests.length}\n\n${q.q}`,
      [...q.a.map(answer => [answer]), ['❌ Testni to‘xtatish']]
    );
  }

  // Testni to‘xtatish
  if (text === '❌ Testni to‘xtatish') {
    await redis.del(`lesson7quiz:${chatId}`);
    return send(chatId, 'Test to‘xtatildi.', MAIN_MENU);
  }

  // Test javoblarini tekshirish
  const quiz = await redis.get(`lesson7quiz:${chatId}`);

  if (quiz) {
    const lesson = getLesson7(quiz.title);

    if (!lesson) {
      await redis.del(`lesson7quiz:${chatId}`);
      return send(chatId, 'Dars topilmadi. Qaytadan mavzu tanlang.', MAIN_MENU);
    }

    const q = lesson.tests[quiz.index];

    if (!q) {
      await redis.del(`lesson7quiz:${chatId}`);
      return send(chatId, 'Test yakunlandi.', MAIN_MENU);
    }

    if (!q.a.includes(text)) {
      return send(
        chatId,
        'Javobni quyidagi variantlardan tanlang:',
        [...q.a.map(answer => [answer]), ['❌ Testni to‘xtatish']]
      );
    }

    if (q.a.indexOf(text) === q.c) {
      quiz.score++;
    }

    quiz.index++;

    if (quiz.index >= lesson.tests.length) {
      await redis.del(`lesson7quiz:${chatId}`);

      return send(
        chatId,
        `🏆 TEST YAKUNLANDI!\n\nTo‘g‘ri javoblar: ${quiz.score}/${lesson.tests.length}\nNatija: ${Math.round(quiz.score / lesson.tests.length * 100)}%`,
        MAIN_MENU
      );
    }

    await redis.set(`lesson7quiz:${chatId}`, quiz);

    const next = lesson.tests[quiz.index];

    return send(
      chatId,
      `📝 TEST ${quiz.index + 1}/${lesson.tests.length}\n\n${next.q}`,
      [...next.a.map(answer => [answer]), ['❌ Testni to‘xtatish']]
    );
  }

  const game = await handleGame(chatId, text, redis);

  if (game) {
    return send(chatId, game.answer, game.keyboard);
  }

  if (text === '📚 O‘zbekiston tarixi') {
    return send(chatId, 'Sinfni tanlang:', GRADES);
  }

  if (TOPICS[text]) {
    const rows = [];
    const list = TOPICS[text];

    for (let i = 0; i < list.length; i += 2) {
      rows.push(list.slice(i, i + 2));
    }

    rows.push(['📚 Sinflar ro‘yxati', '⬅️ Bosh menyu']);

    return send(
      chatId,
      `📚 ${text} — O‘zbekiston tarixi\n\nMavzuni tanlang:`,
      rows
    );
  }

  if (text === '📚 Sinflar ro‘yxati') {
    return send(chatId, 'Sinfni tanlang:', GRADES);
  }

  if (text === '🗺 Tarixiy atlas') {
    return telegram('sendMessage', {
      chat_id: chatId,
      text: '🗺 Interaktiv tarixiy atlasni ochish:',
      reply_markup: {
        inline_keyboard: [[
          { text: 'Atlasni ochish', url: ATLAS_URL }
        ]]
      }
    });
  }

  if (text === '🎮 O‘yinlar') {
    return send(chatId, '🎮 O‘yin turini tanlang:', [
      ['📝 Test', '🧠 Zakovat'],
      ['🔗 Moslashtirish', '🔍 Kimligini top'],
      ['🗺 Xarita', '⚡ Tezkor savol'],
      ['🧩 Mantiqiy boshqotirma'],
      ['⬅️ Bosh menyu']
    ]);
  }

  if (text === '📅 Muhim sanalar') {
    return send(
      chatId,
      '📅 MUHIM TARIXIY SANALAR\n\n' +
      DATES.map(x => '• ' + x).join('\n'),
      MAIN_MENU
    );
  }

  if (text === '👤 Tarixiy shaxslar') {
    return send(chatId, 'Tarixiy shaxsni tanlang:', [
      ['Amir Temur', 'Jaloliddin Manguberdi'],
      ['Mirzo Ulug‘bek', 'Alisher Navoiy'],
      ['Zahiriddin Muhammad Bobur', 'Abu Rayhon Beruniy'],
      ['Ibn Sino', 'Muhammad al-Xorazmiy'],
      ['⬅️ Bosh menyu']
    ]);
  }

  if (INFO[text]) {
    return send(chatId, `👤 ${text}\n\n${INFO[text]}`, [
      ['👤 Tarixiy shaxslar', '⬅️ Bosh menyu']
    ]);
  }

  const allTopics = Object.values(TOPICS).flat();

  if (allTopics.includes(text)) {
    return send(
      chatId,
      `📖 ${text}\n\nBu mavzu hali batafsil dars bilan to‘ldirilmagan. Yangi darslar bosqichma-bosqich qo‘shiladi.`,
      [['📚 Sinflar ro‘yxati', '⬅️ Bosh menyu']]
    );
  }

  if (text === 'ℹ️ Yordam') {
    return send(
      chatId,
      'ℹ️ ARABBOY AI\n\n📚 7–10-sinf O‘zbekiston tarixi\n🗺 Tarixiy atlas\n🎮 Bilim o‘yinlari\n📅 Muhim sanalar\n👤 Tarixiy shaxslar',
      MAIN_MENU
    );
  }

  return send(
    chatId,
    'Iltimos, menyudagi tugmalardan foydalaning.',
    MAIN_MENU
  );
}

module.exports = async function handler(req, res) {
  if (req.method === 'GET') {
    return res.status(200).send('ARABBOY AI webhook ishlayapti.');
  }

  if (req.method !== 'POST') {
    return res.status(405).send('Method Not Allowed');
  }

  if (!TOKEN) {
    return res.status(500).send('BOT_TOKEN sozlanmagan.');
  }

  if (
    !process.env.UPSTASH_REDIS_REST_URL &&
    !process.env.KV_REST_API_URL
  ) {
    return res.status(500).send('Redis URL sozlanmagan.');
  }

  try {
    if (req.body && req.body.message) {
      await onMessage(req.body.message);
    }

    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error('Webhook xatosi:', error);
    return res.status(200).json({ ok: true });
  }
};


