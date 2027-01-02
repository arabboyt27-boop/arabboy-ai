
const { Redis } = require("@upstash/redis");

const redis = new Redis({
  url: process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL,
  token: process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN
});

const KEY = "arabboy:ranking";

function cleanNickname(name) {
  return String(name || "")
    .trim()
    .replace(/[^a-zA-Z0-9_]/g, "")
    .slice(0, 20);
}

async function setNickname(chatId, nickname) {
  const name = cleanNickname(nickname);

  if (name.length < 3) {
    return { ok: false, message: "Taxallus kamida 3 ta belgidan iborat bo‘lsin." };
  }

  const users = await redis.hgetall(KEY) || {};

  for (const [id, user] of Object.entries(users)) {
    const saved = typeof user === "string" ? JSON.parse(user) : user;

    if (
      String(id) !== String(chatId) &&
      saved.nickname?.toLowerCase() === name.toLowerCase()
    ) {
      return { ok: false, message: "Bu taxallus band. Boshqasini tanlang." };
    }
  }

  const current = await redis.hget(KEY, String(chatId)) || {};

  await redis.hset(KEY, {
    [String(chatId)]: {
      nickname: name,
      points: current.points || 0,
      tests: current.tests || 0,
      correct: current.correct || 0
    }
  });

  return { ok: true, nickname: name };
}

async function addPoints(chatId, points, correct = 0, tests = 0) {
  const current = await redis.hget(KEY, String(chatId)) || {};

  await redis.hset(KEY, {
    [String(chatId)]: {
      nickname: current.nickname || "O‘quvchi",
      points: Number(current.points || 0) + points,
      tests: Number(current.tests || 0) + tests,
      correct: Number(current.correct || 0) + correct
    }
  });
}

async function getProfile(chatId) {
  const user = await redis.hget(KEY, String(chatId));

  if (!user) return null;

  return typeof user === "string" ? JSON.parse(user) : user;
}

async function getRanking() {
  const users = await redis.hgetall(KEY) || {};

  return Object.entries(users)
    .map(([id, user]) => ({
      id,
      ...(typeof user === "string" ? JSON.parse(user) : user)
    }))
    .sort((a, b) => b.points - a.points)
    .slice(0, 10);
}

async function getUserPosition(chatId) {
  const users = await redis.hgetall(KEY) || {};

  const sorted = Object.entries(users)
    .map(([id, user]) => ({
      id,
      ...(typeof user === "string" ? JSON.parse(user) : user)
    }))
    .sort((a, b) => b.points - a.points);

  return sorted.findIndex(user => String(user.id) === String(chatId)) + 1;
}

module.exports = {
  setNickname,
  addPoints,
  getProfile,
  getRanking,
  getUserPosition
};
