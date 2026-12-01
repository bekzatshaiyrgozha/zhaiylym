export const LANGS = { kk: 'Қаз', ru: 'Рус', en: 'Eng' }

export const T = {
  en: {
    tagline: 'Plan grazing. Let the land rest.', demo: 'Demo: pastures on this map are fictional', online: 'Online', offline: 'Offline: the app still works',
    map: 'Pasture map', mapHint: 'Choose a pasture to see or update its condition.', herd: 'Your herd', region: 'Region and steppe type', stay: 'Longest stay in one place (days)',
    sheep: 'Sheep and goats', cattle: 'Cattle', horses: 'Horses', camels: 'Camels',
    good: 'Good', satisfactory: 'Satisfactory', poor: 'Poor', veryPoor: 'Very poor', condition: 'Condition you see today', water: 'Water is available', area: 'Area', ha: 'ha', distance: 'From the village', km: 'km',
    feeds: 'Feeds your herd for', days: 'days', rest: 'Let it rest', restWhy: 'The land is too degraded to graze now.', noWater: 'No water', waterWhy: 'Repair the well to use this pasture.',
    plan: 'Rotation for the season', day: 'Days', empty: 'Enter your animals to get a plan.', ok: 'The whole season is covered', okWhy: (p) => `${p.covered} of ${p.season} days, without exceeding the official norm.`,
    short: (n) => `${n} days are not covered`, shortWhy: 'Find more pasture, restore a well, or keep fewer animals.', gain: (d) => `Repairing this well would add ${d} grazing days.`,
    data: 'Your data stays on this phone', dataWhy: 'Herd size and plans are never sent anywhere. You decide what to share.', exportMine: 'Download my data', exportAnon: 'Download anonymous report', anonWhy: 'Only pasture conditions. No herd, position or name.', del: 'Delete my data', delAsk: 'Delete your herd and all changes from this device?',
    source: 'Hectares per animal: Ministry of Agriculture order No. 3-3/332, amended 2024', note: 'This prototype is a planning aid, not official advice.',
  },
  ru: {
    tagline: 'Планируйте выпас. Дайте земле отдохнуть.', demo: 'Демо: пастбища на карте вымышленные', online: 'Онлайн', offline: 'Офлайн: приложение работает',
    map: 'Карта пастбищ', mapHint: 'Выберите пастбище, чтобы увидеть или обновить его состояние.', herd: 'Ваш скот', region: 'Регион и тип степи', stay: 'Максимум на одном месте (дней)',
    sheep: 'Овцы и козы', cattle: 'Крупный рогатый скот', horses: 'Лошади', camels: 'Верблюды',
    good: 'Хорошее', satisfactory: 'Удовлетворительное', poor: 'Плохое', veryPoor: 'Очень плохое', condition: 'Состояние сегодня', water: 'Вода есть', area: 'Площадь', ha: 'га', distance: 'От села', km: 'км',
    feeds: 'Хватит вашему скоту на', days: 'дней', rest: 'Дайте отдохнуть', restWhy: 'Земля слишком истощена для выпаса.', noWater: 'Нет воды', waterWhy: 'Почините колодец, чтобы использовать это пастбище.',
    plan: 'График выпаса на сезон', day: 'Дни', empty: 'Введите поголовье, чтобы получить план.', ok: 'Сезон закрыт полностью', okWhy: (p) => `${p.covered} из ${p.season} дней без превышения официальной нормы.`,
    short: (n) => `Не хватает дней: ${n}`, shortWhy: 'Найдите ещё пастбище, почините колодец или сократите поголовье.', gain: (d) => `Ремонт колодца добавит дней выпаса: ${d}.`,
    data: 'Ваши данные остаются на телефоне', dataWhy: 'Поголовье и планы никуда не отправляются. Вы решаете, чем делиться.', exportMine: 'Скачать мои данные', exportAnon: 'Скачать анонимный отчёт', anonWhy: 'Только состояние пастбищ. Без скота, места и имени.', del: 'Удалить мои данные', delAsk: 'Удалить поголовье и все изменения с этого устройства?',
    source: 'Гектаров на голову: приказ Минсельхоза № 3-3/332 в редакции 2024 года', note: 'Прототип помогает планировать и не заменяет официальные рекомендации.',
  },
  kk: {
    tagline: 'Жайылымды жоспарла. Жерге тыныс бер.', demo: 'Демо: картадағы жайылымдар ойдан алынған', online: 'Онлайн', offline: 'Интернетсіз де жұмыс істейді',
    map: 'Жайылым картасы', mapHint: 'Күйін көру немесе жаңарту үшін жайылымды таңдаңыз.', herd: 'Сіздің малыңыз', region: 'Өңір және дала түрі', stay: 'Бір жерде ең көп тұру (күн)',
    sheep: 'Қой мен ешкі', cattle: 'Ірі қара', horses: 'Жылқы', camels: 'Түйе',
    good: 'Жақсы', satisfactory: 'Қанағаттанарлық', poor: 'Нашар', veryPoor: 'Өте нашар', condition: 'Бүгінгі күйі', water: 'Су бар', area: 'Ауданы', ha: 'га', distance: 'Ауылдан', km: 'км',
    feeds: 'Малыңызға жетеді', days: 'күн', rest: 'Тынықтыру керек', restWhy: 'Жер қатты тозған, қазір мал жаюға болмайды.', noWater: 'Су жоқ', waterWhy: 'Бұл жайылымды пайдалану үшін құдықты жөндеу керек.',
    plan: 'Маусымдық ауысым жоспары', day: 'Күндер', empty: 'Жоспар алу үшін мал санын енгізіңіз.', ok: 'Бүкіл маусымға жетеді', okWhy: (p) => `${p.season} күннің ${p.covered} күні, ресми нормадан асырмай.`,
    short: (n) => `${n} күнге жайылым жетпейді`, shortWhy: 'Қосымша жайылым табыңыз, құдықты жөндеңіз немесе мал санын азайтыңыз.', gain: (d) => `Құдық жөнделсе, тағы ${d} күнге жетеді.`,
    data: 'Деректеріңіз осы телефонда қалады', dataWhy: 'Мал саны мен жоспар ешқайда жіберілмейді. Немен бөлісуді өзіңіз шешесіз.', exportMine: 'Деректерімді жүктеу', exportAnon: 'Анонимді есепті жүктеу', anonWhy: 'Тек жайылым күйі. Мал саны, орны, аты жоқ.', del: 'Деректерімді өшіру', delAsk: 'Мал саны мен барлық өзгерісті осы құрылғыдан өшіру керек пе?',
    source: 'Бір басқа қажет гектар: АШМ № 3-3/332 бұйрығы, 2024 жылғы редакция', note: 'Прототип жоспарлауға көмектеседі, ресми кеңесті алмастырмайды.',
  },
}
