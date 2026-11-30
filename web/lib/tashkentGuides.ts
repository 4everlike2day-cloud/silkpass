import type {Lang} from './i18n'
import type {Guide, GuideItem} from './types'

// Ташкент: подборки под частые поисковые запросы — «Ташкент за один день» (/tashkent/one-day)
// и «Куда сходить в Ташкенте с детьми» (/tashkent/kids). Пока RU и EN; узбекская версия — после проверки носителем.
// Факты — только из проверенных описаний в таблице мест (ID в комментариях). Ссылки на карту — оттуда же.

type RE = {ru: string; en: string}
type Src = {id: string; map: string; area: RE; title: RE; text: RE}

const item = (s: Src, l: 'ru' | 'en'): GuideItem => ({title: s.title[l], text: s.text[l], image: null, mapsUrl: s.map, area: s.area[l]})

const ONE_DAY: Src[] = [
  {id: 'T001', map: 'https://maps.app.goo.gl/TgiQEFEkqU7Y1KPZ7',
    area: {ru: 'Утро · старый город', en: 'Morning · old town'},
    title: {ru: 'Хазрати Имам', en: 'Hazrati Imam'},
    text: {
      ru: 'Начните с духовного сердца старого Ташкента: медресе Барак-хана XVI века с бирюзовыми куполами, мавзолей Каффаля Шаши и пятничная мечеть с двумя минаретами. Утром здесь тише всего. Возьмите одежду, закрывающую плечи и колени, женщинам пригодится платок.',
      en: 'Start at the spiritual heart of old Tashkent: the 16th-century Barak Khan Madrasah with its turquoise domes, the Kaffal Shashi Mausoleum and the Friday mosque with two minarets. It is quietest in the morning. Cover shoulders and knees; women will need a headscarf.',
    }},
  {id: 'T033', map: 'https://maps.app.goo.gl/JBfo8eCkZUCnvo8R8',
    area: {ru: 'Утро · рядом', en: 'Morning · next door'},
    title: {ru: 'Центр исламской цивилизации', en: 'Centre of Islamic Civilization'},
    text: {
      ru: 'Новое здание с куполом высотой 65 метров открылось в марте 2026 года прямо у Хазрати Имам. В особом зале хранится Коран Усмана — одна из древнейших рукописей Корана в мире. Если времени мало, выберите главный зал с Кораном: на весь музей нужно несколько часов.',
      en: 'The new building with a 65-metre dome opened in March 2026 right next to Hazrati Imam. A special hall keeps the Uthman Quran, one of the oldest Quran manuscripts in the world. Short on time? Head for the main hall with the Quran: the whole museum takes several hours.',
    }},
  {id: 'T003', map: 'https://maps.app.goo.gl/dVgDmKRGjBct7AqEA',
    area: {ru: 'Полдень', en: 'Midday'},
    title: {ru: 'Медресе Кукельдаш', en: 'Kukeldash Madrasah'},
    text: {
      ru: 'Одно из крупнейших сохранившихся медресе XVI века в Средней Азии стоит на холме над Чорсу, его портал поднимается на 20 метров. Здание успело побывать караван-сараем и крепостью и пережило землетрясение 1966 года. В кельях снова учатся студенты, так что одевайтесь скромно.',
      en: 'One of the largest surviving 16th-century madrasahs in Central Asia stands on a hill above Chorsu, with a 20-metre portal. It has been a caravanserai and a fortress and survived the 1966 earthquake. Students study in its cells again, so dress modestly.',
    }},
  {id: 'T002', map: 'https://maps.app.goo.gl/SDYZjTK8FHmedZeR8',
    area: {ru: 'Обед', en: 'Lunch'},
    title: {ru: 'Базар Чорсу', en: 'Chorsu Bazaar'},
    text: {
      ru: 'Главный базар старого города под бирюзовым куполом. На галерее второго этажа — специи, сухофрукты и орехи. Обедайте в обжорном ряду рядом с базаром: плов и нарын из огромных казанов, шашлык и горячая самса из тандыра. Приходите к обеду и голодными.',
      en: 'The main bazaar of the old town, under a turquoise dome. Spices, dried fruit and nuts are on the upper gallery. Have lunch in the food row next to the bazaar: plov and naryn from huge kazans, shashlik and hot samsa from the tandoor. Come hungry, around lunchtime.',
    }},
  {id: 'T004', map: 'https://welcome2.uz/tashkent/metro',
    area: {ru: 'День · дорога в центр', en: 'Afternoon · to the centre'},
    title: {ru: 'Метро: от «Чорсу» до «Амир Темур хиёбони»', en: 'Metro: Chorsu to Amir Temur Xiyoboni'},
    text: {
      ru: 'В центр удобно ехать на метро — заодно посмотрите на станции. От «Чорсу» по синей линии доедьте до «Алишера Навои», перейдите на «Пахтакор» и проедьте две остановки по красной линии до «Амир Темур хиёбони». Проезд оплачивается бесконтактной банковской картой прямо у турникета.',
      en: 'Take the metro to the centre and see the stations on the way. From Chorsu ride the blue line to Alisher Navoiy, change to Paxtakor and go two stops on the red line to Amir Temur Xiyoboni. Pay by tapping a contactless bank card at the turnstile.',
    }},
  {id: 'T005', map: 'https://maps.app.goo.gl/X4YBK552Uk6xyBpu6',
    area: {ru: 'День · центр', en: 'Afternoon · centre'},
    title: {ru: 'Сквер Амира Темура и куранты', en: 'Amir Temur Square and the chiming clock'},
    text: {
      ru: 'Центральный сквер с конной статуей Амира Темура и девизом «Сила — в справедливости». Вокруг — гостиница «Узбекистан» в форме раскрытой книги и Ташкентские куранты, которые бьют каждые 15 минут с 1947 года. Рядом Музей Тимуридов — зайдите, если хотите узнать историю Темура подробнее.',
      en: 'The central square with the equestrian statue of Amir Temur and his motto “Strength is in justice”. Around it: Hotel Uzbekistan, shaped like an open book, and the Tashkent chiming clock, striking every 15 minutes since 1947. The Timurid Museum is right here if you want more of Temur’s story.',
    }},
  {id: 'T006', map: 'https://maps.app.goo.gl/WmJKgDfzWekbUgQe6',
    area: {ru: 'Вечер', en: 'Evening'},
    title: {ru: 'Улица Сайилгох (Бродвей)', en: 'Sayilgoh Street (Broadway)'},
    text: {
      ru: 'Пешеходная улица начинается прямо у сквера. Уличные художники рисуют портреты и шаржи, продают картины и сувениры, а вечером сюда выходит гулять полгорода. Хорошее место, чтобы купить картину у автора и посидеть в кафе.',
      en: 'The pedestrian street starts right at the square. Street artists draw portraits and caricatures and sell paintings and souvenirs, and in the evening half the city comes out for a walk. A good place to buy a painting from the artist and sit in a café.',
    }},
  {id: 'T013', map: 'https://maps.app.goo.gl/rrM7QppRKwVrzMCP7',
    area: {ru: 'После заката', en: 'After sunset'},
    title: {ru: 'Tashkent City Park', en: 'Tashkent City Park'},
    text: {
      ru: 'Завершите день среди новых небоскрёбов Tashkent City: озеро с фонтаном, светящееся «пшеничное поле» и стальные дельфины. После заката включается подсветка и световое шоу фонтанов. Другой вариант на вечер — белая мечеть Минор и набережная Анхора.',
      en: 'End the day among the new towers of Tashkent City: a lake with a fountain, a glowing “wheat field” and steel dolphins. After sunset come the lights and the fountain show. Another option for the evening: the white Minor Mosque and the Ankhor embankment.',
    }},
]

