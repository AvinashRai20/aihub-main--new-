const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 5000);
const MONGODB_URI = process.env.MONGODB_URI || process.env.MONGO_URI || 'mongodb://localhost:27017/ai-all-in-one';
const JWT_SECRET = process.env.JWT_SECRET;
const clientUrl = (process.env.CLIENT_URL || `http://localhost:5173`).replace(/\/$/, '');
const objectId = mongoose.Types.ObjectId;

const toolSchema = new mongoose.Schema({}, { strict: false, collection: 'tools' });
const userSchema = new mongoose.Schema({}, { strict: false, collection: 'users' });
const categorySchema = new mongoose.Schema({}, { strict: false, collection: 'categories' });
const visitSchema = new mongoose.Schema({ _id: String }, { strict: false, collection: 'visits' });
const submissionSchema = new mongoose.Schema({
    userId: { type: objectId, required: true, index: true },
    username: { type: String, required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, trim: true, maxlength: 60 },
    tag: { type: String, default: 'COMMUNITY' },
    desc: { type: String, required: true, trim: true, maxlength: 500 },
    fullDescription: { type: String, default: '', maxlength: 5000 },
    img: { type: String, default: '' },
    link: { type: String, required: true },
    features: { type: [String], default: [] },
    howToUse: { type: [String], default: [] },
    developerName: { type: String, default: '', maxlength: 100 },
    developerEmail: { type: String, default: '', maxlength: 254 },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending', index: true },
    reviewNote: { type: String, default: '', maxlength: 1000 },
    toolId: { type: String, default: '' }
}, { timestamps: true, collection: 'tool_submissions' });
const reviewSchema = new mongoose.Schema({
    userId: { type: objectId, required: true },
    username: { type: String, required: true },
    toolId: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 }
}, { timestamps: true, collection: 'tool_reviews' });
reviewSchema.index({ userId: 1, toolId: 1 }, { unique: true });
const commentSchema = new mongoose.Schema({
    userId: { type: String, required: true },
    username: { type: String, required: true },
    toolId: { type: String, required: true, index: true },
    text: { type: String, required: true, maxlength: 2000 },
    sentiment: { type: String, enum: ['general', 'positive', 'negative'], default: 'general' }
}, { timestamps: true, collection: 'tool_comments' });

