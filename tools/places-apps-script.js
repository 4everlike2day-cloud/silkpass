/**
 * Веб-приложение таблицы «Узбекистан: что посмотреть» (места по всем городам).
 * Отдаёт список мест боту @w2uz_bot и сайту, принимает голоса и предложения мест.
 *
 * Как установить (один раз):
 * 1. Откройте таблицу «Узбекистан: что посмотреть» → Расширения → Apps Script.
 * 2. Удалите всё в файле Code.gs и вставьте этот код. Сохраните.
 * 3. Слева «Настройки проекта» (шестерёнка) → «Свойства скрипта» → «Добавить свойство»:
 *    название SECRET, значение — любой длинный пароль. Тот же пароль впишете в Cloudflare как PLACES_SECRET.
 * 4. «Начать развёртывание» → «Новое развёртывание» → тип «Веб-приложение».
 *    Выполнять от имени: «Я». Доступ: «Все». «Развернуть», разрешите доступ к таблице.
 * 5. Скопируйте URL веб-приложения (заканчивается на /exec) → в Cloudflare как PLACES_SCRIPT_URL.
 * После правок кода: «Начать развёртывание» → «Управление развёртываниями» → карандаш → версия «Новая».
 *
 * Запросы:
 *   GET  ?action=places                 опубликованные места (для сайта), без пароля
 *   GET  ?action=places&secret=…&all=1  все, кроме скрытых (для бота, пока места в черновиках)
 *   POST {secret, action:'vote', place, uid, v, toggle}   v = 1 (лайк), -1 (дизлайк), 0 (снять голос);
 *        toggle: true — повторный голос тем же знаком снимает голос
 *   POST {secret, action:'suggest', city, name, description, category, link, location, contact}
 *   POST {secret, action:'seen', uid, lang, source, chat}   учёт пользователей бота (лист «Пользователи», создаётся сам);
 *        chat — номер чата для рассылки (хранится только в таблице)
 *   GET  ?action=quiz&secret=…          вопросы викторины со статусом «Опубликовано» (лист «Викторина»), с ответами — только с паролем
 *   GET  ?action=quiztop                топ-10 рейтинга викторины по режимам (ники только тех, кто сам поставил галочку)
 *   POST {secret, action:'quizscore', uid, nick, mode, score, ms, show}   лучший результат игрока в рейтинг
 *        (лист «Викторина: рейтинг», создаётся сам); show:false — убрать игрока из рейтинга режима
 *   POST {secret, action:'quizstat', event, mode, lang, score, src}   событие викторины без личных данных
 *        (лист «Викторина: статистика», создаётся сам)
 *
 * Бот берёт ?action=places — только «Опубликовано» (с 26.11.2026); &all=1 больше никто не использует.
 *
 * Рассылка всем пользователям бота: меню таблицы «Бот» (появляется после обновления страницы).
 *   Один раз: «Свойства скрипта» → свойство BOT_TOKEN = токен бота из @BotFather (тот же, что PLACES_BOT_TOKEN).
 *   Текст и кнопка — на листе «Рассылка» (создаётся сам). Одно и то же сообщение человеку дважды не уходит:
 *   повторный запуск с тем же текстом только дошлёт тем, кому ещё не отправлено.
 *
 * Координаты мест: меню «Бот» → «Координаты: взять из ссылок на карту». Для строк без широты берёт
 *   короткую ссылку maps.app.goo.gl из «Локации», смотрит, куда она ведёт, и пишет широту/долготу.
 *   Нет короткой ссылки — ищет по названию и городу (пометка «по названию — проверить»).
 *   Точку далеко от города помечает «проверить». Уже заполненные строки не трогает.
 *
 * Автодата: когда в листе «Места» у строки появляются ID и Название, а «Добавлено» пустое,
 * onEdit сам ставит сегодняшнюю дату. Работает сразу после сохранения скрипта — развёртывание не нужно.
 */

const PLACES = 'Места'
const VOTES = 'Голоса'
const SUGGEST = 'Предложения'
const CATS = 'Категории'
const USERS = 'Пользователи'
const QUIZ = 'Викторина'
const QUIZ_STATS = 'Викторина: статистика'
const QUIZ_TOP = 'Викторина: рейтинг'
const MAILING = 'Рассылка'
const BRANCHES = 'Филиалы'
const U_CHAT = 7 // лист «Пользователи»: столбец G — номер чата
const U_MAIL = 10 // столбец J — какая рассылка дошла (H–I заняты сводкой)

