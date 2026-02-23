require('dotenv').config();
const { Client, GatewayIntentBits } = require('discord.js');
const mongoose = require('mongoose');
const User = require('./User'); 

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates 
    ]
});

// 1. CONEXIÓN MAESTRA (Sin protocolos SRV)
async function iniciarBot() {
    try {
        console.log('⏳ Forzando conexión total a través del túnel...');
        
        // Esta configuración es la más compatible con redes bloqueadas y VPNs
        await mongoose.connect(process.env.MONGO_URI, {
            family: 4, 
            serverSelectionTimeoutMS: 30000, // Damos 30 segundos de espera
            heartbeatFrequencyMS: 1000,     // Verifica la conexión cada segundo
        });

        console.log('🍃 ¡CONECTADO A MONGODB CON ÉXITO!');
        client.login(process.env.TOKEN);
    } catch (err) {
        console.error('❌ Error persistente de red:');
        console.error(err.message);
    }
}

client.once('ready', (c) => {
    console.log(`✅ Bot en línea como: ${c.user.tag}`);
});

// 2. SISTEMA DE XP POR TEXTO Y COMANDOS
client.on('messageCreate', async (message) => {
    if (message.author.bot || !message.guild) return;

    try {
        let userData = await User.findOne({ guildId: message.guild.id, userId: message.author.id });

        if (!userData) {
            userData = new User({ 
                guildId: message.guild.id, 
                userId: message.author.id, 
                xp: 0, 
                level: 1 
            });
        }

        if (message.content === '!rank') {
            const xpParaSubir = userData.level * 100;
            return message.reply(`📊 **ESTADÍSTICAS**\n⭐ **Nivel:** ${userData.level}\n✨ **XP:** ${userData.xp} / ${xpParaSubir}`);
        }

        userData.xp += 10;
        if (userData.xp >= userData.level * 100) {
            userData.level++;
            message.reply(`¡Felicidades **${message.author.username}**! Eres nivel **${userData.level}** 🎉`);
        }
        await userData.save();
    } catch (e) { console.error(e); }
});

// 3. SISTEMA DE XP POR VOZ
client.on('voiceStateUpdate', async (oldState, newState) => {
    if (!oldState.channelId && newState.channelId && !newState.member.user.bot) {
        const interval = setInterval(async () => {
            const member = newState.guild.members.cache.get(newState.id);
            if (!member || !member.voice.channelId) return clearInterval(interval);

            try {
                let userData = await User.findOne({ guildId: newState.guild.id, userId: newState.id });
                if (!userData) {
                    userData = new User({ guildId: newState.guild.id, userId: newState.id, xp: 0, level: 1 });
                }
                userData.xp += 5;
                if (userData.xp >= userData.level * 100) userData.level++;
                await userData.save();
            } catch (err) { console.error(err); }
        }, 60000); 
    }
});

iniciarBot();