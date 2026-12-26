
const { LavalinkManager } = require("lavalink-client");

function setupLavalink(client) {
    client.lavalink = new LavalinkManager({
        nodes: [
            {
                id: "Elaina-Render",
                host: process.env.LAVALINK_HOST,
                port: Number(process.env.LAVALINK_PORT || 443),
                authorization: process.env.LAVALINK_PASSWORD,
                secure: process.env.LAVALINK_SECURE === "true"
            }
        ],

        sendToShard: (guildId, payload) => {
            const guild = client.guilds.cache.get(guildId);

            if (guild) {
                guild.shard.send(payload);
            }
        },

        autoSkip: true,

        client: {
            id: client.user.id,
            username: client.user.username
        }
    });

    return client.lavalink;
}

module.exports = setupLavalink;
 