const json = (obj) => ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON)
const secret = () => PropertiesService.getScriptProperties().getProperty('SECRET') || ''
const clip = (v, n) => String(v == null ? '' : v).trim().slice(0, n)

// Столбцы ищем по началу заголовка, чтобы таблицу можно было расширять, не трогая код.
function columns(sh) {
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String)
  const find = (start) => head.findIndex((h) => h.indexOf(start) === 0) + 1
  return {
    id: find('ID'), city: find('Город'), name: find('Название'), description: find('Описание'), category: find('Категория'),
    link: find('Ссылка'), location: find('Локация'), photo: find('Фото'), likes: find('Лайки'), dislikes: find('Дизлайки'),
    status: find('Статус'), added: find('Добавлено'), lat: find('Широта'), lng: find('Долгота'),
  }
}

// Координата из ячейки: число или текст с запятой («41,31»). Пусто или мусор — null.
function coord(v) {
  const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.').trim())
  return v === '' || !isFinite(n) || n === 0 ? null : Math.round(n * 1e6) / 1e6
}

// Лист «Филиалы»: ID места | Филиал | Широта | Долгота | … → {ID: [{name, lat, lng}]}
function branchesById(ss) {
  const sh = ss.getSheetByName(BRANCHES)
  const out = {}
  if (!sh || sh.getLastRow() < 2) return out
  sh.getRange(2, 1, sh.getLastRow() - 1, 4).getValues().forEach((r) => {
    const id = String(r[0]).trim(), lat = coord(r[2]), lng = coord(r[3])
    if (!id || lat === null || lng === null) return
    ;(out[id] = out[id] || []).push({name: String(r[1]).trim(), lat, lng})
  })
  return out
}

function places(includeDrafts) {
  const ss = SpreadsheetApp.getActive()
  const sh = ss.getSheetByName(PLACES)
  const c = columns(sh)
  const rows = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues() : []
  const branches = branchesById(ss)
  const list = []
  rows.forEach((r) => {
    const status = String(r[c.status - 1])
    if (!r[c.id - 1] || !r[c.name - 1]) return
    if (status === 'Скрыто') return
    if (!includeDrafts && status !== 'Опубликовано') return
    list.push({
      id: String(r[c.id - 1]), city: c.city ? String(r[c.city - 1]) || 'Ташкент' : 'Ташкент', name: String(r[c.name - 1]), description: String(r[c.description - 1]),
      category: String(r[c.category - 1]), link: String(r[c.link - 1]), location: String(r[c.location - 1]), photo: c.photo ? String(r[c.photo - 1]) : '',
      likes: Number(r[c.likes - 1]) || 0, dislikes: Number(r[c.dislikes - 1]) || 0, status,
      lat: c.lat ? coord(r[c.lat - 1]) : null, lng: c.lng ? coord(r[c.lng - 1]) : null,
      branches: branches[String(r[c.id - 1])] || [],
    })
  })
  const cs = ss.getSheetByName(CATS)
  const categories = cs.getRange(2, 1, Math.max(cs.getLastRow() - 1, 1), 1).getValues().map((r) => String(r[0])).filter(Boolean)
  return {categories, places: list}
}

// Автодата «Добавлено»: срабатывает при ручной правке или вставке строк в листе «Места».
function onEdit(e) {
  const range = e && e.range
  if (!range) return
  const sh = range.getSheet()
  if (sh.getName() !== PLACES) return
  const c = columns(sh)
  if (!c.added || !c.id || !c.name) return
  const top = Math.max(range.getRow(), 2)
  const bottom = range.getLastRow()
  if (bottom < top) return
  // Правка должна задеть столбец ID или Название
  const left = range.getColumn(), right = range.getLastColumn()
  const hits = (col) => col >= left && col <= right
  if (!hits(c.id) && !hits(c.name)) return
  const n = bottom - top + 1
  const ids = sh.getRange(top, c.id, n, 1).getValues()
  const names = sh.getRange(top, c.name, n, 1).getValues()
  const dates = sh.getRange(top, c.added, n, 1)
  const cur = dates.getValues()
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  let changed = false
  for (let i = 0; i < n; i++) {
    if (String(ids[i][0]).trim() && String(names[i][0]).trim() && cur[i][0] === '') { cur[i][0] = today; changed = true }
  }
  if (!changed) return
  dates.setValues(cur)
  dates.setNumberFormat('dd.mm.yyyy')
}

