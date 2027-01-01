
const TOKEN = process.env.BOT_TOKEN;
const GEMINI_KEY = process.env.GEMINI_API_KEY;
const { handleGame } = require('./games');
const { Redis } = require('@upstash/redis');

const redis = new Redis({
  url: process.env.KV_REST_API_URL,
  token: process.env.KV_REST_API_TOKEN
});

module.exports = async (req, res) => {
  if (req.method !== 'POST') {
    return res.status(200).send('ARABBOY AI ishlayapti!');
  }

  try {
    const message = req.body?.message;

    if (!message || !message.chat) {
      return res.status(200).send('OK');
    }

    const chatId = message.chat.id;
    const userText = message.text || '';

    if (userText === '/start' || userText === '⬅️ Bosh menyu') {
      await redis.del(`language:${chatId}`);
    }

    const selectedLanguage = await redis.get(`language:${chatId}`);

    let answer = '';
    let keyboard;

    const languages = {
      '🇺🇿 O‘zbekcha': 'o‘zbek tiliga',
      '🇷🇺 Ruscha': 'rus tiliga',
      '🇬🇧 Inglizcha': 'ingliz tiliga',
      '🇰🇷 Koreyscha': 'koreys tiliga',
      '🇹🇷 Turkcha': 'turk tiliga',
      '🇸🇦 Arabcha': 'arab tiliga'
    };

    if (languages[userText]) {
      await redis.set(`language:${chatId}`, languages[userText]);
      answer = `✅ Tarjima tili: ${languages[userText]}

Endi tarjima qilinadigan matnni yuboring.`;

      keyboard = {
        keyboard: [
          ['🇺🇿 O‘zbekcha', '🇷🇺 Ruscha'],
          ['🇬🇧 Inglizcha', '🇰🇷 Koreyscha'],
          ['🇹🇷 Turkcha', '🇸🇦 Arabcha'],
          ['⬅️ Bosh menyu']
        ],
        resize_keyboard: true
      };

    } else if (userText === '⬅️ Bosh menyu') {
      answer = '🏠 Bosh menyuga qaytdingiz!';
      keyboard = {
        keyboard: [
          ['📚 Tarix va ta’lim'],
          ['🌐 Tarjimon', '🧮 Matematika'],
          ['💻 Dasturlash'],
          ['✍️ Referat va taqdimot'],
          ['🎮 O‘yinlar']
        ],
        resize_keyboard: true
      };

    } else if (userText === '/start') {
      answer = `🚀 ARABBOY AI ga xush kelibsiz!

Quyidagi xizmatlardan birini tanlang:

📚 Tarix va ta'lim
🌐 Tarjimon
🧮 Matematika
💻 Dasturlash
✍️ Referat va taqdimot
🎮 O‘yinlar

Istalgan savolingizni yozing!`;

      keyboard = {
        keyboard: [
          ['📚 Tarix va ta’lim'],
          ['🌐 Tarjimon', '🧮 Matematika'],
          ['💻 Dasturlash'],
          ['✍️ Referat va taqdimot'],
          ['🎮 O‘yinlar']
        ],
        resize_keyboard: true
      };

    } else if (userText === '🌐 Tarjimon') {
      answer = '🌐 TARJIMON\n\nTarjima qilinadigan tilni tanlang:';
      keyboard = {
        keyboard: [
          ['🇺🇿 O‘zbekcha', '🇷🇺 Ruscha'],
          ['🇬🇧 Inglizcha', '🇰🇷 Koreyscha'],
          ['🇹🇷 Turkcha', '🇸🇦 Arabcha'],
          ['⬅️ Bosh menyu']
        ],
        resize_keyboard: true
      };

    } else if (userText === '🎮 O‘yinlar') {
      answer = `🎮 ARABBOY AI O‘YINLAR MARKAZI

Qaysi turdagi o‘yinni o‘ynaymiz?

📝 Test
🧠 Zakovat
🔗 Moslashtirish
🔍 Kimligini top
🗺 Xarita
⚡ Tezkor savol
🧩 Mantiqiy boshqotirma

Avval o‘yin turini tanlang!`;

      keyboard = {
        keyboard: [
          ['📝 Test', '🧠 Zakovat'],
          ['🔗 Moslashtirish', '🔍 Kimligini top'],
          ['🗺 Xarita', '⚡ Tezkor savol'],
          ['🧩 Mantiqiy boshqotirma'],
          ['⬅️ Bosh menyu']
        ],
        resize_keyboard: true
      };

    } else if (
    [
  '📝 Test',
  '🧠 Zakovat',
  '🔗 Moslashtirish',
  '🔍 Kimligini top',
  '🗺 Xarita',
  '⚡ Tezkor savol',
  '🧩 Mantiqiy boshqotirma'
].includes(userText) ||
      await redis.get(`game:${chatId}`)
    ) {
      const game = await handleGame(chatId, userText, redis);

      if (game) {
        answer = game.answer;
        keyboard = {
          keyboard: game.keyboard,
          resize_keyboard: true
        };
      } else {
        answer = 'Javob variantlaridan birini tanlang.';
      }

    } else if (
      userText === '📚 Tarix va ta’lim' ||
      userText === 'Tarix va ta’lim'
    ) {
      answer = `📚 TARIX VA TA'LIM

Men sizga quyidagilarda yordam beraman:

1. Tarixiy mavzular
2. Referat va mustaqil ish
3. Test savollari
4. Darslarni tushuntirish
5. Taqdimot materiallari

Qaysi mavzu kerak? Yozib yuboring.`;

    } else if (!userText) {
      answer = 'Hozircha menga matnli xabar yuboring 😊';

    } else if (!GEMINI_KEY) {
      answer = 'AI kaliti topilmadi. Administrator sozlamalarni tekshirsin.';

    } else {
      await fetch(`https://api.telegram.org/bot${TOKEN}/sendChatAction`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          action: 'typing'
        })
      });

      const response = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': GEMINI_KEY
          },
          body: JSON.stringify({
            systemInstruction: {
              parts: [{
                text: selectedLanguage
                  ? `Sen professional tarjimonsan. Foydalanuvchi yuborgan matnni ${selectedLanguage} ga tarjima qil. Faqat tarjimani chiqar, ortiqcha izoh yozma.`
                  : 'Sen ARABBOY AI nomli foydali, bilimdon va xushmuomala yordamchisan. Foydalanuvchiga o‘zbek tilida javob ber. Boshqa tilda so‘ralsa, o‘sha tilda javob ber.'
              }]
            },
            contents: [{
              parts: [{ text: userText }]
            }],
            generationConfig: {
              thinkingConfig: {
                thinkingLevel: "LOW"
              }
            }
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        console.error('Gemini xatosi:', data);
        answer = `Gemini xatosi (${response.status}): ${data.error?.message || 'Noma’lum xato'}`;
      } else {
        answer =
          data.candidates?.[0]?.content?.parts
            ?.map(part => part.text || '')
            .join('')
            .trim() || 'Javob tayyorlashda xatolik yuz berdi.';
      }
    }

    const chunks = answer.match(/[\s\S]{1,4000}/g) || ['Javob yo‘q'];

    for (const chunk of chunks) {
      await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: chunk,
          reply_markup: keyboard
        })
      });
    }

    return res.status(200).send('OK');

  } catch (error) {
    console.error('Server xatosi:', error);
    return res.status(200).send('OK');
  }
};
