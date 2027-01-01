
const TelegramBot = require('node-telegram-bot-api');

const TOKEN = process.env.BOT_TOKEN;

if (!TOKEN) {
  throw new Error('BOT_TOKEN sozlanmagan!');
}

const bot = new TelegramBot(TOKEN, {
  polling: true
});

bot.onText(/\/start/, (msg) => {
  const chatId = msg.chat.id;

  bot.sendMessage(
    chatId,
    `🚀 ARABBOY AI ga xush kelibsiz!

Men sizning universal sun'iy intellekt yordamchingizman.

Quyidagi xizmatlardan foydalaning:`,
    {
      reply_markup: {
        keyboard: [
          ['🤖 AI yordamchi', '🌐 Tarjimon'],
          ['📚 Ta’lim', '💻 Dasturlash'],
          ['ℹ️ Ma’lumot']
        ],
        resize_keyboard: true
      }
    }
  );
});

bot.on('message', (msg) => {
  const text = msg.text;
  if (!text || text.startsWith('/')) return;

  bot.sendMessage(
    msg.chat.id,
    'Siz tanlagan xizmat: ' + text +
    '\n\nTez orada ushbu xizmatni ishga tushiramiz! 🚀'
  );
});

console.log('ARABBOY AI ishga tushdi!');