// Викторина «Насколько ты знаешь Узбекистан»: только строки со статусом «Опубликовано».
// Варианты ответа в ячейке разделены « | », «Правильный» — номер варианта (1–4).
// Строку с ошибкой (не тот номер, разное число вариантов на языках) пропускаем, чтобы сломанный вопрос не попал в игру.
function quiz() {
  const sh = SpreadsheetApp.getActive().getSheetByName(QUIZ)
  if (!sh || sh.getLastRow() < 2) return {questions: []}
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map((h) => String(h).trim())
  const col = (name) => head.indexOf(name)
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, sh.getLastColumn()).getValues()
  const cell = (r, name) => (col(name) < 0 ? '' : String(r[col(name)]).trim())
  const opts = (r, l) => cell(r, 'Варианты ' + l).split('|').map((x) => x.trim()).filter(Boolean)
  const MODES = {'Турист': 'tourist', 'Местный': 'local'}
  const out = []
  rows.forEach((r) => {
    if (cell(r, 'Статус') !== 'Опубликовано') return
    const mode = MODES[cell(r, 'Режим')]
    const ru = opts(r, 'RU')
    const correct = Number(cell(r, 'Правильный')) - 1
    if (!cell(r, 'ID') || !mode || !cell(r, 'Вопрос RU') || ru.length < 2 || !(correct >= 0 && correct < ru.length)) return
    const lang = (l) => {
      const o = opts(r, l)
      return o.length === ru.length && cell(r, 'Вопрос ' + l) ? {q: cell(r, 'Вопрос ' + l), options: o, explain: cell(r, 'Пояснение ' + l)} : null
    }
    const tr = {}
    ;['RU', 'EN', 'UZ'].forEach((l) => { const x = lang(l); if (x) tr[l.toLowerCase()] = x })
    out.push({id: cell(r, 'ID'), mode, topic: cell(r, 'Тема'), correct, place: cell(r, 'ID места'), tr})
  })
  return {questions: out}
}

// Статистика викторины: одна строка на событие, без данных о человеке.
const QUIZ_EVENTS = ['open', 'start', 'finish', 'story', 'challenge', 'download', 'place']
function quizStat(data) {
  const event = clip(data.event, 20)
  if (QUIZ_EVENTS.indexOf(event) < 0) return {error: 'bad event'}
  const ss = SpreadsheetApp.getActive()
  let sh = ss.getSheetByName(QUIZ_STATS)
  if (!sh) {
    sh = ss.insertSheet(QUIZ_STATS)
    sh.getRange(1, 1, 1, 6).setValues([['Дата', 'Событие', 'Режим', 'Язык', 'Счёт', 'Откуда']]).setFontWeight('bold')
    sh.setFrozenRows(1)
    sh.getRange('A:A').setNumberFormat('dd.mm.yyyy hh:mm')
  }
  const score = data.score === '' || data.score == null ? '' : Math.max(0, Math.min(10, Number(data.score) || 0))
  sh.appendRow([new Date(), event, clip(data.mode, 10), clip(data.lang, 5), score, clip(data.src, 30)])
  return {ok: true}
}

