const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { after, before, test } = require('node:test');

process.env.JWT_SECRET = 'local-test-secret-that-is-long-enough-to-sign-test-tokens';
process.env.ADMIN_USERNAME = 'aihub-test-admin';
process.env.ADMIN_PASSWORD = 'local-test-admin-password';
process.env.CLIENT_URL = 'http://localhost:5173';

const databaseName = `aihub_test_${randomUUID().replace(/-/g, '')}`;
const databaseUri = `mongodb://127.0.0.1:27017/${databaseName}`;
const { app, connectDatabase, mongoose, models } = require('../server');
let server;
let baseUrl;
let ownsTestDatabase = false;
let firstUserToken;
let secondUserToken;
let adminToken;
let toolId;
let commentId;
let submissionId;

async function request(path, { method = 'GET', body, token } = {}) {
    const headers = { origin: process.env.CLIENT_URL };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (token) headers.cookie = `aihub_token=${token}`;
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await response.json();
    return { response, data };
}

function tokenFrom(response) {
    const cookie = response.headers.get('set-cookie') || '';
    const match = cookie.match(/aihub_token=([^;]+)/);
    assert.ok(match, 'login should set an HTTP-only auth cookie');
    return match[1];
}

before(async() => {
    const adminConnection = await mongoose.createConnection('mongodb://127.0.0.1:27017/admin', {
        serverSelectionTimeoutMS: 3000
    }).asPromise();
    try {
        const databases = await adminConnection.db.admin().listDatabases();
        assert.equal(databases.databases.some((database) => database.name === databaseName), false);
        ownsTestDatabase = true;
    } finally {
        await adminConnection.close();
    }

    await connectDatabase(databaseUri);
    await Promise.all([models.Review.init(), models.Submission.init(), models.Comment.init()]);
    const tool = await models.Tool.create({
        name: 'Test Atlas Tool',
        category: 'Research',
        tag: 'RESEARCH',
        desc: 'A tool used only by the isolated integration tests.',
        img: 'https://example.test/logo.png',
        link: 'https://example.test/'
    });
    toolId = String(tool._id);
    await models.Category.create({ key: 'research', name: 'Research' });

    server = app.listen(0);
    await new Promise((resolve, reject) => {
        server.once('listening', resolve);
        server.once('error', reject);
    });
    baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async() => {
    if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    if (mongoose.connection.readyState === 1) {
        if (ownsTestDatabase) await mongoose.connection.dropDatabase();
        await mongoose.disconnect();
    }
});

test('AI Hub core API preserves access boundaries and workflows', async(t) => {
    await t.test('serves existing-style tools, search, categories, and health', async() => {
        const health = await request('/api/health');
        assert.equal(health.response.status, 200);
        assert.equal(health.data.database, true);

        const tools = await request('/api/tools?page=1&limit=10&search=atlas');
        assert.equal(tools.response.status, 200);
        assert.equal(tools.data.length, 1);
        assert.equal(tools.data[0].name, 'Test Atlas Tool');
        assert.equal(tools.data[0].ratingCount, 0);

        const injectionLikeSearch = await request('/api/tools?search=.*');
        assert.deepEqual(injectionLikeSearch.data, []);
        const categories = await request('/api/categories');
        assert.deepEqual(categories.data, ['research']);
    });

    await t.test('registers safely, authenticates by email, and keeps profile data private', async() => {
        const invalid = await request('/api/register', { method: 'POST', body: { username: 'bad', password: 'short' } });
        assert.equal(invalid.response.status, 400);

        const registered = await request('/api/register', {
            method: 'POST',
            body: {
                username: 'testuserone',
                fullName: 'Test User One',
                email: 'one@example.test',
                mobile: '+15555550101',
                password: 'test-password-123'
            }
        });
        assert.equal(registered.response.status, 201);
        assert.equal('password' in registered.data.user, false);

        const duplicate = await request('/api/register', {
            method: 'POST',
            body: {
                username: 'anothername',
                fullName: 'Duplicate User',
                email: 'ONE@example.test',
                mobile: '+15555550102',
                password: 'test-password-123'
            }
        });
        assert.equal(duplicate.response.status, 409);

        const login = await request('/api/login', {
            method: 'POST',
            body: { identifier: 'one@example.test', password: 'test-password-123' }
        });
        assert.equal(login.response.status, 200);
        firstUserToken = tokenFrom(login.response);

        const profile = await request('/api/me', { token: firstUserToken });
        assert.equal(profile.data.email, 'one@example.test');
        assert.equal('password' in profile.data, false);
        const changed = await request('/api/me', {
            method: 'PUT',
            token: firstUserToken,
            body: { fullName: 'Updated User', mobile: '+15555550103' }
        });
        assert.equal(changed.data.fullName, 'Updated User');
        assert.equal(changed.data.mobile, '+15555550103');

        const passwordChange = await request('/api/me/password', {
            method: 'POST',
            token: firstUserToken,
            body: { currentPassword: 'test-password-123', newPassword: 'new-test-password-456' }
        });
        assert.equal(passwordChange.response.status, 200);
        const oldPasswordLogin = await request('/api/login', {
            method: 'POST',
            body: { identifier: 'testuserone', password: 'test-password-123' }
        });
        assert.equal(oldPasswordLogin.response.status, 401);
        const newPasswordLogin = await request('/api/login', {
            method: 'POST',
            body: { identifier: 'testuserone', password: 'new-test-password-456' }
        });
        assert.equal(newPasswordLogin.response.status, 200);
        const idLogin = await request('/api/login', {
            method: 'POST',
            body: { identifier: registered.data.user.id, password: 'new-test-password-456' }
        });
        assert.equal(idLogin.response.status, 200);
    });

    await t.test('keeps saved tools private and duplicate-free per user', async() => {
        const second = await request('/api/register', {
            method: 'POST',
            body: {
                username: 'testusertwo',
                fullName: 'Test User Two',
                email: 'two@example.test',
                mobile: '+15555550104',
                password: 'another-test-password'
            }
        });
        assert.equal(second.response.status, 201);
        const secondLogin = await request('/api/login', {
            method: 'POST',
            body: { identifier: 'testusertwo', password: 'another-test-password' }
        });
        secondUserToken = tokenFrom(secondLogin.response);

        assert.equal((await request(`/api/saved-tools/${toolId}`, { method: 'POST', token: firstUserToken })).response.status, 200);
        await request(`/api/saved-tools/${toolId}`, { method: 'POST', token: firstUserToken });
        const firstSaved = await request('/api/saved-tools', { token: firstUserToken });
        const secondSaved = await request('/api/saved-tools', { token: secondUserToken });
        assert.equal(firstSaved.data.length, 1);
        assert.deepEqual(secondSaved.data, []);
    });

    await t.test('updates a user rating and enforces comment ownership', async() => {
        assert.equal((await request(`/api/tools/${toolId}/reviews`, {
            method: 'POST',
            token: firstUserToken,
            body: { rating: 5 }
        })).response.status, 200);
        await request(`/api/tools/${toolId}/reviews`, {
            method: 'POST',
            token: firstUserToken,
            body: { rating: 4 }
        });
        const ratings = await request(`/api/tools/${toolId}/reviews`);
        assert.equal(ratings.data.count, 1);
        assert.equal(ratings.data.average, 4);

        const created = await request(`/api/tools/${toolId}/comments`, {
            method: 'POST',
            token: firstUserToken,
            body: { text: 'Helpful tool.' }
        });
        assert.equal(created.response.status, 201);
        commentId = created.data.id;
        const forbiddenEdit = await request(`/api/comments/${commentId}`, {
            method: 'PATCH',
            token: secondUserToken,
            body: { text: 'Not my comment.' }
        });
        assert.equal(forbiddenEdit.response.status, 403);
        const edited = await request(`/api/comments/${commentId}`, {
            method: 'PATCH',
            token: firstUserToken,
            body: { text: 'Updated feedback.' }
        });
        assert.equal(edited.data.text, 'Updated feedback.');
        assert.equal((await request('/api/me/activity', { token: firstUserToken })).data.comments.length, 1);
    });

    await t.test('keeps submissions private until an administrator approves them', async() => {
        const submission = await request('/api/submissions', {
            method: 'POST',
            token: firstUserToken,
            body: {
                name: 'Community Test Tool',
                category: 'Research',
                desc: 'A community submission.',
                link: 'https://community.example.test/',
                features: ['Search'],
                howToUse: ['Open the site']
            }
        });
        assert.equal(submission.response.status, 201);
        submissionId = submission.data.submission._id;
        const publicSearch = await request('/api/tools?search=Community%20Test%20Tool');
        assert.deepEqual(publicSearch.data, []);
        assert.equal((await request('/api/submissions', { token: secondUserToken })).data.length, 0);

        const adminLogin = await request('/api/login', {
            method: 'POST',
            body: { identifier: process.env.ADMIN_USERNAME, password: process.env.ADMIN_PASSWORD }
        });
        adminToken = tokenFrom(adminLogin.response);
        const unauthenticatedAdmin = await request('/api/admin/stats');
        assert.equal(unauthenticatedAdmin.response.status, 401);
        const approval = await request(`/api/admin/submissions/${submissionId}`, {
            method: 'PUT',
            token: adminToken,
            body: { status: 'approved' }
        });
        assert.equal(approval.response.status, 200);
        const published = await request('/api/tools?search=Community%20Test%20Tool');
        assert.equal(published.data.length, 1);
        assert.equal(published.data[0].name, 'Community Test Tool');
    });

    await t.test('blocks cross-origin writes and refuses duplicate catalog replacement', async() => {
        const crossOrigin = await fetch(`${baseUrl}/api/register`, {
            method: 'POST',
            headers: { origin: 'https://attacker.example', 'content-type': 'application/json' },
            body: JSON.stringify({ username: 'attacker', email: 'attacker@example.test', mobile: '+15555550105', password: 'valid-test-password' })
        });
        assert.equal(crossOrigin.status, 403);

        const duplicateTool = await request('/api/tools', {
            method: 'POST',
            token: adminToken,
            body: {
                name: 'Test Atlas Tool',
                category: 'Other',
                tag: 'OTHER',
                desc: 'Should not overwrite existing data.',
                img: 'https://example.test/other.png',
                link: 'https://example.test/other'
            }
        });
        assert.equal(duplicateTool.response.status, 409);
        const preserved = await models.Tool.findById(toolId).lean();
        assert.equal(preserved.category, 'Research');

        const deleted = await request(`/api/comments/${commentId}`, { method: 'DELETE', token: secondUserToken });
        assert.equal(deleted.response.status, 403);
        const removed = await request(`/api/comments/${commentId}`, { method: 'DELETE', token: firstUserToken });
        assert.equal(removed.response.status, 200);
    });
});