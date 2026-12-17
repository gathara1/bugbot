// ZERØX AFK Manager
// Original base by DGXeon — original credit retained.

const fs = require('fs');
const path = require('path');

const AFK_FILE = path.join(__dirname, 'database', 'afk-user.json');

const saveAfkData = (data) => {
    const directory = path.dirname(AFK_FILE);

    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
    }

    fs.writeFileSync(AFK_FILE, JSON.stringify(data, null, 2));
};

const addAfkUser = (userId, time, reason, data = []) => {
    const existingIndex = data.findIndex(user => user.id === userId);

    const afkUser = {
        id: userId,
        time,
        reason: reason || 'No reason provided'
    };

    if (existingIndex !== -1) {
        data[existingIndex] = afkUser;
    } else {
        data.push(afkUser);
    }

    saveAfkData(data);
    return data;
};

const checkAfkUser = (userId, data = []) =>
    data.some(user => user.id === userId);

const getAfkUser = (userId, data = []) =>
    data.find(user => user.id === userId) || null;

const getAfkReason = (userId, data = []) =>
    getAfkUser(userId, data)?.reason;

const getAfkTime = (userId, data = []) =>
    getAfkUser(userId, data)?.time;

const getAfkId = (userId, data = []) =>
    getAfkUser(userId, data)?.id;

const getAfkPosition = (userId, data = []) =>
    data.findIndex(user => user.id === userId);

module.exports = {
    addAfkUser,
    checkAfkUser,
    getAfkReason,
    getAfkTime,
    getAfkId,
    getAfkPosition
};
