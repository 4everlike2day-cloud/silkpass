import PlacesMap, {type MapLang} from '@/components/PlacesMap'

// Карта мест и «Рядом»: welcome2.uz/map и welcome2.uz/ru/map (в Telegram — кнопка «🗺 Карта» в боте).
// Узбекской версии пока нет, как и у викторины: тексты на UZ появятся после проверки носителем языка.
const META = {
  en: {title: 'Map of places: what is near you', description: 'Landmarks, bazaars, cafés and museums of Uzbekistan on one map. Find what is near you and get a walking route.'},
  ru: {title: 'Карта мест: что рядом с вами', description: 'Достопримечательности, базары, кафе и музеи Узбекистана на одной карте. Узнайте, что рядом, и постройте пеший маршрут.'},
}

export const mapMeta = (lang: MapLang) => ({
  ...META[lang],
  openGraph: META[lang],
  alternates: {languages: {en: '/map', ru: '/ru/map'}},
})

export default function MapPage({lang}: {lang: MapLang}) {
  return (
    <section className="pm-page">
      <div className="wrap">
        <PlacesMap lang={lang} />
      </div>
    </section>
  )
}