const Tool = mongoose.model('Tool', toolSchema);
const User = mongoose.model('User', userSchema);
const Category = mongoose.model('Category', categorySchema);
const Visit = mongoose.model('Visit', visitSchema);
const Submission = mongoose.model('Submission', submissionSchema);
const Review = mongoose.model('Review', reviewSchema);
const Comment = mongoose.model('Comment', commentSchema);

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            fontSrc: ["'self'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'"],
            objectSrc: ["'none'"],
            baseUri: ["'self'"],
            frameAncestors: ["'none'"]
        }
    }
}));
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));
const authRateLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 20 });
const requireDatabase = (req, res, next) => mongoose.connection.readyState === 1 ? next() : res.status(503).json({ error: 'Database unavailable' });
const requireTrustedOrigin = (req, res, next) => {
    const origin = req.get('origin');
    if (origin && origin !== clientUrl) return res.status(403).json({ error: 'Request origin is not allowed' });
    next();
};
const asyncRoute = (handler) => (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const safeString = (value, max = 500) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const validUrl = (value, required = false) => {
    if (!value && !required) return true;
    try { return ['http:', 'https:'].includes(new URL(value).protocol); } catch { return false; }
};
const getToken = (req) => req.cookies.aihub_token || (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
const publicTool = (tool) => {
    const data = tool.toObject ? tool.toObject() : {...tool };
    const id = String(data._id || data.id || '');
    delete data._id;
    delete data.__v;
    delete data.submissionId;
    return {...data, id };
};
const publicUser = (user) => ({
    id: String(user._id),
    username: user.username || '',
    fullName: user.fullName || user.name || user.username || '',
    email: user.email || '',
    mobile: user.mobile || user.phone || '',
    role: user.role || 'user',
    isActive: user.isActive !== false,
    createdAt: user.createdAt || null
});
const findTool = (id) => mongoose.isValidObjectId(id) ? Tool.findById(id) : Tool.findOne({ name: id });
const authPayload = (user, role = user.role || 'user') => ({
    id: String(user._id || 'admin'),
    username: user.username,
    role
});

function requireAuth(req, res, next) {
    try {
        const token = getToken(req);
        if (!token || !JWT_SECRET) return res.status(401).json({ error: 'Authentication required' });
        const auth = jwt.verify(token, JWT_SECRET);
        if (mongoose.isValidObjectId(auth.id)) {
            if (mongoose.connection.readyState !== 1) return res.status(503).json({ error: 'Database unavailable' });
            return User.findById(auth.id, { isActive: 1 }).lean().then((user) => {
                if (!user || user.isActive === false) return res.status(401).json({ error: 'Account is unavailable.' });
                req.auth = auth;
                next();
            }).catch(next);
        }
        req.auth = auth;
        next();
    } catch {
        res.status(401).json({ error: 'Invalid or expired session' });
    }
}

function requireAdmin(req, res, next) {
    requireAuth(req, res, () => {
        if (mongoose.connection.readyState !== 1) return res.status(503).json({ error: 'Database unavailable' });
        const id = userIdFromAuth(req);
        if (!id) return req.auth.role === 'admin' ? next() : res.status(403).json({ error: 'Admin access required' });
        User.findById(id, { role: 1, isActive: 1 }).lean().then((user) => {
            if (!user || user.role !== 'admin' || user.isActive === false) return res.status(403).json({ error: 'Admin access required' });
            req.auth.role = 'admin';
            next();
        }).catch(next);
    });
}

function userIdFromAuth(req) {
    return mongoose.isValidObjectId(req.auth.id) ? new objectId(req.auth.id) : null;
}

function submissionInput(body) {
    const input = {
        name: safeString(body.name, 100),
        category: safeString(body.category, 60),
        tag: safeString(body.tag, 60) || 'COMMUNITY',
        desc: safeString(body.desc || body.shortDescription, 500),
        fullDescription: safeString(body.fullDescription, 5000),
        img: safeString(body.img || body.imageUrl, 2048),
        link: safeString(body.link || body.websiteUrl, 2048),
        features: Array.isArray(body.features) ? body.features.map((item) => safeString(item, 300)).filter(Boolean).slice(0, 30) : [],
        howToUse: Array.isArray(body.howToUse) ? body.howToUse.map((item) => safeString(item, 500)).filter(Boolean).slice(0, 30) : [],
        developerName: safeString(body.developerName, 100),
        developerEmail: safeString(body.developerEmail, 254).toLowerCase()
    };
    if (!input.name || !input.category || !input.desc || !validUrl(input.link, true) || !validUrl(input.img)) {
        return { error: 'Name, category, description, and a valid HTTP(S) website URL are required.' };
    }
    if (input.developerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.developerEmail)) {
        return { error: 'Enter a valid developer email address.' };
    }
    return { input };
}

app.get('/api/health', (req, res) => res.json({
    status: 'OK',
    message: 'AI Hub API is running',
    database: mongoose.connection.readyState === 1
}));

app.get('/api/categories', requireDatabase, asyncRoute(async(req, res) => {
    const categories = await Category.find({}, { _id: 0, key: 1 }).lean();
    res.json(categories.map((category) => category.key).filter(Boolean));
}));
app.post('/api/categories', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const key = safeString(req.body && req.body.key, 60).toLowerCase();
    if (!key) return res.status(400).json({ error: 'Category key required' });
    await Category.updateOne({ key }, { $set: { key, name: key.replace(/\b\w/g, (letter) => letter.toUpperCase()) } }, { upsert: true });
    res.json({ message: 'Category added' });
}));
app.delete('/api/categories/:key', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const key = safeString(req.params.key, 60);
    if (await Tool.exists({ category: key })) return res.status(409).json({ error: 'This category still has tools. Move those tools before removing it.' });
    const result = await Category.deleteOne({ key });
    if (!result.deletedCount) return res.status(404).json({ error: 'Category not found.' });
    res.json({ message: 'Category removed.' });
}));

