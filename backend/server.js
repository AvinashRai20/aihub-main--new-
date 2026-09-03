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
const clientUrl = process.env.CLIENT_URL || `http://localhost:${PORT}`;
const toolSchema = new mongoose.Schema({}, { strict: false, collection: 'tools' });
const userSchema = new mongoose.Schema({}, { strict: false, collection: 'users' });
const categorySchema = new mongoose.Schema({}, { strict: false, collection: 'categories' });
const visitSchema = new mongoose.Schema({}, { strict: false, collection: 'visits' });
const Tool = mongoose.model('Tool', toolSchema);
const User = mongoose.model('User', userSchema);
const Category = mongoose.model('Category', categorySchema);
const Visit = mongoose.model('Visit', visitSchema);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: clientUrl, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use('/api', rateLimit({ windowMs: 15 * 60 * 1000, limit: 300 }));

const databaseReady = mongoose.connect(MONGODB_URI).then(() => console.log('Connected to MongoDB')).catch((error) => console.error(`MongoDB connection failed: ${error.message}`));
const requireDatabase = (req, res, next) => mongoose.connection.readyState === 1 ? next() : res.status(503).json({ error: 'Database unavailable' });
const publicTool = (tool) => {
    const data = tool.toObject ? tool.toObject() : {...tool };
    delete data._id;
    delete data.__v;
    return data;
};
const getToken = (req) => req.cookies.aihub_token || (req.headers.authorization || '').replace('Bearer ', '');

function requireAuth(req, res, next) {
    try {
        if (!getToken(req) || !JWT_SECRET) return res.status(401).json({ error: 'Authentication required' });
        req.auth = jwt.verify(getToken(req), JWT_SECRET);
        next();
    } catch { res.status(401).json({ error: 'Invalid or expired session' }); }
}

function requireAdmin(req, res, next) { requireAuth(req, res, () => req.auth.role === 'admin' ? next() : res.status(403).json({ error: 'Admin access required' })); }

function asyncRoute(handler) { return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next); }

app.get('/api/health', (req, res) => res.json({ status: 'OK', message: 'AI Hub API is running', database: mongoose.connection.readyState === 1 }));
app.get('/api/categories', requireDatabase, asyncRoute(async(req, res) => {
    const categories = await Category.find({}, { _id: 0, key: 1 }).lean();
    res.json(categories.map((category) => category.key).filter(Boolean));
}));
app.post('/api/categories', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const key = String((req.body && req.body.key) || '').trim().toLowerCase();
    if (!key) return res.status(400).json({ error: 'Category key required' });
    await Category.updateOne({ key }, { $set: { key, name: key.replace(/\b\w/g, (letter) => letter.toUpperCase()) } }, { upsert: true });
    res.json({ message: 'Category added' });
}));

