
const afk247Guilds = new Set();

function isBotOwner(userId) {
  return userId === botConfig.ownerId;
}

function verifyPrivateCode(input) {
  const expected = process.env.BOT_247_CODE;

  if (
    typeof expected !== "string" ||
    expected.length < 16 ||
    typeof input !== "string"
  ) {
    return false;
  }

  const crypto = require("node:crypto");
  const actualBuffer = Buffer.from(input);
  const expectedBuffer = Buffer.from(expected);

  return actualBuffer.length === expectedBuffer.length &&
    crypto.timingSafeEqual(actualBuffer, expectedBuffer);
}
const client = new Client({
    intents: [
      "Guilds",
      "GuildVoiceStates"
    ]
  });
