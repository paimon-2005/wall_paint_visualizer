// End-to-end auth smoke test against a running API (default http://127.0.0.1:4000).
// Usage: npm run smoke
const BASE = process.env.API_BASE ?? 'http://127.0.0.1:4000/api/v1';

let failures = 0;
function check(name, condition, extra = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? ` -> ${extra}` : ''}`);
}

async function call(path, { method = 'GET', body, token, cookie } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = `Bearer ${token}`;
  if (cookie) headers.cookie = cookie;
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  const setCookie = res.headers.getSetCookie?.() ?? [];
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json, setCookie };
}

function refreshCookieFrom(setCookie) {
  const raw = setCookie.find((c) => c.startsWith('swp_refresh='));
  return raw ? raw.split(';')[0] : undefined;
}

const email = `smoke_${Date.now()}@example.com`;
const password = 'SmokePass123';

const health = await call('/health');
check('health returns 200', health.status === 200, JSON.stringify(health.json.data));
check('database connected', health.json.data?.database === 'connected');

const badRegister = await call('/auth/register', {
  method: 'POST',
  body: { name: 'A', email: 'not-an-email', password: 'short' },
});
check('register rejects invalid input', badRegister.status === 400, badRegister.json.error?.code);
check(
  'validation details are field based',
  Array.isArray(badRegister.json.error?.details) && badRegister.json.error.details.length >= 3,
);

const registered = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Smoke User', email, password },
});
check('register returns 201', registered.status === 201, registered.json.error?.message);
check('register returns access token', typeof registered.json.data?.accessToken === 'string');
check('register sets httpOnly refresh cookie', Boolean(refreshCookieFrom(registered.setCookie)));
check('refresh cookie is httpOnly', registered.setCookie.some((c) => /HttpOnly/i.test(c)));
check('role defaults to user', registered.json.data?.user?.role === 'user');

const duplicate = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Smoke User', email, password },
});
check('duplicate email is rejected', duplicate.status === 409, duplicate.json.error?.code);

const wrongLogin = await call('/auth/login', {
  method: 'POST',
  body: { email, password: 'WrongPass123' },
});
check('wrong password is rejected', wrongLogin.status === 401);

const login = await call('/auth/login', { method: 'POST', body: { email, password } });
check('login returns 200', login.status === 200, login.json.error?.message);
const accessToken = login.json.data?.accessToken;

const me = await call('/auth/me', { token: accessToken });
check('GET /auth/me works with bearer token', me.status === 200 && me.json.data?.user?.email === email);

const noToken = await call('/auth/me');
check('GET /auth/me without token is 401', noToken.status === 401);

const profile = await call('/users/me', { token: accessToken });
check('GET /users/me works', profile.status === 200);

const patched = await call('/users/me', {
  method: 'PATCH',
  body: { name: 'Smoke Renamed' },
  token: accessToken,
});
check('PATCH /users/me updates name', patched.status === 200 && patched.json.data?.user?.name === 'Smoke Renamed');

const forbidden = await call('/users', { token: accessToken });
check('non-admin cannot list users', forbidden.status === 403, forbidden.json.error?.code);

const cookie = refreshCookieFrom(login.setCookie);
const refreshed = await call('/auth/refresh', { method: 'POST', cookie });
check('refresh returns a new access token', refreshed.status === 200 && typeof refreshed.json.data?.accessToken === 'string');
check('refresh rotates the cookie', refreshCookieFrom(refreshed.setCookie) !== cookie);

const replay = await call('/auth/refresh', { method: 'POST', cookie });
check('used refresh token is rejected', replay.status === 401);

const cookie2 = refreshCookieFrom(refreshed.setCookie);
const logout = await call('/auth/logout', { method: 'POST', cookie: cookie2 });
check('logout returns 200', logout.status === 200);
check('logout clears the cookie', logout.setCookie.some((c) => /swp_refresh=;/.test(c) || /Expires=Thu, 01 Jan 1970/i.test(c)));

const afterLogout = await call('/auth/refresh', { method: 'POST', cookie: cookie2 });
check('refresh after logout fails', afterLogout.status === 401);

const missing = await call('/does-not-exist');
check('unknown route returns 404 JSON', missing.status === 404 && missing.json.error?.code === 'NOT_FOUND');

// ---- Phase 2: public catalogue and settings ----
const colors = await call('/colors?limit=5');
check('colours list is public', colors.status === 200 && Array.isArray(colors.json.data?.items));
check('colours list is paginated to 5', colors.json.data?.items?.length <= 5);
check('seed has at least 20 colours', (colors.json.data?.pagination?.total ?? 0) >= 20, `total=${colors.json.data?.pagination?.total}`);
check('colour has an uppercase hex', /^#[0-9A-F]{6}$/.test(colors.json.data?.items?.[0]?.hex ?? ''));

const warm = await call('/colors?category=warm&limit=100');
check('colour category filter works', warm.status === 200 && warm.json.data.items.every((c) => c.category === 'warm'));

const searched = await call('/colors?search=teal');
check('colour search works', searched.status === 200 && searched.json.data.items.length >= 1);

const inactivePublic = await call('/colors?includeInactive=true');
check('public colour list hides inactive rows from everyone else', inactivePublic.status === 403);

const patterns = await call('/patterns?limit=100');
check('patterns list is public', patterns.status === 200 && Array.isArray(patterns.json.data?.items));
check('seed has at least 10 patterns', (patterns.json.data?.pagination?.total ?? 0) >= 10, `total=${patterns.json.data?.pagination?.total}`);
check('pattern slugs are unique', new Set(patterns.json.data.items.map((p) => p.slug)).size === patterns.json.data.items.length);

const tile = await fetch(`${BASE.replace('/api/v1', '')}${patterns.json.data.items[0]?.imageUrl}`);
check('pattern tile image is served', tile.status === 200 && /svg/.test(tile.headers.get('content-type') ?? ''), tile.headers.get('content-type'));
check('pattern tile is readable cross origin', tile.headers.get('cross-origin-resource-policy') === 'cross-origin');

const settings = await call('/settings');
check('settings are public', settings.status === 200 && typeof settings.json.data?.values?.siteName === 'string');

const badSettings = await call('/settings', { method: 'PATCH', body: { siteName: 'X' } });
check('settings update needs an admin token', badSettings.status === 401);

// ---- Phase 3: uploads and projects ----
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64',
);

async function upload(token, bytes, type, fileName) {
  const form = new FormData();
  form.append('image', new Blob([bytes], { type }), fileName);
  const res = await fetch(`${BASE}/uploads`, {
    method: 'POST',
    headers: token ? { authorization: `Bearer ${token}` } : {},
    body: form,
  });
  const json = await res.json().catch(() => ({}));
  return { status: res.status, json };
}

const anonUpload = await upload(undefined, png, 'image/png', 'room.png');
check('upload needs a bearer token', anonUpload.status === 401);

const badMime = await upload(accessToken, Buffer.from('not an image'), 'text/plain', 'notes.png');
check('upload rejects a non image MIME type', badMime.status === 400, badMime.json.error?.message);

const fakePng = await upload(accessToken, Buffer.from('this is not a png'), 'image/png', 'fake.png');
check('upload rejects bytes that are not an image', fakePng.status === 400);

const bigPng = await upload(accessToken, Buffer.alloc(6 * 1024 * 1024, 1), 'image/png', 'big.png');
check('upload rejects a file above 5 MB', bigPng.status === 413, bigPng.json.error?.code);

const uploaded = await upload(accessToken, png, 'image/png', 'room.png');
check('upload returns 201', uploaded.status === 201, uploaded.json.error?.message);
const imageUrl = uploaded.json.data?.upload?.url;
check(
  'upload is stored in the user folder',
  typeof imageUrl === 'string' && /^\/uploads\/[a-f0-9]{24}\//.test(imageUrl),
  imageUrl,
);
check(
  'image size is read from the bytes',
  uploaded.json.data?.upload?.width === 1 && uploaded.json.data?.upload?.height === 1,
);

const servedImage = await fetch(`${BASE.replace('/api/v1', '')}${imageUrl}`);
check(
  'uploaded photo is served back',
  servedImage.status === 200 && servedImage.headers.get('content-type') === 'image/png',
  servedImage.headers.get('content-type'),
);

const otherEmail = `smoke_other_${Date.now()}@example.com`;
const otherUser = await call('/auth/register', {
  method: 'POST',
  body: { name: 'Other User', email: otherEmail, password },
});
check('second user is created for ownership checks', otherUser.status === 201);
const otherToken = otherUser.json.data?.accessToken;

const createdProject = await call('/projects', {
  method: 'POST',
  body: { name: 'Smoke Room', imageUrl },
  token: accessToken,
});
check('project is created from the upload', createdProject.status === 201, createdProject.json.error?.message);
check('project keeps the real image size', createdProject.json.data?.project?.image?.width === 1);
const projectId = createdProject.json.data?.project?.id;

const outsideImage = await call('/projects', {
  method: 'POST',
  body: { name: 'Bad Room', imageUrl: '/static/patterns/chevron.svg' },
  token: accessToken,
});
check('project rejects an image outside the user uploads', outsideImage.status === 400);

const projectList = await call('/projects', { token: accessToken });
check('project list returns the new room', projectList.status === 200 && projectList.json.data?.items?.length >= 1);

const walls = [
  {
    tool: 'polygon',
    points: [
      { x: 0.1, y: 0.1 },
      { x: 0.6, y: 0.1 },
      { x: 0.6, y: 0.5 },
    ],
  },
];
const patchedProject = await call(`/projects/${projectId}`, {
  method: 'PATCH',
  body: { walls },
  token: accessToken,
});
check('walls are saved with the project', patchedProject.status === 200 && patchedProject.json.data?.project?.walls?.length === 1);

const thinPolygon = await call(`/projects/${projectId}`, {
  method: 'PATCH',
  body: { walls: [{ tool: 'polygon', points: [{ x: 0.1, y: 0.1 }, { x: 0.2, y: 0.2 }] }] },
  token: accessToken,
});
check('a polygon with fewer than 3 points is rejected', thinPolygon.status === 400);

const unknownColour = await call(`/projects/${projectId}`, {
  method: 'PATCH',
  body: { colorId: '0123456789abcdef01234567' },
  token: accessToken,
});
check('project rejects an unknown colour', unknownColour.status === 400);

const foreignRead = await call(`/projects/${projectId}`, { token: otherToken });
check('another user cannot read the project', foreignRead.status === 404);

const foreignWrite = await call(`/projects/${projectId}`, {
  method: 'PATCH',
  body: { name: 'Changed by someone else' },
  token: otherToken,
});
check('another user cannot change the project', foreignWrite.status === 404);

const deletedProject = await call(`/projects/${projectId}`, { method: 'DELETE', token: accessToken });
check('project can be deleted', deletedProject.status === 200 && deletedProject.json.data?.deleted === true);

const goneProject = await call(`/projects/${projectId}`, { token: accessToken });
check('deleted project returns 404', goneProject.status === 404);

const goneImage = await fetch(`${BASE.replace('/api/v1', '')}${imageUrl}`);
check('deleting the project removes its photo', goneImage.status === 404);

// Optional: admin checks run when admin credentials are supplied.
const adminEmail = process.env.ADMIN_EMAIL ?? 'admin@wallpaint.local';
const adminPassword = process.env.ADMIN_PASSWORD ?? 'AdminPass123';
const adminLogin = await call('/auth/login', {
  method: 'POST',
  body: { email: adminEmail, password: adminPassword },
});
check('admin login works', adminLogin.status === 200 && adminLogin.json.data?.user?.role === 'admin', adminLogin.json.error?.message);

if (adminLogin.status === 200) {
  const adminToken = adminLogin.json.data?.accessToken;
  const userList = await call('/users?page=1&limit=5', { token: adminToken });
  check('admin can list users with pagination', userList.status === 200 && Array.isArray(userList.json.data?.items), `total=${userList.json.data?.pagination?.total}`);

  const badQuery = await call('/users?limit=1000', { token: adminToken });
  check('admin list rejects limit above 100', badQuery.status === 400);

  const adminMe = await call('/users/me', { token: adminToken });
  check('admin profile loads', adminMe.status === 200);

  // ---- Phase 2: admin catalogue CRUD ----
  const stamp = Date.now();
  const newColor = { name: `Smoke Colour ${stamp}`, hex: '#12ab3c', category: 'warm', finish: 'satin', code: 'SMK-1' };

  const userCreate = await call('/colors', { method: 'POST', body: newColor, token: accessToken });
  check('non-admin cannot create a colour', userCreate.status === 403, userCreate.json.error?.code);

  const badHex = await call('/colors', { method: 'POST', body: { ...newColor, hex: 'red' }, token: adminToken });
  check('colour create rejects a bad hex', badHex.status === 400);

  const createdColor = await call('/colors', { method: 'POST', body: newColor, token: adminToken });
  check('admin can create a colour', createdColor.status === 201, createdColor.json.error?.message);
  check('hex is stored uppercase', createdColor.json.data?.color?.hex === '#12AB3C', createdColor.json.data?.color?.hex);
  const colorId = createdColor.json.data?.color?.id;

  const duplicateColor = await call('/colors', { method: 'POST', body: newColor, token: adminToken });
  check('duplicate colour name is rejected', duplicateColor.status === 409, duplicateColor.json.error?.code);

  const patchedColor = await call(`/colors/${colorId}`, { method: 'PATCH', body: { finish: 'gloss' }, token: adminToken });
  check('admin can update a colour', patchedColor.status === 200 && patchedColor.json.data?.color?.finish === 'gloss');

  const oneColor = await call(`/colors/${colorId}`);
  check('single colour loads by id', oneColor.status === 200 && oneColor.json.data?.color?.id === colorId);

  const badId = await call('/colors/not-an-id');
  check('malformed colour id is rejected', badId.status === 400);

  const hidden = await call(`/colors/${colorId}`, { method: 'PATCH', body: { isActive: false }, token: adminToken });
  check('admin can deactivate a colour', hidden.status === 200 && hidden.json.data?.color?.isActive === false);
  const hiddenPublic = await call(`/colors/${colorId}`);
  check('inactive colour is hidden from the public', hiddenPublic.status === 404);

  const deletedColor = await call(`/colors/${colorId}`, { method: 'DELETE', token: adminToken });
  check('admin can delete a colour', deletedColor.status === 200 && deletedColor.json.data?.deleted === true);
  const goneColor = await call(`/colors/${colorId}`);
  check('deleted colour returns 404', goneColor.status === 404);

  const newPattern = { name: `Smoke Pattern ${stamp}`, category: 'abstract', imageUrl: '/static/patterns/chevron.svg' };
  const userPattern = await call('/patterns', { method: 'POST', body: newPattern, token: accessToken });
  check('non-admin cannot create a pattern', userPattern.status === 403);

  const createdPattern = await call('/patterns', { method: 'POST', body: newPattern, token: adminToken });
  check('admin can create a pattern', createdPattern.status === 201, createdPattern.json.error?.message);
  check('pattern slug comes from the name', createdPattern.json.data?.pattern?.slug === `smoke-pattern-${stamp}`, createdPattern.json.data?.pattern?.slug);
  const patternId = createdPattern.json.data?.pattern?.id;

  const badUrl = await call('/patterns', { method: 'POST', body: { ...newPattern, name: `Bad ${stamp}`, imageUrl: 'javascript:alert(1)' }, token: adminToken });
  check('pattern create rejects a bad image URL', badUrl.status === 400);

  const patchedPattern = await call(`/patterns/${patternId}`, { method: 'PATCH', body: { name: 'Smoke Pattern Renamed' }, token: adminToken });
  check('admin can update a pattern', patchedPattern.status === 200 && patchedPattern.json.data?.pattern?.name === 'Smoke Pattern Renamed');

  const deletedPattern = await call(`/patterns/${patternId}`, { method: 'DELETE', token: adminToken });
  check('admin can delete a pattern', deletedPattern.status === 200 && deletedPattern.json.data?.deleted === true);

  const patchedSettings = await call('/settings', { method: 'PATCH', body: { defaultPatternOpacity: 0.6 }, token: adminToken });
  check('admin can update settings', patchedSettings.status === 200 && patchedSettings.json.data?.values?.defaultPatternOpacity === 0.6);

  const restoredSettings = await call('/settings', { method: 'PATCH', body: { defaultPatternOpacity: 0.85 }, token: adminToken });
  check('settings can be restored', restoredSettings.status === 200 && restoredSettings.json.data?.values?.defaultPatternOpacity === 0.85);

  const unknownSetting = await call('/settings', { method: 'PATCH', body: { madeUpKey: 1 }, token: adminToken });
  check('unknown setting key is rejected', unknownSetting.status === 400);

  const outOfRange = await call('/settings', { method: 'PATCH', body: { maxUploadSizeMb: 9 }, token: adminToken });
  check('setting value out of range is rejected', outOfRange.status === 400);

  // ---- Phase 4: blend mode, opacity, finish and pattern overlay ----
  const catalogueColors = await call('/colors?limit=100');
  const cataloguePatterns = await call('/patterns?limit=100');
  const sampleColorId = catalogueColors.json.data.items[0].id;
  const samplePatternId = cataloguePatterns.json.data.items[0].id;

  const paintUpload = await upload(accessToken, png, 'image/png', 'paint-room.png');
  const paintProject = await call('/projects', {
    method: 'POST',
    body: { name: 'Paint Options Room', imageUrl: paintUpload.json.data.upload.url },
    token: accessToken,
  });
  check('paint test room is created', paintProject.status === 201, paintProject.json.error?.message);
  const paintProjectId = paintProject.json.data?.project?.id;
  check(
    'new room starts with default paint settings',
    paintProject.json.data?.project?.blendMode === 'multiply' && typeof paintProject.json.data?.project?.finish === 'string',
  );

  const merged = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: {
      walls,
      colorId: sampleColorId,
      patternId: samplePatternId,
      finish: 'gloss',
      opacity: 0.7,
      patternOpacity: 0.5,
      blendMode: 'overlay',
    },
    token: accessToken,
  });
  check(
    'blend mode, opacity, finish and pattern are saved',
    merged.status === 200 &&
      merged.json.data?.project?.blendMode === 'overlay' &&
      merged.json.data?.project?.finish === 'gloss' &&
      merged.json.data?.project?.opacity === 0.7 &&
      merged.json.data?.project?.patternOpacity === 0.5 &&
      merged.json.data?.project?.patternId === samplePatternId,
    merged.json.error?.message,
  );

  const badBlend = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: { blendMode: 'screen' },
    token: accessToken,
  });
  check('unknown blend mode is rejected', badBlend.status === 400);

  const badOpacity = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: { opacity: 2 },
    token: accessToken,
  });
  check('opacity above 1 is rejected', badOpacity.status === 400);

  const unknownPattern = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: { patternId: '0123456789abcdef01234567' },
    token: accessToken,
  });
  check('project rejects an unknown pattern', unknownPattern.status === 400);

  const reloadedProject = await call(`/projects/${paintProjectId}`, { token: accessToken });
  check(
    'paint settings survive a reload',
    reloadedProject.json.data?.project?.blendMode === 'overlay' &&
      reloadedProject.json.data?.project?.finish === 'gloss' &&
      reloadedProject.json.data?.project?.patternId === samplePatternId,
  );

  // ---- Per-wall paint: two walls, two colours ----
  const otherColorId = catalogueColors.json.data.items[1].id;
  const perWall = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: {
      walls: [
        { tool: 'polygon', points: walls[0].points, colorId: sampleColorId, patternId: samplePatternId, blendMode: 'multiply', opacity: 0.9, patternOpacity: 0.6, finish: 'satin' },
        { tool: 'polygon', points: walls[0].points, colorId: otherColorId, patternId: null, blendMode: 'overlay', opacity: 0.7, patternOpacity: 0.5, finish: 'gloss' },
      ],
    },
    token: accessToken,
  });
  const perWallReload = await call(`/projects/${paintProjectId}`, { token: accessToken });
  check(
    'each wall keeps its own colour, pattern, blend, opacity and finish',
    perWall.status === 200 &&
      perWallReload.json.data?.project?.walls?.length === 2 &&
      perWallReload.json.data.project.walls[0].colorId === sampleColorId &&
      perWallReload.json.data.project.walls[0].patternId === samplePatternId &&
      perWallReload.json.data.project.walls[0].finish === 'satin' &&
      perWallReload.json.data.project.walls[1].colorId === otherColorId &&
      perWallReload.json.data.project.walls[1].patternId === null &&
      perWallReload.json.data.project.walls[1].blendMode === 'overlay' &&
      perWallReload.json.data.project.walls[1].opacity === 0.7,
    perWallReload.json.error?.message,
  );

  const badWallColor = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: { walls: [{ tool: 'polygon', points: walls[0].points, colorId: '0123456789abcdef01234567' }] },
    token: accessToken,
  });
  check('a wall with an unknown colour is rejected', badWallColor.status === 400);

  const badWallFinish = await call(`/projects/${paintProjectId}`, {
    method: 'PATCH',
    body: { walls: [{ tool: 'polygon', points: walls[0].points, finish: 'shiny' }] },
    token: accessToken,
  });
  check('a wall with an unknown finish is rejected', badWallFinish.status === 400);

  // ---- Phase 5: favourites ----
  const anonFav = await call('/favourites');
  check('favourites need a token', anonFav.status === 401);

  const addFav = await call(`/favourites/colors/${sampleColorId}`, { method: 'POST', token: accessToken });
  check('a colour can be added to favourites', addFav.status === 200 && addFav.json.data?.colors?.some((c) => c.id === sampleColorId));

  const addAgain = await call(`/favourites/colors/${sampleColorId}`, { method: 'POST', token: accessToken });
  check(
    'adding the same favourite twice keeps one copy',
    addAgain.status === 200 && addAgain.json.data?.colors?.filter((c) => c.id === sampleColorId).length === 1,
  );

  const addFavPattern = await call(`/favourites/patterns/${samplePatternId}`, { method: 'POST', token: accessToken });
  check('a pattern can be added to favourites', addFavPattern.status === 200 && addFavPattern.json.data?.patterns?.some((p) => p.id === samplePatternId));

  const favList = await call('/favourites', { token: accessToken });
  check('favourites list returns colours and patterns', favList.status === 200 && favList.json.data.colors.length >= 1 && favList.json.data.patterns.length >= 1);

  const missingFav = await call('/favourites/colors/0123456789abcdef01234567', { method: 'POST', token: accessToken });
  check('favouriting an unknown colour returns 404', missingFav.status === 404);

  const otherFavs = await call('/favourites', { token: otherToken });
  check('favourites belong to one user only', otherFavs.status === 200 && otherFavs.json.data.colors.length === 0);

  const removeFav = await call(`/favourites/colors/${sampleColorId}`, { method: 'DELETE', token: accessToken });
  check('a favourite colour can be removed', removeFav.status === 200 && !removeFav.json.data?.colors?.some((c) => c.id === sampleColorId));
  await call(`/favourites/patterns/${samplePatternId}`, { method: 'DELETE', token: accessToken });

  // ---- Phase 5: feedback ----
  const shortFeedback = await call('/feedback', { method: 'POST', body: { message: 'too short', rating: 5 }, token: accessToken });
  check('feedback rejects a short message', shortFeedback.status === 400);

  const badRating = await call('/feedback', { method: 'POST', body: { message: 'This is a good test message.', rating: 6 }, token: accessToken });
  check('feedback rejects a rating above 5', badRating.status === 400);

  const createdFeedback = await call('/feedback', {
    method: 'POST',
    body: { message: `Smoke feedback ${Date.now()}`, rating: 4 },
    token: accessToken,
  });
  check('a user can send feedback', createdFeedback.status === 201 && createdFeedback.json.data?.feedback?.status === 'new');
  const feedbackId = createdFeedback.json.data?.feedback?.id;

  const myFeedback = await call('/feedback/me', { token: accessToken });
  check('user sees their own feedback', myFeedback.status === 200 && myFeedback.json.data?.items?.some((f) => f.id === feedbackId));

  const otherFeedback = await call('/feedback/me', { token: otherToken });
  check('feedback is private to its author', otherFeedback.status === 200 && !otherFeedback.json.data?.items?.some((f) => f.id === feedbackId));

  const userInbox = await call('/feedback', { token: accessToken });
  check('non-admin cannot open the feedback inbox', userInbox.status === 403);

  const adminInbox = await call('/feedback?status=new', { token: adminToken });
  check('admin can list feedback by status', adminInbox.status === 200 && adminInbox.json.data?.items?.some((f) => f.id === feedbackId));

  const resolvedFeedback = await call(`/feedback/${feedbackId}`, { method: 'PATCH', body: { status: 'resolved' }, token: adminToken });
  check('admin can change the feedback status', resolvedFeedback.status === 200 && resolvedFeedback.json.data?.feedback?.status === 'resolved');

  const badStatus = await call(`/feedback/${feedbackId}`, { method: 'PATCH', body: { status: 'closed' }, token: adminToken });
  check('unknown feedback status is rejected', badStatus.status === 400);

  // ---- Phase 5: analytics ----
  const summaryForUser = await call('/analytics/summary', { token: accessToken });
  check('non-admin cannot read the analytics summary', summaryForUser.status === 403);

  const track = await call('/analytics/events', { method: 'POST', body: { type: 'image_exported' }, token: accessToken });
  check('an export event is accepted', track.status === 202 && track.json.data?.recorded === true);

  const trackBad = await call('/analytics/events', { method: 'POST', body: { type: 'hack' }, token: accessToken });
  check('unknown analytics event type is rejected', trackBad.status === 400);

  const summary = await call('/analytics/summary', { token: adminToken });
  check('admin can read the analytics summary', summary.status === 200 && typeof summary.json.data?.totals?.projects === 'number');
  check('summary has 14 daily buckets', summary.json.data?.daily?.length === 14, `len=${summary.json.data?.daily?.length}`);
  check('export events are counted', Boolean(summary.json.data?.eventsByType?.some((e) => e.type === 'image_exported' && e.count >= 1)));
  check('top colours list is an array', Array.isArray(summary.json.data?.topColours));

  const deletedPaint = await call(`/projects/${paintProjectId}`, { method: 'DELETE', token: accessToken });
  check('paint test room can be deleted', deletedPaint.status === 200);
}

console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`);
process.exit(failures === 0 ? 0 : 1);