app.get('/api/tools', requireDatabase, asyncRoute(async(req, res) => {
    const search = String(req.query.search || '').trim();
    const category = String(req.query.category || '').trim();
    const filters = [];
    if (search) filters.push({ $or: [{ name: { $regex: search, $options: 'i' } }, { category: { $regex: search, $options: 'i' } }, { tag: { $regex: search, $options: 'i' } }, { desc: { $regex: search, $options: 'i' } }, { keywords: { $regex: search, $options: 'i' } }] });
    if (category && category !== 'all') filters.push({ category });
    res.json((await Tool.find(filters.length ? { $and: filters } : {}).lean()).map(publicTool));
}));
app.get('/api/tools/:id', requireDatabase, asyncRoute(async(req, res) => {
    const tool = mongoose.isValidObjectId(req.params.id) ? await Tool.findById(req.params.id).lean() : await Tool.findOne({ name: req.params.id }).lean();
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    res.json(publicTool(tool));
}));
app.post('/api/tools', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const { name, category, tag, desc, img, link, howToUse, keywords } = req.body || {};
    if (![name, category, tag, desc, img, link].every((value) => String(value || '').trim())) return res.status(400).json({ error: 'Missing required tool fields' });
    await Tool.updateOne({ name: String(name).trim() }, { $set: { name, category, tag, desc, img, link, howToUse: howToUse || [], keywords: keywords || [] } }, { upsert: true });
    res.status(201).json({ message: 'Tool added successfully!' });
}));
app.put('/api/tools/:id', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const selector = mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : { name: req.params.id };
    const tool = await Tool.findOneAndUpdate(selector, { $set: req.body }, { new: true, runValidators: false }).lean();
    if (!tool) return res.status(404).json({ error: 'Tool not found' });
    res.json(publicTool(tool));
}));
app.delete('/api/tools/:id', requireAdmin, requireDatabase, asyncRoute(async(req, res) => {
    const selector = mongoose.isValidObjectId(req.params.id) ? { _id: req.params.id } : { name: req.params.id };
    const result = await Tool.deleteOne(selector);
    if (!result.deletedCount) return res.status(404).json({ error: 'Tool not found' });
    res.json({ message: 'Tool deleted successfully!' });
}));
app.get('/api/stats', requireDatabase, asyncRoute(async(req, res) => {
    const visit = await Visit.findOneAndUpdate({ _id: 'visits' }, { $inc: { count: 1 } }, { upsert: true, new: true }).lean();
    res.json({ toolCount: await Tool.countDocuments(), categoryCount: await Category.countDocuments(), userCount: 50000 + await User.countDocuments(), visitCount: 100000 + ((visit && visit.count) || 1) });
}));
app.post('/api/like', requireDatabase, asyncRoute(async(req, res) => {
    if (req.body && req.body.name) await Tool.updateOne({ name: req.body.name }, { $inc: { likes: 1 } });
    res.json({ success: true });
}));
app.post('/api/bookmark', (req, res) => res.json({ success: true }));

app.post('/api/register', requireDatabase, asyncRoute(async(req, res) => {
    const username = String((req.body && req.body.username) || '').trim();
    const password = String((req.body && req.body.password) || '');
    if (username.length < 3 || password.length < 8) return res.status(400).json({ error: 'Username must be 3+ characters and password 8+ characters' });
    if (await User.findOne({ username })) return res.status(409).json({ error: 'User already exists' });
    await User.create({ username, email: req.body.email, password: await bcrypt.hash(password, 12), role: 'user' });
    res.status(201).json({ message: 'Registration successful!' });
}));
app.post('/api/login', requireDatabase, asyncRoute(async(req, res) => {
    const username = String((req.body && req.body.username) || '').trim();
    const password = String((req.body && req.body.password) || '');
    const isAdmin = username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD;
    const user = isAdmin ? { username, role: 'admin' } : await User.findOne({ username }).lean();
    if (!user || (!isAdmin && !(await bcrypt.compare(password, user.password || '')))) return res.status(401).json({ error: 'Invalid credentials' });
    if (!JWT_SECRET) return res.status(500).json({ error: 'Authentication is not configured' });
    const token = jwt.sign({ id: String(user._id || 'admin'), username, role: user.role || 'user' }, JWT_SECRET, { expiresIn: '7d' });
    res.cookie('aihub_token', token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', maxAge: 604800000 });
    res.json({ message: isAdmin ? 'Admin Login Successful!' : 'Login successful!', redirect: isAdmin ? '/admin' : '/' });
}));
app.get('/api/me', requireAuth, (req, res) => res.json({ username: req.auth.username, role: req.auth.role }));
app.post('/api/logout', (req, res) => {
    res.clearCookie('aihub_token');
    res.json({ message: 'Logged out' });
});

app.use(express.static(path.join(__dirname, '../frontend/dist')));
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../frontend/dist/index.html')));
app.use((error, req, res, next) => {
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
});
databaseReady.finally(() => app.listen(PORT, () => console.log(`AI Hub server running on port ${PORT}`)));