const KIDS: Src[] = [
  {id: 'T058', map: 'https://maps.app.goo.gl/wjQsaoWsHan2G9kd9',
    area: {ru: 'Животные · на полдня', en: 'Animals · half a day'},
    title: {ru: 'Ташкентский зоопарк', en: 'Tashkent Zoo'},
    text: {
      ru: 'Зоопарку больше ста лет, а на нынешней территории около 22 гектаров он с 1997 года: просторные вольеры, крытые павильоны, большое озеро и аквариум. Совместите с соседним Ботаническим садом — получится целый день на природе.',
      en: 'The zoo is over a hundred years old and has been on its current site of about 22 hectares since 1997: spacious enclosures, indoor pavilions, a big lake and an aquarium. Combine it with the Botanical Garden next door for a whole day outdoors.',
    }},
  {id: 'T043', map: 'https://maps.app.goo.gl/umNe53WMVshYrqkH7',
    area: {ru: 'Прогулка · рядом с зоопарком', en: 'Walk · next to the zoo'},
    title: {ru: 'Ботанический сад', en: 'Botanical Garden'},
    text: {
      ru: 'Около 65 гектаров зелени и больше 10 километров аллей. В оранжерее даже зимой растут тропические растения. Весной, когда всё цветёт, здесь особенно красиво.',
      en: 'About 65 hectares of green and more than 10 km of paths. Tropical plants grow in the greenhouse even in winter. Spring, when everything blooms, is the best time.',
    }},
  {id: 'T041', map: 'https://maps.app.goo.gl/fojiPBU5ydF7sCtw9',
    area: {ru: 'Аттракционы', en: 'Rides'},
    title: {ru: 'Magic City', en: 'Magic City'},
    text: {
      ru: 'Парк с улицами в стиле разных городов мира, копией самаркандского Регистана и сказочным замком. Вход бесплатный, аттракционы, океанариум и музеи — платные. Оставайтесь до вечера: после заката включается самый большой музыкальный фонтан Ташкента.',
      en: 'A park with streets styled after cities of the world, a copy of Samarkand’s Registan and a fairy-tale castle. Entry is free; rides, the oceanarium and museums are paid. Stay until dark for the biggest musical fountain in Tashkent.',
    }},
  {id: 'T057', map: 'https://maps.app.goo.gl/jB2wyNh9ba1DwgxQA',
    area: {ru: 'Животные · за городом', en: 'Animals · out of town'},
    title: {ru: 'Magic Safari', en: 'Magic Safari'},
    text: {
      ru: 'Сафари-парк в 20–40 минутах от центра. Животных можно смотреть пешком или с сафари-автобуса, днём идут шоу птиц и детские мюзиклы, а вечером зона LoonyLand загорается огнями. Закладывайте полдня.',
      en: 'A safari park 20–40 minutes from the centre. See the animals on foot or from a safari bus; in the daytime there are bird shows and children’s musicals, and in the evening the LoonyLand area lights up. Plan half a day.',
    }},
  {id: 'T053', map: 'https://maps.app.goo.gl/kQF8QUAythTsqg6n9',
    area: {ru: 'Музей под открытым небом', en: 'Open-air museum'},
    title: {ru: 'Музей железнодорожной техники', en: 'Railway Museum'},
    text: {
      ru: 'Десятки настоящих паровозов, тепловозов и электровозов под открытым небом, в паре минут от Северного вокзала. Самый старый паровоз — «Овечка» 1914 года. Восторг для детей, которые любят технику.',
      en: 'Dozens of real steam, diesel and electric locomotives in the open air, a couple of minutes from the North Station. The oldest is the 1914 “Ovechka” steam engine. A treat for kids who love machines.',
    }},
  {id: 'T024', map: 'https://maps.app.goo.gl/foZbhjR8df4Si9d9A',
    area: {ru: 'Музей', en: 'Museum'},
    title: {ru: 'Музей природы', en: 'Museum of Nature'},
    text: {
      ru: 'Один из старейших музеев Средней Азии: животные стоят в диорамах — воссозданных кусочках настоящих ландшафтов, есть останки мамонтов и редкие птицы. Рядом метро «Чорсу».',
      en: 'One of the oldest museums in Central Asia: animals stand in dioramas recreating real landscapes, plus mammoth remains and rare birds. Next to Chorsu metro station.',
    }},
  {id: 'T049', map: 'https://maps.app.goo.gl/dMibHCc7X1b12stB6',
    area: {ru: 'Музей', en: 'Museum'},
    title: {ru: 'Геологический музей', en: 'Geological Museum'},
    text: {
      ru: 'Кости и отпечатки динозавров, бивень южного мамонта, минералы и драгоценные камни. Музей переехал в новое трёхэтажное здание с интерактивными экспонатами, которые можно трогать и крутить.',
      en: 'Dinosaur bones and footprints, a southern mammoth tusk, minerals and gemstones. The museum has moved into a new three-storey building with interactive exhibits kids can touch and spin.',
    }},
  {id: 'T013', map: 'https://maps.app.goo.gl/rrM7QppRKwVrzMCP7',
    area: {ru: 'Парк · вечером', en: 'Park · evening'},
    title: {ru: 'Tashkent City Park и музей восковых фигур', en: 'Tashkent City Park and the wax museum'},
    text: {
      ru: 'Озеро с фонтаном, светящееся «пшеничное поле» и стальные дельфины. В парке есть музей восковых фигур, где с героями можно фотографироваться, — выручит в жару или дождь. После заката — световое шоу фонтанов.',
      en: 'A lake with a fountain, a glowing “wheat field” and steel dolphins. The park has a wax museum where kids can take photos with the figures, handy in heat or rain. After sunset there is a fountain light show.',
    }},
  {id: 'T042', map: 'https://maps.app.goo.gl/ZLCtiTwSaRYRWCBk8',
    area: {ru: 'Парк · активный отдых', en: 'Park · active'},
    title: {ru: 'Экопарк', en: 'Ecopark'},
    text: {
      ru: '12 гектаров тени и газонов в центре. Аттракционов нет намеренно: вместо них деревянный городок, верёвочный парк, велодорожки и пруд с островком. Хорошо, чтобы дети побегали, а взрослые передохнули.',
      en: '12 hectares of shade and lawns in the centre. No rides on purpose: instead there is a wooden play town, a rope park, bike paths and a pond with an island. Kids run around, adults get a break.',
    }},
  {id: 'T014', map: 'https://maps.app.goo.gl/RpzXn9GhNcPdqbY77',
    area: {ru: 'Тихая прогулка', en: 'Quiet walk'},
    title: {ru: 'Японский сад', en: 'Japanese Garden'},
    text: {
      ru: 'Мостики, сад камней, пруд с карпами и золотыми рыбками, а по дорожкам свободно гуляют утки и гуси. Перед чайным домиком стоит японский барабан, который по традиции крутят. Вход платный.',
      en: 'Little bridges, a rock garden, a pond with carp and goldfish, and ducks and geese wandering the paths. In front of the tea house stands a Japanese drum that visitors traditionally spin. Paid entry.',
    }},
  {id: 'T010', map: 'https://maps.app.goo.gl/pUBMjoLoyG5Mkb7W6',
    area: {ru: 'Вид на город', en: 'City view'},
    title: {ru: 'Телебашня', en: 'TV Tower'},
    text: {
      ru: 'Самое высокое сооружение Узбекистана — 375 метров. Смотровая площадка на высоте 97 метров, а во вращающемся ресторане весь город медленно проплывает за окном. В ясную погоду видны горы.',
      en: 'The tallest structure in Uzbekistan at 375 metres. The observation deck is at 97 metres, and from the revolving restaurant the whole city slowly drifts past. On a clear day you can see the mountains.',
    }},
  {id: 'T059', map: 'https://maps.app.goo.gl/61tUe3BRcDDy8f91A',
    area: {ru: 'Для чтения', en: 'For reading'},
    title: {ru: 'Республиканская детская библиотека', en: 'Republican Children’s Library'},
    text: {
      ru: 'Сказочный особняк 1893 года с круглыми башнями — пример «туркестанского модерна». После реставрации 2023 года внутри уютные залы для детей, а снаружи небольшой амфитеатр.',
      en: 'A fairy-tale 1893 mansion with round towers, an example of “Turkestan Art Nouveau”. Restored in 2023, it has cosy rooms for children inside and a small amphitheatre outside.',
    }},
]