app.get('/api/tools', requireDatabase, asyncRoute(async(req, res) => {
    const search = safeString(req.query.search, 120);
    const category = safeString(req.query.category, 60);
    const filters = [];
    if (search) {
        const pattern = new RegExp(escapeRegex(search), 'i');
        filters.push({
            $or: ['name', 'category', 'tag', 'desc', 'keywords'].map((field) => ({
                [field]: pattern
            }))
        });
    }
    if (category && category !== 'all') filters.push({ category });
    let query = Tool.find(filters.length ? { $and: filters } : {}).sort({ name: 1 });
    if (req.query.page || req.query.limit) {
        const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
        const limit = Math.min(60, Math.max(1, Number.parseInt(req.query.limit, 10) || 24));
        query = query.skip((page - 1) * limit).limit(limit);
    }
    const records = await query.lean();
    const ids = records.map((tool) => String(tool._id));
    const summaries = ids.length ? await Review.aggregate([
        { $match: { toolId: { $in: ids } } },
        { $group: { _id: '$toolId', average: { $avg: '$rating' }, count: { $sum: 1 } } }
    ]) : [];
    const ratingsByTool = new Map(summaries.map((item) => [item._id, item]));
    res.json(records.map((tool) => {
        const summary = ratingsByTool.get(String(tool._id));
        return {...publicTool(tool), ratingAverage: summary ? summary.average : 0, ratingCount: summary ? summary.count : 0 };
    }));
}));
app.get('/api/tools/:id', requireDatabase, asyncRoute(async(req, res) => {
    const tool = await findTool(req.params.id).lean();
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    res.json(publicTool(tool));
}));
app.post('/api/tools', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const { name, category, tag, desc, img, link, howToUse, keywords, features } = req.body || {};
    if (![name, category, tag, desc, img, link].every((value) => safeString(value))) return res.status(400).json({ error: 'Missing required tool fields' });
    if (!validUrl(String(link), true) || !validUrl(String(img), true)) return res.status(400).json({ error: 'Tool image and website must use valid HTTP(S) URLs' });
    const toolName = safeString(name, 100);
    if (await Tool.exists({ name: new RegExp(`^${escapeRegex(toolName)}$`, 'i') })) {
        return res.status(409).json({ error: 'A tool with this name already exists. Edit the existing tool instead.' });
    }
    await Tool.create({
        name: toolName,
        category: safeString(category, 60),
        tag: safeString(tag, 60),
        desc: safeString(desc, 500),
        img: safeString(img, 2048),
        link: safeString(link, 2048),
        howToUse: Array.isArray(howToUse) ? howToUse.map((item) => safeString(item, 500)).filter(Boolean).slice(0, 30) : [],
        keywords: Array.isArray(keywords) ? keywords.map((item) => safeString(item, 100)).filter(Boolean).slice(0, 50) : [],
        features: Array.isArray(features) ? features.map((item) => safeString(item, 300)).filter(Boolean).slice(0, 30) : []
    });
    res.status(201).json({ message: 'Tool added successfully!' });
}));
app.put('/api/tools/:id', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const tool = await findTool(req.params.id);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    const allowed = ['name', 'category', 'tag', 'desc', 'img', 'link', 'howToUse', 'keywords', 'features'];
    const update = {};
    for (const key of allowed)
        if (req.body && req.body[key] !== undefined) update[key] = req.body[key];
    if ((update.link && !validUrl(update.link, true)) || (update.img && !validUrl(update.img, true))) {
        return res.status(400).json({ error: 'Tool image and website must use valid HTTP(S) URLs' });
    }
    const updated = await Tool.findByIdAndUpdate(tool._id, { $set: update }, { new: true }).lean();
    res.json(publicTool(updated));
}));
app.delete('/api/tools/:id', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const tool = await findTool(req.params.id);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    await Tool.deleteOne({ _id: tool._id });
    res.json({ message: 'Tool deleted successfully!' });
}));

app.get('/api/stats', requireDatabase, asyncRoute(async(req, res) => {
    const visit = await Visit.findOneAndUpdate({ _id: 'visits' }, { $inc: { count: 1 } }, { upsert: true, new: true }).lean();
    res.json({
        toolCount: await Tool.countDocuments(),
        categoryCount: await Category.countDocuments(),
        userCount: await User.countDocuments(),
        visitCount: (visit && visit.count) || 1
    });
}));