// Рейтинг викторины: одна строка на игрока и режим, хранится лучший результат.
// Лучше — больше баллов, при равных баллах — меньше времени. Игрок — под шифром, ник — как в Telegram.
function topSheet(ss) {
  let sh = ss.getSheetByName(QUIZ_TOP)
  if (sh) return sh
  sh = ss.insertSheet(QUIZ_TOP)
  sh.getRange(1, 1, 1, 6).setValues([['Игрок (шифр)', 'Ник', 'Режим', 'Счёт', 'Время, сек', 'Дата']]).setFontWeight('bold')
  sh.setFrozenRows(1)
  sh.getRange('F:F').setNumberFormat('dd.mm.yyyy hh:mm')
  return sh
}
function topRows(sh) {
  const n = Math.max(sh.getLastRow() - 1, 0)
  return n ? sh.getRange(2, 1, n, 6).getValues() : []
}
const better = (a, b) => Number(b[3]) - Number(a[3]) || Number(a[4]) - Number(b[4]) || new Date(a[5]) - new Date(b[5])
function quizTop() {
  const ss = SpreadsheetApp.getActive()
  const sh = ss.getSheetByName(QUIZ_TOP)
  const rows = sh ? topRows(sh) : []
  const out = {}
  ;['tourist', 'local'].forEach((m) => {
    out[m] = rows.filter((r) => r[2] === m && r[1]).sort(better).slice(0, 10).map((r) => ({nick: String(r[1]), score: Number(r[3]), sec: Number(r[4])}))
  })
  return out
}
function quizScore(data) {
  const uid = clip(data.uid, 80)
  const mode = data.mode === 'local' ? 'local' : data.mode === 'tourist' ? 'tourist' : ''
  if (!uid || !mode) return {error: 'bad score'}
  const ss = SpreadsheetApp.getActive()
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const sh = topSheet(ss)
    const rows = topRows(sh)
    const at = rows.findIndex((r) => String(r[0]) === uid && r[2] === mode)
    if (!data.show) {
      if (at >= 0) sh.deleteRow(at + 2)
      return {ok: true, removed: at >= 0}
    }
    const row = [uid, clip(data.nick, 40), mode, Math.max(0, Math.min(10, Number(data.score) || 0)), Math.round((Number(data.ms) || 0) / 100) / 10, new Date()]
    if (at < 0) {
      sh.appendRow(row)
      rows.push(row)
    } else {
      // ник обновляем всегда, результат — только если новый лучше
      const old = rows[at]
      const next = better(row, old) < 0 ? row : [old[0], row[1], old[2], old[3], old[4], old[5]]
      sh.getRange(at + 2, 1, 1, 6).setValues([next])
      rows[at] = next
    }
    const mine = rows.filter((r) => r[2] === mode).sort(better)
    const me = rows.find((r) => String(r[0]) === uid && r[2] === mode)
    return {ok: true, rank: mine.indexOf(me) + 1, best: {score: Number(me[3]), sec: Number(me[4])}}
  } finally {
    lock.releaseLock()
  }
}

function doGet(e) {
  const p = (e && e.parameter) || {}
  if (p.action === 'quiz') return json(p.secret && p.secret === secret() ? quiz() : {error: 'forbidden'})
  if (p.action === 'quiztop') return json(quizTop())
  if (p.action !== 'places') return json({error: 'unknown action'})
  const all = p.all === '1' && p.secret && p.secret === secret()
  return json(places(all))
}

function vote(data) {
  const place = clip(data.place, 20)
  const uid = clip(data.uid, 80)
  let v = Number(data.v)
  if (!place || !uid || [1, -1, 0].indexOf(v) < 0) return {error: 'bad vote'}

  const ss = SpreadsheetApp.getActive()
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const sp = ss.getSheetByName(PLACES)
    const c = columns(sp)
    const ids = sp.getRange(2, c.id, Math.max(sp.getLastRow() - 1, 1), 1).getValues().map((r) => String(r[0]))
    const prow = ids.indexOf(place)
    if (prow < 0) return {error: 'no place'}

    const sv = ss.getSheetByName(VOTES)
    const n = Math.max(sv.getLastRow() - 1, 0)
    const all = n ? sv.getRange(2, 1, n, 3).getValues() : []
    let mine = -1
    for (let i = 0; i < all.length; i++) if (String(all[i][0]) === place && String(all[i][1]) === uid) { mine = i; break }

    const before = mine >= 0 ? Number(all[mine][2]) : 0
    if (data.toggle && before === v) v = 0 // повторное нажатие той же кнопки снимает голос
    const now = new Date()
    if (mine >= 0) {
      sv.getRange(mine + 2, 3, 1, 2).setValues([[v, now]])
      all[mine][2] = v
    } else if (v !== 0) {
      sv.appendRow([place, uid, v, now])
      all.push([place, uid, v])
    }

    let likes = 0, dislikes = 0
    all.forEach((r) => {
      if (String(r[0]) !== place) return
      if (Number(r[2]) === 1) likes++
      if (Number(r[2]) === -1) dislikes++
    })
    sp.getRange(prow + 2, c.likes).setValue(likes)
    sp.getRange(prow + 2, c.dislikes).setValue(dislikes)
    return {likes, dislikes, before, v}
  } finally {
    lock.releaseLock()
  }
}

function suggest(data) {
  const name = clip(data.name, 120)
  if (!name) return {error: 'no name'}
  const sh = SpreadsheetApp.getActive().getSheetByName(SUGGEST)
  sh.appendRow([new Date(), clip(data.city, 40), name, clip(data.description, 1000), clip(data.category, 80), clip(data.link, 300),
    clip(data.location, 300), clip(data.contact, 120), 'Новое', clip(data.note, 300)])
  return {ok: true}
}