export function tashkentGuides(lang: Lang): Guide[] {
  if (lang === 'uz') return [] // узбекский текст — после проверки носителем
  const l = lang
  const ru = l === 'ru'
  const oneDay: Guide = {
    slug: 'one-day',
    citySlug: 'tashkent',
    title: ru ? 'Ташкент за один день' : 'Tashkent in one day',
    seoTitle: ru ? 'Ташкент за один день: маршрут по главным местам' : 'Tashkent in one day: a walking route through the highlights',
    summary: ru
      ? 'Готовый маршрут на день: старый город, базар Чорсу, метро, центр и вечерний парк. Восемь остановок по порядку, со ссылками на карту.'
      : 'A ready-made one-day route: the old town, Chorsu Bazaar, the metro, the centre and a park at night. Eight stops in order, with map links.',
    cover: null,
    intro: ru
      ? 'Если у вас в Ташкенте всего один день, проведите утро в старом городе, а вечер — в центре. Этот маршрут идёт с запада на восток: от Хазрати Имам и Чорсу на метро до сквера Амира Темура, а закат вы встретите в Tashkent City Park.\n\nВремя примерное: начните около 9 утра, к Чорсу подойдите к обеду. В музеях проверьте часы работы заранее.'
      : 'If you only have one day in Tashkent, spend the morning in the old town and the evening in the centre. This route runs west to east: from Hazrati Imam and Chorsu by metro to Amir Temur Square, ending at sunset in Tashkent City Park.\n\nTimes are approximate: start around 9 am and reach Chorsu by lunch. Check museum opening hours in advance.',
    order: 3,
    gallery: [],
    items: ONE_DAY.map((s) => item(s, l)),
    tips: {
      title: ru ? 'Советы на день' : 'Tips for the day',
      items: ru
        ? [
            'Для Хазрати Имам и мечетей нужна закрытая одежда: плечи и колени, женщинам — платок.',
            'Обедать лучше у Чорсу: плов готовят с утра, и к вечеру казаны пустеют.',
            'В метро платите бесконтактной банковской картой у турникета. Подробнее — в подборке «Метро Ташкента».',
            'Не успели всё? Оставшиеся места и рейтинг — на странице «Куда сходить в Ташкенте».',
          ]
        : [
            'Hazrati Imam and the mosques need modest clothing: shoulders and knees covered, a headscarf for women.',
            'Have lunch near Chorsu: plov is cooked in the morning, and the kazans are empty by evening.',
            'In the metro, tap a contactless bank card at the turnstile. More in our Tashkent Metro guide.',
            'Didn’t see it all? More places and the rating are on the “Where to go in Tashkent” page.',
          ],
    },
    faq: ru
      ? [
          {q: 'Что посмотреть в Ташкенте за один день?', a: 'Утром — Хазрати Имам и Центр исламской цивилизации, затем медресе Кукельдаш и обед на базаре Чорсу. Днём — на метро в центр: сквер Амира Темура и улица Сайилгох. Вечером — Tashkent City Park.'},
          {q: 'Можно ли пройти маршрут пешком?', a: 'Старый город (Хазрати Имам, Кукельдаш, Чорсу) и центр (сквер Амира Темура, Сайилгох) удобно обходить пешком, а между ними лучше проехать на метро.'},
          {q: 'Где ещё погулять вечером?', a: 'Белая мечеть Минор и набережная Анхора, Magic City с музыкальным фонтаном или пешеходная улица Сайилгох.', link: {path: '/tashkent/places', label: 'Все места Ташкента →'}},
        ]
      : [
          {q: 'What to see in Tashkent in one day?', a: 'Morning: Hazrati Imam and the Centre of Islamic Civilization, then Kukeldash Madrasah and lunch at Chorsu Bazaar. Afternoon: metro to the centre, Amir Temur Square and Sayilgoh Street. Evening: Tashkent City Park.'},
          {q: 'Can I do the route on foot?', a: 'The old town (Hazrati Imam, Kukeldash, Chorsu) and the centre (Amir Temur Square, Sayilgoh) are easy to explore on foot; take the metro between them.'},
          {q: 'Where else to go in the evening?', a: 'The white Minor Mosque and the Ankhor embankment, Magic City with its musical fountain, or Sayilgoh pedestrian street.', link: {path: '/tashkent/places', label: 'All places in Tashkent →'}},
        ],
    cta: {
      label: ru ? 'Больше мест' : 'More places',
      title: ru ? 'Куда сходить в Ташкенте: все места с рейтингом' : 'Where to go in Tashkent: all places with ratings',
      button: ru ? 'Смотреть' : 'Open',
      path: '/tashkent/places',
    },
  }
  const kids: Guide = {
    slug: 'kids',
    citySlug: 'tashkent',
    title: ru ? 'Куда сходить в Ташкенте с детьми' : 'Where to go in Tashkent with kids',
    seoTitle: ru ? 'Куда сходить в Ташкенте с детьми: 12 мест для всей семьи' : 'Where to go in Tashkent with kids: 12 family-friendly places',
    summary: ru
      ? 'Зоопарк и сафари, аттракционы, музеи с динозаврами и паровозами, парки и телебашня — 12 мест, где интересно и детям, и взрослым.'
      : 'Zoo and safari, rides, museums with dinosaurs and steam engines, parks and the TV tower: 12 places kids and adults both enjoy.',
    cover: null,
    intro: ru
      ? 'Ташкент — удобный город для поездки с детьми: много парков и фонтанов, а музеи и аттракционы сосредоточены в нескольких районах. Зоопарк с Ботаническим садом легко совместить в один день, а Tashkent City Park и Magic City лучше оставить на вечер, когда включаются подсветка и фонтаны.'
      : 'Tashkent is an easy city for a family trip: lots of parks and fountains, with museums and rides grouped in a few areas. The zoo and the Botanical Garden fit into one day, and Tashkent City Park and Magic City are best saved for the evening, when the lights and fountains come on.',
    order: 4,
    gallery: [],
    items: KIDS.map((s) => item(s, l)),
    tips: {
      title: ru ? 'Советы для поездки с детьми' : 'Tips for travelling with kids',
      items: ru
        ? [
            'Летом днём в Ташкенте жарко: парки и зоопарк оставьте на утро или вечер, а в полдень идите в музеи.',
            'В Magic City вход бесплатный, а аттракционы платные — договоритесь с детьми заранее, на что идёте.',
            'Часы работы и цены меняются — проверьте на сайте или в соцсетях места перед поездкой.',
          ]
        : [
            'Summer afternoons are hot: do parks and the zoo in the morning or evening, and museums at midday.',
            'Magic City is free to enter but rides are paid, so agree with the kids beforehand what you will do.',
            'Opening hours and prices change: check the place’s website or social media before you go.',
          ],
    },
    faq: ru
      ? [
          {q: 'Куда сходить в Ташкенте с детьми бесплатно?', a: 'Обычно без билета можно погулять по Magic City (аттракционы там платные), Tashkent City Park и Экопарку и посмотреть вечерние фонтаны. Во время праздничных ярмарок вход в Tashkent City Park бывал платным, так что перед поездкой проверьте.'},
          {q: 'Что делать с детьми в Ташкенте в жару или дождь?', a: 'Идите в музеи: Геологический (динозавры и интерактивные экспонаты), Музей природы с диорамами или музей восковых фигур в Tashkent City Park.'},
          {q: 'Где посмотреть животных?', a: 'В Ташкентском зоопарке рядом с Ботаническим садом и в сафари-парке Magic Safari в 20–40 минутах от центра.'},
        ]
      : [
          {q: 'Where to go with kids in Tashkent for free?', a: 'You can usually walk around Magic City (rides are paid), Tashkent City Park and Ecopark without a ticket and watch the evening fountains. Tashkent City Park has charged entry during holiday fairs, so check before you go.'},
          {q: 'What to do with kids in Tashkent in heat or rain?', a: 'Go to a museum: the Geological Museum (dinosaurs and interactive exhibits), the Museum of Nature with its dioramas, or the wax museum in Tashkent City Park.'},
          {q: 'Where to see animals?', a: 'At Tashkent Zoo next to the Botanical Garden, and at Magic Safari, 20–40 minutes from the centre.'},
        ],
    cta: {
      label: ru ? 'Больше мест' : 'More places',
      title: ru ? 'Все места Ташкента — с фильтром «С детьми»' : 'All places in Tashkent, with a “With kids” filter',
      button: ru ? 'Смотреть' : 'Open',
      path: '/tashkent/places',
    },
  }
  return [oneDay, kids]
}