app.post('/api/register', requireTrustedOrigin, authRateLimit, requireDatabase, asyncRoute(async(req, res) => {
    const username = safeString(req.body && req.body.username, 32);
    const fullName = safeString(req.body && (req.body.fullName || req.body.name), 100) || username;
    const email = safeString(req.body && req.body.email, 254).toLowerCase();
    const mobile = safeString(req.body && (req.body.mobile || req.body.phone), 30);
    const password = typeof(req.body && req.body.password) === 'string' ? req.body.password : '';
    if (!/^[\p{L}\p{N}_.-]{3,32}$/u.test(username)) return res.status(400).json({ error: 'Username must be 3–32 letters, numbers, dots, underscores, or hyphens.' });
    if (process.env.ADMIN_USERNAME && username.toLowerCase() === process.env.ADMIN_USERNAME.toLowerCase()) return res.status(409).json({ error: 'That username is reserved.' });
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
    if (!/^[+()\d .-]{7,30}$/.test(mobile)) return res.status(400).json({ error: 'Enter a valid mobile number.' });
    if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Password must be 8–128 characters.' });
    const existing = await User.findOne({ $or: [{ username: new RegExp(`^${escapeRegex(username)}$`, 'i') }, { email }] });
    if (existing) return res.status(409).json({ error: 'That username or email is already registered.' });
    const user = await User.create({
        username,
        fullName,
        email,
        mobile,
        password: await bcrypt.hash(password, 12),
        role: 'user',
        savedToolIds: [],
        createdAt: new Date()
    });
    res.status(201).json({ message: 'Registration successful!', user: publicUser(user) });
}));

app.post('/api/login', requireTrustedOrigin, authRateLimit, requireDatabase, asyncRoute(async(req, res) => {
    const identifier = safeString(req.body && (req.body.identifier || req.body.username || req.body.email), 254);
    const password = typeof(req.body && req.body.password) === 'string' ? req.body.password : '';
    if (!identifier || !password) return res.status(400).json({ error: 'Email, username, or user ID and password are required.' });
    const isAdmin = Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD) &&
        identifier.toLowerCase() === process.env.ADMIN_USERNAME.toLowerCase() &&
        password === process.env.ADMIN_PASSWORD;
    const identifiers = [{ username: new RegExp(`^${escapeRegex(identifier)}$`, 'i') }, { email: identifier.toLowerCase() }];
    if (mongoose.isValidObjectId(identifier)) identifiers.push({ _id: new objectId(identifier) });
    const user = isAdmin ? { username: process.env.ADMIN_USERNAME, role: 'admin' } : await User.findOne({ $or: identifiers });
    if (!user || user.isActive === false || (!isAdmin && !(await bcrypt.compare(password, user.password || '')))) {
        return res.status(401).json({ error: 'Invalid credentials' });
    }
    if (!JWT_SECRET || JWT_SECRET.length < 32) return res.status(500).json({ error: 'Authentication is not configured with a sufficiently strong JWT secret.' });
    const token = jwt.sign(authPayload(user, isAdmin ? 'admin' : user.role), JWT_SECRET, { expiresIn: '7d' });
    res.cookie('aihub_token', token, {
        httpOnly: true,
        sameSite: 'lax',
        secure: process.env.NODE_ENV === 'production',
        maxAge: 604800000,
        path: '/'
    });
    res.json({ message: isAdmin ? 'Admin login successful!' : 'Login successful!', redirect: isAdmin ? '/admin' : '/dashboard', user: isAdmin ? { username: user.username, role: 'admin' } : publicUser(user) });
}));