// Пользователи бота: одна строка на человека (под шифром, без имени и номера), справа — сводка.
function usersSheet(ss) {
  let sh = ss.getSheetByName(USERS)
  if (sh) return sh
  sh = ss.insertSheet(USERS)
  sh.getRange(1, 1, 1, 6).setValues([['Пользователь (шифр)', 'Язык', 'Первый визит', 'Последний визит', 'Действий', 'Пришёл']]).setFontWeight('bold')
  sh.setFrozenRows(1)
  sh.getRange('C:D').setNumberFormat('dd.mm.yyyy hh:mm')
  const sum = [
    ['Всего пользователей', '=COUNTA(A2:A)'],
    ['Активны за 7 дней', '=COUNTIF(D2:D,">="&(TODAY()-7))'],
    ['Новых за 7 дней', '=COUNTIF(C2:C,">="&(TODAY()-7))'],
    ['Новых сегодня', '=COUNTIF(C2:C,">="&TODAY())'],
    ['Вернулись в другой день', '=SUMPRODUCT((A2:A<>"")*(INT(D2:D)>INT(C2:C)))'],
    ['Пришли с сайта', '=COUNTIF(F2:F,"сайт")'],
  ]
  sh.getRange(1, 8, 1, 2).setValues([['Сводка', '']]).setFontWeight('bold')
  sum.forEach((r, i) => { sh.getRange(i + 2, 8).setValue(r[0]); sh.getRange(i + 2, 9).setFormula(r[1]) })
  sh.setColumnWidth(1, 260); sh.setColumnWidth(8, 190)
  return sh
}

// Заголовки столбцов для рассылки на листе, созданном раньше.
function usersHeads(sh) {
  sh.getRange(1, U_CHAT).setValue('Чат (для рассылки)').setFontWeight('bold')
  sh.getRange(1, U_MAIL).setValue('Рассылка').setFontWeight('bold')
  sh.getRange(2, U_CHAT, sh.getMaxRows() - 1, 1).setNumberFormat('@')
}

function seen(data) {
  const uid = clip(data.uid, 80)
  if (!uid) return {error: 'no uid'}
  const ss = SpreadsheetApp.getActive()
  const lock = LockService.getScriptLock()
  lock.waitLock(20000)
  try {
    const sh = usersSheet(ss)
    const chat = /^\d{1,15}$/.test(String(data.chat || '')) ? String(data.chat) : ''
    if (chat && !sh.getRange(1, U_CHAT).getValue()) usersHeads(sh)
    const n = Math.max(sh.getLastRow() - 1, 0)
    const ids = n ? sh.getRange(2, 1, n, 1).getValues().map((r) => String(r[0])) : []
    const row = ids.indexOf(uid)
    const now = new Date()
    if (row < 0) {
      // строка сразу после последнего пользователя (сводка справа не мешает)
      const at = ids.filter(Boolean).length + 2
      sh.getRange(at, 1, 1, 6).setValues([[uid, clip(data.lang, 5), now, now, 1, clip(data.source, 20) || 'Telegram']])
      if (chat) sh.getRange(at, U_CHAT).setValue(chat)
      return {ok: true, new: true}
    }
    const r = row + 2
    const count = Number(sh.getRange(r, 5).getValue()) || 0
    sh.getRange(r, 2).setValue(clip(data.lang, 5))
    sh.getRange(r, 4, 1, 2).setValues([[now, count + 1]])
    if (chat) sh.getRange(r, U_CHAT).setValue(chat)
    return {ok: true, new: false}
  } finally {
    lock.releaseLock()
  }
}

function doPost(e) {
  let data
  try {
    data = JSON.parse(e.postData.contents)
  } catch (err) {
    return json({error: 'bad json'})
  }
  if (!data.secret || data.secret !== secret()) return json({error: 'forbidden'})
  if (data.action === 'vote') return json(vote(data))
  if (data.action === 'suggest') return json(suggest(data))
  if (data.action === 'seen') return json(seen(data))
  if (data.action === 'quizstat') return json(quizStat(data))
  if (data.action === 'quizscore') return json(quizScore(data))
  return json({error: 'unknown action'})
}

