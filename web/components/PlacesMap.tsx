'use client'
import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import Script from 'next/script'
import 'leaflet/dist/leaflet.css'
import {botLink, catIcon, directPhoto, MIN_VOTES, parseLinks} from '@/lib/places'

// Карта мест и список «Рядом»: welcome2.uz/map и /ru/map, в Telegram открывается кнопкой «🗺 Карта» (Mini App).
// Места и координаты — из /api/places?city=all (лист «Места» + «Филиалы»).
// Где человек, знает только его браузер: точка никуда не отправляется и нигде не хранится.
// Адрес страницы: ?p=T002 — сразу открыть место, ?ll=41.31,69.27 — «вы здесь» (QR-наклейка), ?city=samarkand — город.

export type MapLang = 'en' | 'ru'
type Branch = {name: string; lat: number; lng: number}
type MapPlace = {
  id: string; city: string; citySlug: string; name: string; description: string; category: string; link: string; photo: string
  likes: number; dislikes: number; lat: number | null; lng: number | null; branches: Branch[]
}
type Pt = {lat: number; lng: number}
type Origin = Pt & {kind: 'me' | 'here' | 'center'}

const CITIES: Record<string, Pt & {zoom: number; ru: string; en: string}> = {
  tashkent: {lat: 41.3111, lng: 69.2797, zoom: 13, ru: 'Ташкент', en: 'Tashkent'},
  samarkand: {lat: 39.6542, lng: 66.9597, zoom: 14, ru: 'Самарканд', en: 'Samarkand'},
  bukhara: {lat: 39.7747, lng: 64.4286, zoom: 15, ru: 'Бухара', en: 'Bukhara'},
  khiva: {lat: 41.3784, lng: 60.3597, zoom: 16, ru: 'Хива', en: 'Khiva'},
  karakalpakstan: {lat: 42.4600, lng: 59.6100, zoom: 12, ru: 'Нукус', en: 'Nukus'},
  termez: {lat: 37.2242, lng: 67.2783, zoom: 13, ru: 'Термез', en: 'Termez'},
  fergana: {lat: 40.3864, lng: 71.7864, zoom: 14, ru: 'Фергана', en: 'Fergana'},
  kokand: {lat: 40.5286, lng: 70.9425, zoom: 14, ru: 'Коканд', en: 'Kokand'},
  margilan: {lat: 40.4711, lng: 71.7247, zoom: 14, ru: 'Маргилан', en: 'Margilan'},
}