app.get('/api/me', (req, res, next) => getToken(req) ? requireAuth(req, res, next) : res.json(null), requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.json({ username: req.auth.username, role: 'admin', id: 'admin' });
    const user = await User.findById(id).lean();
    if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
    res.json(publicUser(user));
}));
app.put('/api/me', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.status(403).json({ error: 'Administrator profile cannot be edited here.' });
    const update = {};
    if (req.body && req.body.fullName !== undefined) {
        const fullName = safeString(req.body.fullName, 100);
        if (!fullName) return res.status(400).json({ error: 'Name cannot be empty.' });
        update.fullName = fullName;
    }
    if (req.body && req.body.mobile !== undefined) {
        const mobile = safeString(req.body.mobile, 30);
        if (mobile && !/^[+()\d .-]{7,30}$/.test(mobile)) return res.status(400).json({ error: 'Enter a valid mobile number.' });
        update.mobile = mobile;
    }
    const user = await User.findByIdAndUpdate(id, { $set: update }, { new: true }).lean();
    if (!user) return res.status(404).json({ error: 'Account not found.' });
    res.json(publicUser(user));
}));
app.post('/api/me/password', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.status(403).json({ error: 'Administrator password is managed through the configured environment.' });
    const currentPassword = typeof(req.body && req.body.currentPassword) === 'string' ? req.body.currentPassword : '';
    const newPassword = typeof(req.body && req.body.newPassword) === 'string' ? req.body.newPassword : '';
    const user = await User.findById(id).lean();
    if (!user || !(await bcrypt.compare(currentPassword, user.password || ''))) return res.status(400).json({ error: 'Current password is incorrect.' });
    if (newPassword.length < 8 || newPassword.length > 128) return res.status(400).json({ error: 'New password must be 8–128 characters.' });
    await User.updateOne({ _id: id }, { $set: { password: await bcrypt.hash(newPassword, 12) } });
    res.json({ message: 'Password updated.' });
}));
app.get('/api/me/activity', requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.json({ reviews: [], comments: [] });
    const [reviews, comments] = await Promise.all([
        Review.find({ userId: id }).sort({ updatedAt: -1 }).limit(50).lean(),
        Comment.find({ userId: String(id) }).sort({ createdAt: -1 }).limit(50).lean()
    ]);
    res.json({
        reviews: reviews.map(({ _id, toolId, rating, updatedAt }) => ({ id: String(_id), toolId, rating, updatedAt })),
        comments: comments.map(({ _id, toolId, text, createdAt }) => ({ id: String(_id), toolId, text, createdAt }))
    });
}));
app.post('/api/logout', requireTrustedOrigin, (req, res) => {
    res.clearCookie('aihub_token', { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' });
    res.json({ message: 'Logged out' });
});

app.get('/api/saved-tools', requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.json([]);
    const user = await User.findById(id, { savedToolIds: 1 }).lean();
    const ids = (user && user.savedToolIds || []).filter(mongoose.isValidObjectId);
    const tools = await Tool.find({ _id: { $in: ids.map((item) => new objectId(item)) } }).lean();
    res.json(tools.map(publicTool));
}));
app.post('/api/saved-tools/:toolId', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.status(400).json({ error: 'Administrator accounts cannot save tools.' });
    const tool = await findTool(req.params.toolId);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    await User.updateOne({ _id: id }, { $addToSet: { savedToolIds: String(tool._id) } });
    res.json({ saved: true });
}));
app.delete('/api/saved-tools/:toolId', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const id = userIdFromAuth(req);
    if (!id) return res.status(400).json({ error: 'Administrator accounts do not have saved tools.' });
    const tool = await findTool(req.params.toolId);
    if (tool) await User.updateOne({ _id: id }, { $pull: { savedToolIds: String(tool._id) } });
    res.json({ saved: false });
}));

app.get('/api/tools/:id/reviews', requireDatabase, asyncRoute(async(req, res) => {
    const tool = await findTool(req.params.id);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    const toolId = String(tool._id);
    const [reviews, summary] = await Promise.all([
        Review.find({ toolId }).sort({ updatedAt: -1 }).select('username rating createdAt updatedAt').lean(),
        Review.aggregate([{ $match: { toolId } }, { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } }])
    ]);
    const current = summary[0] || { average: 0, count: 0 };
    res.json({ average: current.average, count: current.count, reviews });
}));
app.post('/api/tools/:id/reviews', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const userId = userIdFromAuth(req);
    const rating = Number(req.body && req.body.rating);
    if (!userId) return res.status(403).json({ error: 'Administrator accounts cannot submit ratings.' });
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ error: 'Rating must be a whole number from 1 to 5.' });
    const tool = await findTool(req.params.id);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    await Review.findOneAndUpdate({ userId, toolId: String(tool._id) }, { $set: { userId, toolId: String(tool._id), username: req.auth.username, rating } }, { upsert: true, new: true, runValidators: true });
    res.json({ message: 'Your rating has been saved.' });
}));