// ——— Рассылка ———

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Бот')
    .addItem('Рассылка: открыть лист', 'mailingOpen')
    .addItem('Рассылка: проверить на себе', 'mailingTest')
    .addItem('Рассылка: отправить всем', 'mailingSend')
    .addSeparator()
    .addItem('Координаты: взять из ссылок на карту', 'coordsFromLinks')
    .addToUi()
}

function mailingSheet() {
  const ss = SpreadsheetApp.getActive()
  let sh = ss.getSheetByName(MAILING)
  if (sh) return sh
  sh = ss.insertSheet(MAILING)
  sh.getRange(1, 1, 7, 2).setValues([
    ['Что', 'Значение'],
    ['Текст сообщения', 'Новое в боте — викторина «Насколько ты знаешь Узбекистан?» 🎯\n\n10 вопросов, два режима: «Турист» и «Местный». Проверь себя и вызови друзей!'],
    ['Кнопка: надпись', '🎯 Пройти викторину'],
    ['Кнопка: ссылка', 'https://t.me/w2uz_bot?start=quiz'],
    ['Тест: номер чата', ''],
    ['Итог последней отправки', ''],
    ['Подсказка', 'Кнопку можно убрать — оставьте надпись пустой. Тест уходит в чат из строки 5; если она пустая — тому, кто последним писал боту (напишите ему сами прямо перед тестом).'],
  ])
  sh.getRange('A1:B1').setFontWeight('bold')
  sh.setColumnWidth(1, 190); sh.setColumnWidth(2, 560)
  sh.getRange('B2:B7').setWrap(true)
  sh.getRange('B5').setNumberFormat('@')
  return sh
}

function mailingOpen() {
  SpreadsheetApp.getActive().setActiveSheet(mailingSheet())
}

function mailingMessage() {
  const sh = mailingSheet()
  const v = sh.getRange(2, 2, 4, 1).getValues().map((r) => String(r[0]).trim())
  const msg = {text: v[0], button: v[1], url: v[2], test: v[3]}
  if (!msg.text) throw new Error('На листе «Рассылка» пустой текст сообщения.')
  if (msg.text.length > 4000) throw new Error('Текст длиннее 4000 знаков — Telegram такое не пропустит.')
  if (msg.button && !/^https:\/\//.test(msg.url)) throw new Error('У кнопки должна быть ссылка, начинающаяся с https://')
  // «отпечаток» сообщения: по нему видно, кому это сообщение уже ушло
  const raw = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, msg.text + '|' + msg.button + '|' + msg.url, Utilities.Charset.UTF_8)
  msg.key = raw.slice(0, 4).map((b) => ((b + 256) % 256).toString(16).padStart(2, '0')).join('')
  return msg
}

// Отправка одного сообщения. Возвращает 'ok', 'gone' (человек заблокировал бота) или текст ошибки.
function mailingPost(chat, msg) {
  const token = PropertiesService.getScriptProperties().getProperty('BOT_TOKEN')
  if (!token) throw new Error('Нет свойства скрипта BOT_TOKEN (Настройки проекта → Свойства скрипта).')
  const body = {chat_id: chat, text: msg.text, link_preview_options: {is_disabled: true}}
  if (msg.button) body.reply_markup = {inline_keyboard: [[{text: msg.button, url: msg.url}]]}
  for (let attempt = 0; attempt < 3; attempt++) {
    const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post', contentType: 'application/json', payload: JSON.stringify(body), muteHttpExceptions: true,
    })
    const code = r.getResponseCode()
    if (code === 200) return 'ok'
    let d = {}
    try { d = JSON.parse(r.getContentText()) } catch (e) {}
    if (code === 429) { Utilities.sleep(((d.parameters && d.parameters.retry_after) || 3) * 1000); continue }
    const why = String(d.description || '')
    if (code === 403 || /chat not found|user is deactivated/i.test(why)) return 'gone'
    if (code === 401 || code === 404) throw new Error('Telegram не принял токен — проверьте свойство BOT_TOKEN.')
    return why || String(code)
  }
  return 'слишком часто'
}

function mailingTest() {
  const ui = SpreadsheetApp.getUi()
  const msg = mailingMessage()
  let chat = msg.test
  if (!chat) {
    const us = SpreadsheetApp.getActive().getSheetByName(USERS)
    const n = us ? Math.max(us.getLastRow() - 1, 0) : 0
    const rows = n ? us.getRange(2, 1, n, U_CHAT).getValues().filter((r) => r[U_CHAT - 1]) : []
    rows.sort((a, b) => new Date(b[3]) - new Date(a[3]))
    if (!rows.length) return ui.alert('Пока нет ни одного номера чата. Напишите боту что-нибудь и попробуйте снова через минуту.')
    chat = String(rows[0][U_CHAT - 1])
  }
  const res = mailingPost(chat, msg)
  ui.alert(res === 'ok' ? 'Тест отправлен. Проверьте Telegram.' : 'Не отправилось: ' + res)
}

