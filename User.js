const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    guildId: { type: String, required: true },
    userId: { type: String, required: true },
    xp: { type: Number, default: 0 },
    level: { type: Number, default: 1 }
});

// Esto exporta el modelo para que index.js pueda usarlo
module.exports = mongoose.model('User', userSchema);