app.get('/api/tools/:id/comments', requireDatabase, asyncRoute(async(req, res) => {
    const tool = await findTool(req.params.id);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    const comments = await Comment.find({ toolId: String(tool._id) }).sort({ createdAt: -1 }).lean();
    res.json(comments.map(({ _id, username, userId, text, sentiment, createdAt }) => ({ id: String(_id), username, userId, text, sentiment, createdAt })));
}));
app.post('/api/tools/:id/comments', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const text = safeString(req.body && req.body.text, 2000);
    if (!text) return res.status(400).json({ error: 'Comment cannot be empty.' });
    const sentiment = safeString(req.body && req.body.sentiment, 20) || 'general';
    if (!['general', 'positive', 'negative'].includes(sentiment)) return res.status(400).json({ error: 'Comment type must be general, positive, or negative.' });
    const tool = await findTool(req.params.id);
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    const comment = await Comment.create({
        userId: req.auth.id,
        username: req.auth.username,
        toolId: String(tool._id),
        text,
        sentiment
    });
    res.status(201).json({ id: String(comment._id), username: comment.username, userId: comment.userId, text: comment.text, sentiment: comment.sentiment, createdAt: comment.createdAt });
}));
app.patch('/api/comments/:id', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const text = safeString(req.body && req.body.text, 2000);
    if (!text) return res.status(400).json({ error: 'Comment cannot be empty.' });
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });
    if (req.auth.role !== 'admin' && comment.userId !== req.auth.id) return res.status(403).json({ error: 'You can only edit your own comments.' });
    comment.text = text;
    if (req.body && req.body.sentiment !== undefined) {
        const sentiment = safeString(req.body.sentiment, 20);
        if (!['general', 'positive', 'negative'].includes(sentiment)) return res.status(400).json({ error: 'Comment type must be general, positive, or negative.' });
        comment.sentiment = sentiment;
    }
    await comment.save();
    res.json({ id: String(comment._id), username: comment.username, userId: comment.userId, text: comment.text, sentiment: comment.sentiment, createdAt: comment.createdAt });
}));
app.delete('/api/comments/:id', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const comment = await Comment.findById(req.params.id);
    if (!comment) return res.status(404).json({ error: 'Comment not found.' });
    if (req.auth.role !== 'admin' && comment.userId !== req.auth.id) return res.status(403).json({ error: 'You can only delete your own comments.' });
    await comment.deleteOne();
    res.json({ message: 'Comment deleted.' });
}));