function mailingSend() {
  const ui = SpreadsheetApp.getUi()
  const msg = mailingMessage()
  const ss = SpreadsheetApp.getActive()
  const us = ss.getSheetByName(USERS)
  const n = us ? Math.max(us.getLastRow() - 1, 0) : 0
  if (!n) return ui.alert('На листе «Пользователи» пусто.')
  if (!us.getRange(1, U_CHAT).getValue()) usersHeads(us)
  const data = us.getRange(2, 1, n, U_MAIL).getValues()
  const todo = []
  let noChat = 0, done = 0
  data.forEach((r, i) => {
    if (!r[0]) return
    const chat = String(r[U_CHAT - 1] || '')
    const mark = String(r[U_MAIL - 1] || '')
    if (!chat) noChat++
    else if (mark.indexOf(msg.key) >= 0) done++
    else todo.push({row: i + 2, chat})
  })
  if (!todo.length) return ui.alert('Отправлять некому. Этот текст уже ушёл (или человек заблокировал бота): ' + done + '. Без номера чата: ' + noChat + '.')
  const ok = ui.alert('Рассылка',
    'Отправить сообщение ' + todo.length + ' пользователям?' + (done ? '\nУже получили этот текст: ' + done + '.' : '') +
    (noChat ? '\nБез номера чата (не получат): ' + noChat + '.' : '') + '\n\nОтменить отправку будет нельзя.',
    ui.ButtonSet.YES_NO)
  if (ok !== ui.Button.YES) return
  const start = Date.now()
  let sent = 0, gone = 0, failed = 0, left = 0
  for (let i = 0; i < todo.length; i++) {
    if (Date.now() - start > 5 * 60 * 1000) { left = todo.length - i; break } // у Google лимит 6 минут на запуск
    const res = mailingPost(todo[i].chat, msg)
    const cell = us.getRange(todo[i].row, U_MAIL)
    const stamp = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd.MM.yyyy HH:mm')
    if (res === 'ok') { sent++; cell.setValue(stamp + ' ✓ ' + msg.key) }
    else if (res === 'gone') { gone++; cell.setValue(stamp + ' ✗ заблокировал ' + msg.key) }
    else { failed++; cell.setValue(stamp + ' ошибка: ' + res) }
    if (failed >= 3 && sent === 0) { left = todo.length - i - 1; break } // ошибка в самом сообщении — не мучаем остальных
    Utilities.sleep(40) // не больше ~25 сообщений в секунду
  }
  const sum = 'Отправлено: ' + sent + '. Заблокировали бота: ' + gone + '. Ошибки: ' + failed + '.' +
    (failed >= 3 && sent === 0 ? ' Остановлено: Telegram не принимает сообщение — посмотрите текст ошибки в столбце «Рассылка» листа «Пользователи».' :
      left ? ' Не успели: ' + left + ' — запустите «отправить всем» ещё раз, продолжит с того же места.' : '')
  mailingSheet().getRange(6, 2).setValue(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'dd.MM.yyyy HH:mm') + ' — ' + sum)
  ui.alert(sum)
}

// ——— Координаты мест из коротких ссылок Google Maps ———

// Примерные центры городов и радиус (км), в котором ждём места этого города.
const CITY_AREA = {
  'Ташкент': [41.31, 69.28, 130], 'Самарканд': [39.65, 66.96, 80], 'Бухара': [39.77, 64.42, 130],
  'Хива': [41.38, 60.36, 70], 'Каракалпакстан': [43.2, 59.0, 450], 'Термез': [37.22, 67.28, 90],
  'Фергана': [40.38, 71.78, 70], 'Коканд': [40.53, 70.94, 80], 'Маргилан': [40.47, 71.72, 40],
}

function km(a, b, c, d) {
  const r = Math.PI / 180
  const x = Math.sin((c - a) * r / 2) ** 2 + Math.cos(a * r) * Math.cos(c * r) * Math.sin((d - b) * r / 2) ** 2
  return 12742 * Math.asin(Math.sqrt(x))
}

