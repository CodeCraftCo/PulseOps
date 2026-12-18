// Escapes user text so it is safe to use inside a MongoDB $regex search.
module.exports = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