app.get('/api/submissions', requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const userId = userIdFromAuth(req);
    if (!userId) return res.json([]);
    const submissions = await Submission.find({ userId }).sort({ createdAt: -1 }).lean();
    res.json(submissions);
}));
app.post('/api/submissions', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const userId = userIdFromAuth(req);
    if (!userId) return res.status(403).json({ error: 'Administrator accounts cannot submit community tools.' });
    const { input, error } = submissionInput(req.body || {});
    if (error) return res.status(400).json({ error });
    const submission = await Submission.create({...input, userId, username: req.auth.username, status: 'pending' });
    res.status(201).json({ message: 'Your tool was submitted for review.', submission });
}));
app.put('/api/submissions/:id', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const userId = userIdFromAuth(req);
    const submission = userId ? await Submission.findOne({ _id: req.params.id, userId }) : null;
    if (!submission) return res.status(404).json({ error: 'Submission not found.' });
    if (submission.status !== 'pending') return res.status(409).json({ error: 'Only pending submissions can be edited.' });
    const { input, error } = submissionInput(req.body || {});
    if (error) return res.status(400).json({ error });
    Object.assign(submission, input);
    await submission.save();
    res.json(submission);
}));
app.get('/api/admin/stats', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const [totalUsers, totalTools, pendingSubmissions, approvedSubmissions, rejectedSubmissions, totalComments, totalReviews] = await Promise.all([
        User.countDocuments(), Tool.countDocuments(), Submission.countDocuments({ status: 'pending' }),
        Submission.countDocuments({ status: 'approved' }), Submission.countDocuments({ status: 'rejected' }),
        Comment.countDocuments(), Review.countDocuments()
    ]);
    res.json({ totalUsers, totalTools, pendingSubmissions, approvedSubmissions, rejectedSubmissions, totalComments, totalReviews });
}));
app.get('/api/admin/submissions', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    res.json(await Submission.find().sort({ createdAt: -1 }).lean());
}));
app.get('/api/admin/comments', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const comments = await Comment.find().sort({ createdAt: -1 }).limit(200).lean();
    res.json(comments.map(({ _id, username, toolId, text, sentiment, createdAt }) => ({ id: String(_id), username, toolId, text, sentiment, createdAt })));
}));
app.delete('/api/admin/comments/:id', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const result = await Comment.deleteOne({ _id: req.params.id });
    if (!result.deletedCount) return res.status(404).json({ error: 'Comment not found.' });
    res.json({ message: 'Comment removed.' });
}));
app.put('/api/admin/submissions/:id', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const status = safeString(req.body && req.body.status, 20).toLowerCase();
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Status must be approved or rejected.' });
    const submission = await Submission.findById(req.params.id);
    if (!submission) return res.status(404).json({ error: 'Submission not found.' });
    if (submission.status !== 'pending') return res.status(409).json({ error: 'This submission has already been reviewed.' });
    const reviewingUserId = userIdFromAuth(req);
    if (reviewingUserId && submission.userId.equals(reviewingUserId)) return res.status(403).json({ error: 'Administrators cannot approve their own submissions.' });
    const reviewNote = safeString(req.body && req.body.reviewNote, 1000);
    if (status === 'approved') {
        const duplicate = await Tool.findOne({ name: new RegExp(`^${escapeRegex(submission.name)}$`, 'i') }).lean();
        if (duplicate) return res.status(409).json({ error: 'A tool with this name already exists. Resolve the duplicate before approving.' });
        const tool = await Tool.create({
            name: submission.name,
            category: submission.category,
            tag: submission.tag,
            desc: submission.desc,
            fullDescription: submission.fullDescription,
            img: submission.img,
            link: submission.link,
            features: submission.features,
            howToUse: submission.howToUse,
            keywords: [],
            submissionId: String(submission._id)
        });
        submission.toolId = String(tool._id);
    }
    submission.status = status;
    submission.reviewNote = reviewNote;
    await submission.save();
    res.json({ message: `Submission ${status}.`, submission });
}));
app.get('/api/admin/users', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const search = safeString(req.query.search, 100);
    const filter = search ? {
        $or: ['username', 'fullName', 'email'].map((field) => ({
            [field]: new RegExp(escapeRegex(search), 'i')
        }))
    } : {};
    const users = await User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    res.json(users.map(publicUser));
}));
app.patch('/api/admin/users/:id', requireTrustedOrigin, requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const update = {};
    if (req.body && req.body.role !== undefined) {
        if (!['user', 'admin'].includes(req.body.role)) return res.status(400).json({ error: 'Role must be user or admin.' });
        update.role = req.body.role;
    }
    if (req.body && req.body.isActive !== undefined) {
        if (typeof req.body.isActive !== 'boolean') return res.status(400).json({ error: 'Account status must be a boolean.' });
        update.isActive = req.body.isActive;
    }
    if (!Object.keys(update).length) return res.status(400).json({ error: 'No supported user changes provided.' });
    const user = await User.findByIdAndUpdate(req.params.id, { $set: update }, { new: true }).lean();
    if (!user) return res.status(404).json({ error: 'User not found.' });
    res.json(publicUser(user));
}));

app.post('/api/like', requireTrustedOrigin, requireAuth, requireDatabase, asyncRoute(async(req, res) => {
    const name = safeString(req.body && req.body.name, 100);
    if (!name) return res.status(400).json({ error: 'Tool name required.' });
    const result = await Tool.updateOne({ name }, { $inc: { likes: 1 } });
    if (!result.matchedCount) return res.status(404).json({ error: 'Tool not found' });
    res.json({ success: true });
}));
app.post('/api/bookmark', requireTrustedOrigin, requireAuth, (req, res) => res.status(410).json({ error: 'Use the saved-tools endpoint.' }));

app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../frontend/dist/index.html')));
app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);
    const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500;
    const message = status === 413 ? 'Request body too large.' : status === 400 ? 'Invalid request body.' : 'Internal server error';
    res.status(status).json({ error: message });
});

async function connectDatabase(uri = MONGODB_URI) {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    return mongoose.connection;
}

if (require.main === module) {
    connectDatabase().then(() => console.log('Connected to MongoDB')).catch((error) => {
        console.error(`MongoDB connection failed: ${error.message}`);
    });
    app.listen(PORT, () => console.log(`AI Hub server running on port ${PORT}`));
}

module.exports = { app, connectDatabase, mongoose, models: { Tool, User, Category, Visit, Submission, Review, Comment } };