// Достаём координаты из адреса Google Maps: сначала точка места (!3d…!4d…), потом поиск/центр карты.
function coordsIn(url) {
  const u = decodeURIComponent(String(url))
  const pats = [/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/, /\/search\/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/,
    /[?&](?:q|ll|query)=(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)/, /@(-?\d+\.\d+),(-?\d+\.\d+)/]
  for (const re of pats) {
    const m = u.match(re)
    if (m) return [Number(m[1]), Number(m[2])]
  }
  return null
}

function followShort(link) {
  let url = link
  for (let hop = 0; hop < 4; hop++) {
    const got = coordsIn(url)
    if (got && hop > 0) return got
    if (!/^https:\/\/(maps\.app\.goo\.gl|goo\.gl|www\.google\.[a-z.]+\/maps|maps\.google\.[a-z.]+)/.test(url)) return null
    const r = UrlFetchApp.fetch(url, {followRedirects: false, muteHttpExceptions: true})
    const loc = r.getHeaders()['Location'] || r.getHeaders()['location']
    if (!loc) return null
    url = loc
  }
  return coordsIn(url)
}

// Поиск точки по названию (встроенный геокодер Google в Apps Script). Только как запасной вариант.
function geocodeName(name, city) {
  const q = name.replace(/\s*\(.*?\)\s*/g, ' ').trim() + ', ' + city + ', Uzbekistan'
  const res = Maps.newGeocoder().setRegion('uz').setLanguage('ru').geocode(q)
  if (res.status !== 'OK' || !res.results.length) return null
  const g = res.results[0]
  if (g.types && g.types.indexOf('locality') >= 0) return null // нашёлся только город целиком
  return [g.geometry.location.lat, g.geometry.location.lng]
}

function coordsFromLinks() {
  const ui = SpreadsheetApp.getUi()
  const sh = SpreadsheetApp.getActive().getSheetByName(PLACES)
  const head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String)
  const col = (name) => head.findIndex((h) => h.indexOf(name) === 0) + 1
  const c = columns(sh), lat = col('Широта'), lng = col('Долгота'), how = col('Координаты')
  if (!lat || !lng || !how) return ui.alert('Нужны столбцы «Широта», «Долгота» и «Координаты: откуда» на листе «Места».')
  const n = sh.getLastRow() - 1
  const rows = sh.getRange(2, 1, n, sh.getLastColumn()).getValues()
  const start = Date.now()
  let done = 0, far = 0, none = 0, left = 0
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    if (!r[c.id - 1] || !r[c.name - 1] || r[lat - 1] !== '') continue
    if (/^Гиды/.test(String(r[c.category - 1]))) continue // гиды — не точки на карте
    const link = String(r[c.location - 1] || '').trim()
    const short = /^https:\/\/(maps\.app\.)?goo\.gl\//.test(link)
    // «нужна ссылка» ставит человек: поиск по названию тут уже ошибся — ждём короткую ссылку
    if (!short && /^нужна ссылка/.test(String(r[how - 1]))) continue
    if (/^филиалы/.test(String(r[how - 1]))) continue // точки — на листе «Филиалы»
    if (Date.now() - start > 5 * 60 * 1000) { left++; continue }
    const city = String(r[c.city - 1])
    let p = null, src = 'из ссылки'
    if (short) {
      try { p = followShort(link) } catch (e) {}
      Utilities.sleep(400) // не чаще ~2 запросов в секунду
    }
    if (!p) { // нет короткой ссылки — ищем по названию и городу
      try { p = geocodeName(String(r[c.name - 1]), city) } catch (e) {}
      src = 'по названию — проверить'
      Utilities.sleep(200)
    }
    if (!p) { none++; sh.getRange(i + 2, how).setValue('ссылка без координат'); continue }
    const area = CITY_AREA[city]
    const dist = area ? km(area[0], area[1], p[0], p[1]) : 0
    const note = area && dist > area[2] ? 'проверить: ' + Math.round(dist) + ' км от города' : src
    if (note !== 'из ссылки') far++
    sh.getRange(i + 2, lat, 1, 2).setValues([[p[0], p[1]]])
    sh.getRange(i + 2, how).setValue(note)
    done++
  }
  ui.alert('Записано координат: ' + done + (far ? ' (из них проверить — ' + far + ': по названию или далеко от города)' : '') +
    '. Не нашлось: ' + none + '.' + (left ? ' Не успели: ' + left + ' — запустите ещё раз.' : ''))
}