const TX = {
  en: {
    title: 'Map & nearby', loading: 'Loading places…', error: 'Could not load the map. Try again.', retry: 'Try again',
    locate: 'Where am I?', locating: 'Finding you…', denied: 'No access to location. Allow it in the settings, or just move the map.',
    nearMe: 'Near you', nearHere: 'Near this spot', nearCenter: 'Near the map centre', all: 'All',
    walk: (m: number) => `${m} min walk`, route: 'Route', rate: 'Rate in Telegram', more: 'Website', close: 'Close',
    votes: (n: number) => `${n} ${n === 1 ? 'vote' : 'votes'}`, branches: (n: number) => `${n} locations`, nearest: 'nearest',
    privacy: 'Your location stays on your device: we do not send or store it.', empty: 'No places of this kind here yet.', here: 'You are here',
    cityPick: 'City',
  },
  ru: {
    title: 'Карта и рядом', loading: 'Загружаю места…', error: 'Не удалось загрузить карту. Попробуйте ещё раз.', retry: 'Ещё раз',
    locate: 'Где я?', locating: 'Ищу вас…', denied: 'Нет доступа к геопозиции. Разрешите его в настройках или просто подвиньте карту.',
    nearMe: 'Рядом с вами', nearHere: 'Рядом с этой точкой', nearCenter: 'Рядом с центром карты', all: 'Все',
    walk: (m: number) => `${m} мин пешком`, route: 'Маршрут', rate: 'Оценить в Telegram', more: 'Сайт', close: 'Закрыть',
    votes: (n: number) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'голос' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'голоса' : 'голосов'}`,
    branches: (n: number) => `${n} ${[2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'филиала' : 'филиалов'}`, nearest: 'ближайший',
    privacy: 'Ваша геопозиция остаётся на телефоне: мы её никуда не отправляем и не храним.', empty: 'Таких мест здесь пока нет.', here: 'Вы здесь',
    cityPick: 'Город',
  },
}

const CAT_EN: Record<string, string> = {
  'История и достопримечательности': 'Landmarks', 'Архитектура': 'Architecture', 'Музеи и галереи': 'Museums', 'Парки и прогулки': 'Parks',
  'Базары': 'Bazaars', 'Плов и узбекская кухня': 'Plov', 'Кафе и кофейни': 'Cafés', 'Рестораны': 'Restaurants', 'Бары и ночная жизнь': 'Bars',
  'Метро': 'Metro', 'Храмы и святыни': 'Shrines', 'Мечети и святыни': 'Mosques', 'Смотровые площадки': 'Viewpoints', 'Театры и концерты': 'Theatres',
  'Шопинг и сувениры': 'Shopping', 'С детьми': 'With kids', 'За городом': 'Out of town', 'Art - пространство': 'Art spaces', 'Мастерские': 'Workshops',
}
// Рейтинг как на сайте и в боте: 1–5 звёзд по доле лайков.
const votesOf = (p: {likes: number; dislikes: number}) => p.likes + p.dislikes
const ratingOf = (p: {likes: number; dislikes: number}) => (votesOf(p) ? 1 + (4 * p.likes) / votesOf(p) : 0)
const catLabel = (c: string, l: MapLang) => (l === 'ru' ? c : CAT_EN[c] || c)

// Расстояние по прямой, метры.
function meters(a: Pt, b: Pt) {
  const r = Math.PI / 180
  const x = Math.sin(((b.lat - a.lat) * r) / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(((b.lng - a.lng) * r) / 2) ** 2
  return 12742000 * Math.asin(Math.sqrt(x))
}
// Точки места: своя и/или филиалы.
const pointsOf = (p: MapPlace): (Pt & {branch?: string})[] => [
  ...(p.lat !== null && p.lng !== null ? [{lat: p.lat, lng: p.lng}] : []),
  ...p.branches.map((b) => ({lat: b.lat, lng: b.lng, branch: b.name})),
]
function nearest(p: MapPlace, o: Pt) {
  let best = {d: Infinity, pt: pointsOf(p)[0]}
  for (const pt of pointsOf(p)) {
    const d = meters(o, pt)
    if (d < best.d) best = {d, pt}
  }
  return best
}
const fmtDist = (m: number, l: MapLang) =>
  m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} ${l === 'ru' ? 'м' : 'm'}` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace('.', l === 'ru' ? ',' : '.')} ${l === 'ru' ? 'км' : 'km'}`
// Пешком ~4,8 км/ч, а улицы не прямые: прибавляем треть к расстоянию по прямой.
const walkMin = (m: number) => Math.max(1, Math.round((m * 1.3) / 80))
const routeUrl = (pt: Pt) => `https://www.google.com/maps/dir/?api=1&destination=${pt.lat},${pt.lng}&travelmode=walking`
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

type TgWebApp = {
  ready: () => void; expand: () => void; openLink: (u: string) => void; openTelegramLink: (u: string) => void
  LocationManager?: {isInited: boolean; isLocationAvailable: boolean; init: (cb?: () => void) => void; getLocation: (cb: (d: {latitude: number; longitude: number} | null) => void) => void}
}
const webApp = () => (typeof window !== 'undefined' ? (window as unknown as {Telegram?: {WebApp?: TgWebApp & {initData: string}}}).Telegram?.WebApp : undefined)
const inTelegram = () => Boolean(webApp()?.initData)

export default function PlacesMap({lang}: {lang: MapLang}) {
  const tx = TX[lang]
  const [places, setPlaces] = useState<MapPlace[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [cat, setCat] = useState('')
  const [origin, setOrigin] = useState<Origin | null>(null)
  const [locating, setLocating] = useState(false)
  const [msg, setMsg] = useState('')
  const [open, setOpen] = useState<string>('')
  const [ready, setReady] = useState(false)
  const el = useRef<HTMLDivElement>(null)
  const map = useRef<import('leaflet').Map | null>(null)
  const L = useRef<typeof import('leaflet') | null>(null)
  const layer = useRef<import('leaflet').LayerGroup | null>(null)
  const meLayer = useRef<import('leaflet').LayerGroup | null>(null)
  const params = useRef<{p?: string; ll?: Pt; city?: string}>({})
  const card = useRef<HTMLElement>(null)
  // Карточка места появляется под картой: на телефоне докручиваем до неё.
  useEffect(() => {
    if (open) setTimeout(() => card.current?.scrollIntoView({behavior: 'smooth', block: 'nearest'}), 60)
  }, [open])

  const load = useCallback(() => {
    setState('loading')
    fetch('/api/places?city=all')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((d: {places: MapPlace[]}) => { setPlaces(d.places || []); setState('ready') })
      .catch(() => setState('error'))
  }, [])

  // Адрес страницы: ?p=ID, ?ll=lat,lng, ?city=slug
  useEffect(() => {
    const q = new URLSearchParams(location.search)
    const ll = (q.get('ll') || '').split(',').map(Number)
    params.current = {
      p: q.get('p')?.slice(0, 20) || undefined,
      ll: ll.length === 2 && ll.every((n) => isFinite(n) && n !== 0) ? {lat: ll[0], lng: ll[1]} : undefined,
      city: CITIES[q.get('city') || ''] ? q.get('city')! : undefined,
    }
    load()
  }, [load])

  // Внутри Telegram: прячем шапку и подвал сайта, разворачиваем окно.
  const onTelegram = useCallback(() => {
    const w = webApp()
    if (!w || !inTelegram()) return
    document.documentElement.classList.add('tg')
    w.ready()
    w.expand()
  }, [])
  useEffect(() => { onTelegram() }, [onTelegram])

  // Карта создаётся один раз, когда пришли места.
  useEffect(() => {
    if (state !== 'ready' || !el.current || map.current) return
    let cancelled = false
    import('leaflet').then(({default: Leaflet}) => {
      if (cancelled || !el.current) return
      L.current = Leaflet
      const {p, ll, city} = params.current
      const start = places.find((x) => x.id === p)
      const c = CITIES[city || start?.citySlug || 'tashkent'] || CITIES.tashkent
      const m = Leaflet.map(el.current, {zoomControl: true, attributionControl: true}).setView([c.lat, c.lng], c.zoom)
      Leaflet.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(m)
      layer.current = Leaflet.layerGroup().addTo(m)
      meLayer.current = Leaflet.layerGroup().addTo(m)
      map.current = m
      setReady(true)
      if (ll) {
        m.setView([ll.lat, ll.lng], 16)
        setOrigin({...ll, kind: 'here'})
      } else {
        setOrigin({...c, kind: 'center'})
      }
      m.on('moveend', () => {
        const ctr = m.getCenter()
        setOrigin((o) => (o && o.kind !== 'center' && meters(o, {lat: ctr.lat, lng: ctr.lng}) < 1500 ? o : {lat: ctr.lat, lng: ctr.lng, kind: 'center'}))
      })
      if (start) setTimeout(() => show(start.id), 50)
    })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])
  useEffect(() => () => { map.current?.remove(); map.current = null }, [])

  const shown = useMemo(() => places.filter((p) => !cat || p.category === cat), [places, cat])
  const cats = useMemo(() => {
    const n = new Map<string, number>()
    places.forEach((p) => n.set(p.category, (n.get(p.category) || 0) + 1))
    return [...n.entries()].sort((a, b) => b[1] - a[1]).map(([c]) => c)
  }, [places])

  // Метки на карте
  useEffect(() => {
    const Lf = L.current
    if (!Lf || !layer.current) return
    layer.current.clearLayers()
    shown.forEach((p) => {
      pointsOf(p).forEach((pt) => {
        Lf.marker([pt.lat, pt.lng], {
          icon: Lf.divIcon({className: `pm-pin${open === p.id ? ' on' : ''}`, html: `<span>${catIcon(p.category)}</span>`, iconSize: [34, 34], iconAnchor: [17, 17]}),
          title: p.name,
          keyboard: true,
          zIndexOffset: open === p.id ? 1000 : 0,
        })
          .bindTooltip(esc(pt.branch ? `${p.name} · ${pt.branch}` : p.name), {direction: 'top', offset: [0, -14]})
          .on('click', () => setOpen(p.id))
          .addTo(layer.current!)
      })
    })
  }, [shown, open, ready])

  // Точка «вы здесь» / «эта точка»
  useEffect(() => {
    const Lf = L.current
    if (!Lf || !meLayer.current) return
    meLayer.current.clearLayers()
    if (origin && origin.kind !== 'center') {
      Lf.circleMarker([origin.lat, origin.lng], {radius: 9, color: '#fff', weight: 3, fillColor: '#2a7de1', fillOpacity: 1})
        .bindTooltip(tx.here, {direction: 'top', offset: [0, -8]})
        .addTo(meLayer.current)
    }
  }, [origin, tx.here, ready])

  const near = useMemo(() => {
    if (!origin) return []
    return shown
      .map((p) => ({p, ...nearest(p, origin)}))
      .sort((a, b) => a.d - b.d)
      .slice(0, 30)
  }, [shown, origin])

  const show = (id: string) => {
    setOpen(id)
    const p = places.find((x) => x.id === id)
    const m = map.current
    if (!p || !m) return
    const pt = origin ? nearest(p, origin).pt : pointsOf(p)[0]
    if (pt) m.setView([pt.lat, pt.lng], Math.max(m.getZoom(), 15), {animate: true})
  }

  const gotPosition = (lat: number, lng: number) => {
    setLocating(false)
    setMsg('')
    setOrigin({lat, lng, kind: 'me'})
    map.current?.setView([lat, lng], 15, {animate: true})
  }
  const locate = () => {
    setLocating(true)
    setMsg('')
    const tgLoc = () => {
      const lm = webApp()?.LocationManager
      if (!lm || !inTelegram()) { setLocating(false); setMsg(tx.denied); return }
      const ask = () => lm.getLocation((d) => (d ? gotPosition(d.latitude, d.longitude) : (setLocating(false), setMsg(tx.denied))))
      if (lm.isInited) ask()
      else lm.init(ask)
    }
    if (!navigator.geolocation) return tgLoc()
    navigator.geolocation.getCurrentPosition(
      (pos) => gotPosition(pos.coords.latitude, pos.coords.longitude),
      () => tgLoc(),
      {enableHighAccuracy: true, timeout: 12000, maximumAge: 60000},
    )
  }

  const go = (url: string) => {
    const w = webApp()
    if (w && inTelegram()) {
      if (/^https:\/\/t\.me\//.test(url)) w.openTelegramLink(url)
      else w.openLink(url)
    } else {
      window.open(url, '_blank', 'noopener')
    }
  }
  const pickCity = (slug: string) => {
    const c = CITIES[slug]
    if (c) map.current?.setView([c.lat, c.lng], c.zoom)
  }

  const cur = places.find((x) => x.id === open)
  // Расстояние в карточке — только от человека или от точки наклейки; до центра карты оно ничего не значит.
  const curPt = cur && (origin && origin.kind !== 'center' ? nearest(cur, origin) : {d: Infinity, pt: origin ? nearest(cur, origin).pt : pointsOf(cur)[0]})
  const label = origin?.kind === 'me' ? tx.nearMe : origin?.kind === 'here' ? tx.nearHere : tx.nearCenter

  return (
    <div className="pm">
      <Script src="https://telegram.org/js/telegram-web-app.js" strategy="afterInteractive" onReady={onTelegram} />
      <div className="pm-top">
        <h1 className="pm-title">🗺 {tx.title}</h1>
        <label className="pm-city">
          <select defaultValue="" onChange={(e) => pickCity(e.target.value)} aria-label={tx.cityPick}>
            <option value="" disabled>{tx.cityPick}</option>
            {Object.entries(CITIES).map(([slug, c]) => <option key={slug} value={slug}>{c[lang]}</option>)}
          </select>
        </label>
      </div>

      {state === 'loading' && <p className="muted">{tx.loading}</p>}
      {state === 'error' && <p>{tx.error} <button className="btn sm" onClick={load}>{tx.retry}</button></p>}

      <div className="pm-mapbox" hidden={state !== 'ready'}>
        <div ref={el} className="pm-map" role="region" aria-label={tx.title} />
        <button className="btn pm-locate" onClick={locate} disabled={locating}>📍 {locating ? tx.locating : tx.locate}</button>
      </div>
      {msg && <p className="pm-msg">{msg}</p>}

      {state === 'ready' && (
        <>
          <div className="pl-chips pm-cats" role="group">
            <button className={!cat ? 'on' : ''} aria-pressed={!cat} onClick={() => setCat('')}>{tx.all}</button>
            {cats.map((c) => (
              <button key={c} className={cat === c ? 'on' : ''} aria-pressed={cat === c} onClick={() => setCat(cat === c ? '' : c)}>{catIcon(c)} {catLabel(c, lang)}</button>
            ))}
          </div>

          {cur && curPt?.pt && (
            <article className="pm-card" aria-live="polite" ref={card}>
              <button className="pm-x" onClick={() => setOpen('')} aria-label={tx.close}>✕</button>
              {cur.photo && <img className="pm-photo" src={directPhoto(cur.photo)} alt="" loading="lazy" />}
              <h2>{catIcon(cur.category)} {cur.name}</h2>
              <p className="muted pm-meta">
                {catLabel(cur.category, lang)} · {cur.city}
                {isFinite(curPt.d) && <> · {fmtDist(curPt.d, lang)}{curPt.d <= 3000 && <> · {tx.walk(walkMin(curPt.d))}</>}</>}
                {votesOf(cur) >= MIN_VOTES && <> · <b>★ {ratingOf(cur).toFixed(1)}</b> ({tx.votes(votesOf(cur))})</>}
              </p>
              {cur.branches.length > 1 && <p className="muted">📍 {curPt.pt.branch && isFinite(curPt.d) ? `${tx.nearest}: ${curPt.pt.branch} · ` : ''}{tx.branches(cur.branches.length)}</p>}
              <p className="pm-desc">{cur.description}</p>
              <div className="pm-actions">
                <button className="btn sm" onClick={() => go(routeUrl(curPt.pt!))}>🧭 {tx.route}</button>
                <button className="btn ghost sm" onClick={() => go(botLink(cur.id))}>👍 {tx.rate}</button>
                {parseLinks(cur.link).slice(0, 2).map((x) => (
                  <button key={x.url} className="btn ghost sm" onClick={() => go(x.url)}>{x.kind === 'ig' ? 'Instagram' : x.kind === 'tg' ? 'Telegram' : x.kind === 'wa' ? 'WhatsApp' : tx.more} ↗</button>
                ))}
              </div>
            </article>
          )}

          <h2 className="pm-near">{label}</h2>
          {near.length === 0 ? (
            <p className="muted">{tx.empty}</p>
          ) : (
            <ol className="pm-list">
              {near.map(({p, d, pt}) => (
                <li key={p.id}>
                  <button className={`pm-row${open === p.id ? ' on' : ''}`} onClick={() => show(p.id)}>
                    <span className="pm-ico" aria-hidden="true">{catIcon(p.category)}</span>
                    <span className="pm-name">
                      <b>{p.name}</b>
                      <small className="muted">
                        {catLabel(p.category, lang)}
                        {pt?.branch && <> · {pt.branch}</>}
                        {votesOf(p) >= MIN_VOTES && <> · ★ {ratingOf(p).toFixed(1)}</>}
                      </small>
                    </span>
                    <span className="pm-dist">
                      {fmtDist(d, lang)}
                      {d <= 3000 && <small className="muted">{tx.walk(walkMin(d))}</small>}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
          <p className="muted pm-privacy">🔒 {tx.privacy}</p>
        </>
      )}
    </div>
  )
}
