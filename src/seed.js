const db = require('./db');
const { hashPassword } = require('./auth');
const { getDemoPassword } = require('./demo-password');
const { slugify } = require('./util');


const teachers = [
  {
    name: 'Б. Сарантуяа',
    email: 'sarantuya@bilig.mn',
    title: 'Frontend хөгжүүлэгч · 8 жил',
    bio: 'React болон орчин үеийн JavaScript чиглэлээр 8 жил ажиллаж, 20 гаруй бүтээгдэхүүний интерфейсийг бүтээсэн. Код бичихээс гадна шинэ хөгжүүлэгчдийг бэлтгэх дуртай.',
    avatar_color: '#4f46e5'
  },
  {
    name: 'Д. Тэмүүлэн',
    email: 'temuulen@bilig.mn',
    title: 'Өгөгдлийн шинжээч · 6 жил',
    bio: 'Python, SQL болон өгөгдлийн шинжилгээний чиглэлээр ажилладаг. Томоохон компаниудад шийдвэр гаргахад туслах тайлан, дашборд бүтээсэн туршлагатай.',
    avatar_color: '#0d9488'
  },
  {
    name: 'Г. Ануужин',
    email: 'anuujin@bilig.mn',
    title: 'UI/UX дизайнер · 5 жил',
    bio: 'Хэрэглэгчийн судалгаа, прототип, дизайн систем чиглэлээр ажилладаг. Дизайныг зөвхөн гоёл чимэглэл биш, шийдэл гэж үздэг.',
    avatar_color: '#db2777'
  }
];

const students = [
  { name: 'А. Номин', email: 'nomin@bilig.mn', avatar_color: '#7c3aed' },
  { name: 'Э. Билгүүн', email: 'bilguun@bilig.mn', avatar_color: '#2563eb' },
  { name: 'С. Төгөлдөр', email: 'togoldor@bilig.mn', avatar_color: '#ea580c' },
  { name: 'М. Хүслэн', email: 'khuslen@bilig.mn', avatar_color: '#059669' }
];

const courses = [
  {
    teacher: 'sarantuya@bilig.mn',
    title: 'Орчин үеийн JavaScript',
    summary: 'ES6+ болон практик төслүүдээр JavaScript-ийг бүрэн эзэмшээрэй.',
    description:
      'Энэ сургалт нь JavaScript-ийг тэгээс эхлээд орчин үеийн стандартаар бичих чадварыг олгоно. Хувьсагч, функц, объект, массив, Promise, async/await болон модулийн системийг жишээ төслүүдээр дамжуулан тайлбарлана.',
    category: 'Хөгжүүлэлт',
    level: 'Эхлэл',
    hours: 24,
    price: 0,
    cover: 'indigo',
    lessons: [
      {
        title: 'JavaScript гэж юу вэ?',
        summary: 'Хэлний үүрэг, ажиллах орчин, эхний програмын тухай.',
        duration: 18,
        content: `## Хичээлийн зорилго
JavaScript бол веб хуудсанд амьдрал өгдөг хэл юм. Энэ хичээлээр та хэл яагаад үүссэн, өнөөдөр хаана ашиглагддаг талаар ойлголт авна.

## Үндсэн ойлголтууд
- **ECMAScript** — хэлний стандарт, жил бүр шинэчлэгддэг.
- **Орчин** — хөтөч болон Node.js дээр ажилладаг.
- **Гүйцэтгэл** — кодыг мөр дараалан тайлбарлаж ажиллуулдаг.

> Сайн код бол зөвхөн ажилладаг код биш, уншиж ойлгомжтой код юм.

## Эхний програм
\`console.log('Сайн уу, дэлхий!')\` гэж бичиж хөтчийн консоль дээр ажиллуулж үзээрэй.`
      },
      {
        title: 'Хувьсагч ба өгөгдлийн төрөл',
        summary: 'let, const, примитив төрлүүд, төр хувиргалт.',
        duration: 24,
        content: `## Хувьсагч зарлах
Орчин үеийн JavaScript-д \`let\` болон \`const\`-ийг ашиглана. Дахин оноохгүй бол \`const\`-ыг сонгох нь илүү аюулгүй.

## Примитив төрлүүд
- string — текст
- number — тоо
- boolean — үнэн/худал
- null ба undefined — утга байхгүй байдал
- symbol, bigint — тусгай тохиолдолд

## Төр хувиргалт
\`Number('42')\`, \`String(42)\`, \`Boolean('')\` зэрэг функцуудыг ашиглана. Илүү ойлгомжтой байхын тулд \`===\` харьцуулалтыг ашиглахыг зөвлөж байна.`
      },
      {
        title: 'Функц ба scope',
        summary: 'Функц зарлах, arrow function, closure.',
        duration: 22,
        content: `## Функцийн төрлүүд
\`function\` түлхүүр үг, arrow функц, мөн объектын арга хэлбэрээр функцийг тодорхойлж болно.

## Scope
Хувьсагч блок дотор төрнө. \`var\` нь функцийн scope-той, харин \`let\` ба \`const\` блокийн scope-той.

## Closure
Дотоод функц гадаад функцын хувьсагчийг санаж үлддэг. Энэ нь private төлөв, тоолуур зэрэг бүтээхэд хэрэгтэй.`
      },
      {
        title: 'Массив ба объект',
        summary: 'map, filter, reduce болон объектын деструктур.',
        duration: 26,
        content: `## Массивын аргууд
- \`map\` — элемент бүрийг хувиргана
- \`filter\` — нөхцөлд тохирох элементүүдийг үлдээнэ
- \`reduce\` — бүх элементийг нэг утга болгоно

## Деструктур
\`const { name, age } = user\` хэлбэрээр объектоос утга салгаж авна. Массив дээр \`const [first, ...rest] = list\` гэж бичнэ.

> Эдгээр аргуудыг зөв ашигласнаар давталтын код илүү цэвэр болно.`
      },
      {
        title: 'Асинхрон JavaScript',
        summary: 'Promise, async/await, алдаа барих.',
        duration: 28,
        content: `## Яагаад асинхрон хэрэгтэй вэ?
Сүлжээний хүсэлт, файл унших зэрэг удаан үйлдэл нь үндсэн урсгалыг блоклох ёсгүй.

## Promise
Promise нь \`pending\`, \`fulfilled\`, \`rejected\` гэсэн гурван төлөвтэй.

## async/await
\`async\` функцийн дотор \`await\` ашигласнаар кодыг синхрон мэт уншина. Алдааг \`try/catch\`-ээр барина.

\`\`\`
try {
  const res = await fetch('/api/courses');
  const data = await res.json();
  console.log(data);
} catch (error) {
  console.error(error);
}
\`\`\``
      },
      {
        title: 'Жижиг төсөл: Course list',
        summary: 'Сурсан зүйлээ ашиглан жагсаалт бүтээх.',
        duration: 30,
        content: `## Даалгавар
1. Сургалтуудын массивыг үүсгэ.
2. \`filter\`-ээр түвшингээр шүү.
3. \`map\`-аар DOM элемент үүсгэ.
4. Хайлтын талбарын утгыг \`input\` үйл явдалд холбож, жагсаалтыг шинэчил.

## Шалгуур
- Функц бүрийг тусад нь бичсэн байх.
- Хувьсагчийн нэр ойлгомжтой байх.
- Алдаа гарсан үед хоосон төлөвийг харуул.`
      }
    ]
  },
  {
    teacher: 'sarantuya@bilig.mn',
    title: 'React-ийн үндэс',
    summary: 'Компонент, hook, төлөв удирдлагаар интерфейс бүтээх.',
    description:
      'React нь орчин үеийн вэб интерфейсийн хамгийн өргөн хэрэглэгддэг сан. Энэ сургалтад компонент, props, state, useEffect болон формыг зөв зохион байгуулах аргыг практик жишээгээр үзүүлнэ.',
    category: 'Хөгжүүлэлт',
    level: 'Дунд',
    hours: 20,
    price: 250000,
    cover: 'sky',
    lessons: [
      {
        title: 'React-ийн сэтгэлгээ',
        summary: 'Компонент, UI-г хэрхэн жижиг хэсгүүдэд хуваах вэ.',
        duration: 20,
        content: `## Компонент гэж юу вэ?
Компонент нь өөрийн төлөв, дүрслэлтэй бие даасан нэгж юм. UI-г жижиг, дахин ашиглагдах хэсгүүдэд хуваах нь өөрчлөлт хийхэд хялбар болгодог.

## Эхний компонент
\`function Welcome() { return <h1>Сайн байна уу</h1>; }\` гэж зарлана. Компонентын нэр үргэлж том үсгээр эхэлнэ.`
      },
      {
        title: 'Props ба state',
        summary: 'Өгөгдөл дамжуулах, useState hook.',
        duration: 24,
        content: `## Props
Эцэг компонентөөс хүү компонент руу өгөгдөл дамжуулна. Props нь зөвхөн уншигдана.

## State
\`useState\` нь компонентын дотоод төлөвийг удирдана. Төлөв өөрчлөгдөхөд React дүрслэлийг шинэчилнэ.

> Төлөвийг хэзээ ч шууд өөрчлөхгүй, харин setter функцээр солино.`
      },
      {
        title: 'useEffect ба өгөгдөл татах',
        summary: 'Хажуугийн үйлдлийг зөв зохион байгуулах.',
        duration: 26,
        content: `## Хажуугийн үйлдэл
\`useEffect\` нь API дуудах, захиалга цуцлах, DOM-той ажиллах зэрэгт хэрэглэгдэнэ.

## Cleanup
Функц буцааснаар эффектийг цэвэрлэнэ. Жишээ нь \`AbortController\`-оор хүсэлтийг цуцална.

## Хуучин утгын асуудал
Хамааралтын массивыг зөв бөглөхгүй бол хуучин state уншигдана.`
      },
      {
        title: 'Форм ба валлидаци',
        summary: 'Controlled input, алдааны төлөв.',
        duration: 24,
        content: `## Controlled input
Утгыг state-д хадгалж, \`onChange\`-оор шинэчилнэ. Ингэснээр валлидацийг шууд харуулах боломжтой.

## Алдааны төлөв
Талбар бүрт алдааны мессеж хадгалж, илгээх үед шалгана. Хэрэглэгчид ойлгомжтой монгол хэлээр мессеж бичих нь чухал.`
      },
      {
        title: 'Төсөл: Сургалтын каталог',
        summary: 'Бүрэлдэхүүн хэсгүүдийг нэгтгэх.',
        duration: 40,
        content: `## Зорилго
Өмнөх хичээлүүдээр сурсан компонент, props, state, effect-ийг ашиглан сургалтын каталог бүтээ.

## Алхмууд
1. \`CourseCard\` компонент бүтээ.
2. API-аас өгөгдөл тат.
3. Хайлт ба шүүлтийг төлөвөөр удирд.
4. Ачаалж байх ба хоосон төлөвийг харуул.`
      }
    ]
  },
  {
    teacher: 'temuulen@bilig.mn',
    title: 'Python програмчлалын үндэс',
    summary: 'Эхлэгчдэд зориулсан Python: синтакс, өгөгдлийн бүтэц, функц.',
    description:
      'Python бол өгөгдлийн шинжилгээ, автоматжуулалт, вэб хөгжүүлэлтэд өргөн хэрэглэгддэг хэл. Энэ сургалт нь програмчлалын туршлагагүй хүмүүст зориулагдсан бөгөөд бодит даалгавруудыг шийдвэрлэх чадварт хүргэнэ.',
    category: 'Өгөгдөл',
    level: 'Эхлэл',
    hours: 22,
    price: 0,
    cover: 'emerald',
    lessons: [
      {
        title: 'Python-той танилцах',
        summary: 'Суулгац, REPL, эхний програм.',
        duration: 16,
        content: `## Суулгац
Python-ыг албан ёсны сайтаас татаж суулгана. Суулгасны дараа терминал дээр \`python --version\` гэж шалгана.

## REPL
\`python\` командаар интерактив горимд орж, мөр бүрээр код туршиж болно.

## Эхний програм
\`print("Сайн байна уу")\` — Python-д хаалт, цэг таслал хэрэггүй, indentation чухал.`
      },
      {
        title: 'Өгөгдлийн бүтэц',
        summary: 'list, dict, tuple, set.',
        duration: 24,
        content: `## Жагсаалт
\`[1, 2, 3]\` — эрэмбэтэй, өөрчлөгдөх боломжтой.

## Dictionary
\`{"name": "Номин"}\` — түлхүүр-утгын хос.

## Tuple ба set
Tuple өөрчлөгдөхгүй, set давхардалгүй элементүүдийг хадгална.

> Зөв бүтцийг сонгох нь кодын хурд, уншигдах байдалд шууд нөлөөлнө.`
      },
      {
        title: 'Функц ба модуль',
        summary: 'def, параметр, импорт.',
        duration: 22,
        content: `## Функц
\`def greet(name):\` гэж зарлаж, \`return\`-ээр утга буцаана.

## Модуль
\`import math\`, \`from datetime import date\` хэлбэрээр бэлэн кодыг ашиглана. Өөрийн модулийг тусдаа \`.py\` файлд бичнэ.`
      },
      {
        title: 'Файл ба өгөгдөл',
        summary: 'CSV унших, бичих.',
        duration: 26,
        content: `## Файл унших
\`with open('data.csv') as f:\` хэлбэрийг ашигласнаар файл автоматаар хаагдана.

## CSV
\`csv\` модулийн \`DictReader\` нь мөр бүрийг dictionary болгоно. Энэ нь өгөгдөл боловсруулахад хялбар.`
      },
      {
        title: 'Жижиг төсөл: Дүнгийн тооцоолол',
        summary: 'Сурагчдын дүнг боловсруулах скрипт.',
        duration: 30,
        content: `## Даалгавар
CSV файлаас сурагчдын дүнг уншиж, дундаж, хамгийн өндөр, хамгийн бага оноог тооцоол.

## Шаардлага
- Функц ашигласан байх.
- Хоосон мөр, буруу форматтай мөрийг алгасах.
- Үр дүнг цэвэрхэн хэвлэх.`
      }
    ]
  },
  {
    teacher: 'temuulen@bilig.mn',
    title: 'Өгөгдлийн шинжилгээ: SQL ба Pandas',
    summary: 'SQL асуулга, Pandas-аар бодит өгөгдөл дүн шинжилгээ хийх.',
    description:
      'Байгууллагын өгөгдлөөс утга учиртай дүгнэлт гаргах ур чадварыг олгоно. SQL-ийн үндсэн асуулгаас эхлээд Pandas-аар цэвэрлэх, бүлэглэх, дүрслэх хүртэлх бүрэн урсгалыг үзнэ.',
    category: 'Өгөгдөл',
    level: 'Дунд',
    hours: 30,
    price: 320000,
    cover: 'amber',
    lessons: [
      {
        title: 'SQL-ийн үндэс',
        summary: 'SELECT, WHERE, JOIN.',
        duration: 28,
        content: `## Асуулгын бүтэц
\`SELECT\`, \`FROM\`, \`WHERE\`, \`GROUP BY\`, \`ORDER BY\` гэсэн дарааллыг санаарай.

## JOIN
Хүснэгтүүдийг түлхүүрээр холбоно. \`LEFT JOIN\` нь тохирох мөргүй ч зүүн талын мөрийг үлдээнэ.

> Эхлээд асуулгаа жижиг хэсгүүдэд хувааж, алхам алхмаар шалгах нь алдаа багасгана.`
      },
      {
        title: 'Pandas-ийн үндэс',
        summary: 'DataFrame, сонголт, шүүлт.',
        duration: 30,
        content: `## DataFrame
Pandas-ийн гол бүтэц нь DataFrame — хүснэгт мэт өгөгдөл.

## Шүүлт
\`df[df['score'] > 80]\` гэж нөхцөлөөр шүүнэ. \`loc\` ба \`iloc\` нь мөр, багана сонгоход хэрэглэгдэнэ.`
      },
      {
        title: 'Өгөгдөл цэвэрлэх',
        summary: 'Missing value, төр хувиргалт, давхардал.',
        duration: 32,
        content: `## Алхамууд
1. \`df.info()\`-оор бүтцийг хар.
2. Хоосон утгыг \`isna()\`-аар илрүүл.
3. Шаардлагатай бол \`fillna\` эсвэл \`dropna\` ашигла.
4. Давхардсан мөрийг \`drop_duplicates\`-аар устга.

## Анхаарах зүйл
Өгөгдлийг устгахаас өмнө нөөц хуулбар хадгах нь зөв.`
      },
      {
        title: 'Бүлэглэлт ба дүрслэл',
        summary: 'groupby, агрегат, график.',
        duration: 32,
        content: `## Бүлэглэх
\`df.groupby('course')['score'].mean()\` нь сургалт бүрийн дундаж дүнг гаргана.

## Дүрслэл
Matplotlib-аар график зурж, дүгнэлтээ тодорхой харуул. График бүрт гарчиг, тэнхлэгийн шошго заавал бичнэ.`
      },
      {
        title: 'Төсөл: Борлуулалтын тайлан',
        summary: 'Бодит өгөгдлөөр дүн шинжилгээ хийх.',
        duration: 45,
        content: `## Зорилго
Борлуулалтын өгөгдлийг ашиглан сар бүрийн орлого, шилдэг бүтээгдэхүүн, бууралтын шалтгааныг тодорхойл.

## Гаралт
- Цэвэрлэсэн өгөгдөл
- 3 гол дүгнэлт
- Дэмжих 2 график`
      }
    ]
  },
  {
    teacher: 'anuujin@bilig.mn',
    title: 'UI/UX дизайны үндэс',
    summary: 'Хэрэглэгчийн судалгаанаас эхлээд цэвэрхэн интерфейс бүтээх.',
    description:
      'Дизайн бол зөвхөн өнгө, фонт биш — хэрэглэгчийн асуудлыг шийдэх арга юм. Энэ сургалтад судалгаа, мэдээллийн архитектур, прототип, визуал шатлал, дизайн системийг бодит төслөөр дадлагажуулна.',
    category: 'Дизайн',
    level: 'Эхлэл',
    hours: 18,
    price: 180000,
    cover: 'rose',
    lessons: [
      {
        title: 'Дизайны сэтгэлгээ',
        summary: 'Хэрэглэгчийн асуудлыг ойлгох.',
        duration: 20,
        content: `## Хэрэглэгчийн төвтэй дизайн
Эхлээд хэрэглэгч хэн болох, тэдний зорилго, саад тотгорыг ойлгох хэрэгтэй.

## Судалгааны аргууд
- Ярилцлага
- Ажиглалт
- Санал асуулга
- Өрсөлдөгчийн шинжилгээ

> Шийдэл санал болгохоос өмнө асуудлыг зөв тодорхойл.`
      },
      {
        title: 'Визуал шатлал',
        summary: 'Хэмжээ, өнгө, зайгаар анхаарлыг чиглүүлэх.',
        duration: 22,
        content: `## Шатлал гэж юу вэ?
Хэрэглэгчийн нүд хамгийн түрүүнд юу харах ёстойг тодорхойлох нь визуал шатлал юм.

## Хэрэгслүүд
- **Хэмжээ** — гарчиг том, тайлбар жижиг.
- **Өнгө** — гол үйлдэлд тод өнгө.
- **Зай** — бүлгүүдийг тусгаарлана.
- **Жин** — тод, нимгэн фонт.`
      },
      {
        title: 'Өнгө ба типографи',
        summary: 'Цэвэрхэн палитр, уншигдах фонт сонгох.',
        duration: 24,
        content: `## Палитр
Нэг гол өнгө, саармаг өнгөнүүд, анхааруулах өнгө. Хэт олон өнгө хэрэглэхээс зайлсхий.

## Типографи
Гарчиг ба үндсэн текстэд 2 фонт хангалттай. Мөрийн өндөр 1.5-1.7 байх нь уншихад таатай.

## Хүртээмж
Текстийн контраст хангалттай байх, үсгийн хэмжээ 16px-ээс багагүй байхыг зөвлөнө.`
      },
      {
        title: 'Figma-гаар прототип',
        summary: 'Frame, component, auto layout.',
        duration: 28,
        content: `## Үндсэн ойлголт
Frame нь дэлгэцийн хүрээ, Component нь давтагдах элемент, Auto layout нь зайг автоматаар удирдана.

## Прототип
Товчлуурт үйлдэл холбож, бодит урсгалыг туршуулна. Энэ нь хөгжүүлэлтийн өмнө алдааг олоход тусална.`
      },
      {
        title: 'Дизайн систем',
        summary: 'Токен, компонентын номын сан.',
        duration: 24,
        content: `## Яагаад хэрэгтэй вэ?
Багийн гишүүд нэг хэв маягийг баримталж, давхар ажил багасна.

## Бүтэц
- Өнгө, зай, фонтын токен
- Товч, форм, карт зэрэг компонент
- Хэрэглээний дүрэм, жишээ`
      }
    ]
  },
  {
    teacher: 'anuujin@bilig.mn',
    title: 'Figma: Практик прототип',
    summary: 'Бодит төслийн прототипийг алхам алхмаар бүтээх.',
    description:
      'Figma-гийн бүрэн боломжийг ашиглан интерактив прототип бүтээх сургалт. Компонентын систем, auto layout, variant, prototyping болон хамтын ажиллагааны аргуудыг хамарна.',
    category: 'Дизайн',
    level: 'Дунд',
    hours: 16,
    price: 220000,
    cover: 'violet',
    lessons: [
      {
        title: 'Auto layout дэлгэрэнгүй',
        summary: 'Уян хатан бүтэц зохиох.',
        duration: 26,
        content: `## Auto layout
Элементүүдийг босоо, хэвтээ байрлуулж, зай ба padding-ийг автоматаар тооцоолно.

## Практик зөвлөмж
Карт, товч, жагсаалтыг auto layout-оор бүтээвэл агуулга өөрчлөгдөхөд дизайн эвдрэхгүй.`
      },
      {
        title: 'Component variant',
        summary: 'Төлөв, хэмжээг нэг компонентод нэгтгэх.',
        duration: 24,
        content: `## Variant
Нэг товчны default, hover, disabled төлөвийг variant болгон нэгтгэнэ. Ингэснээр дизайн цэвэр, засвар хялбар болно.

## Нэрлэх дүрэм
\`Button / Primary / Hover\` гэх мэт тогтмол нэршил хэрэглэ.`
      },
      {
        title: 'Интерактив прототип',
        summary: 'Урсгал, trigger, animation.',
        duration: 28,
        content: `## Урсгал холбох
Дэлгэцүүдийг trigger-ээр холбож, шилжилтийн хөдөлгөөнийг тохируулна.

## Туршилт
Прототипийг 3-5 хэрэглэгчид туршуулж, төөрөгдөл үүсгэх цэгүүдийг тэмдэглэ.`
      },
      {
        title: 'Төсөл: Захиалгын апп',
        summary: 'Бүрэн урсгалтай прототип бүтээх.',
        duration: 40,
        content: `## Даалгавар
Хоол захиалгын аппын 4 дэлгэц бүтээ: нүүр, цэс, сагс, баталгаажуулалт.

## Шалгуур
- Нэг дизайн систем ашиглах
- Товч бүр auto layout-той
- Үндсэн урсгал прототипээр ажиллах`
      }
    ]
  }
];

const enrollmentPlan = [
  { student: 'nomin@bilig.mn', course: 'Орчин үеийн JavaScript', completed: 5, grade: { score: 92, feedback: 'Маш сайн ажилласан. Асинхрон хэсгийг бүрэн ойлгосон байна.' } },
  { student: 'nomin@bilig.mn', course: 'React-ийн үндэс', completed: 2, grade: null },
  { student: 'nomin@bilig.mn', course: 'UI/UX дизайны үндэс', completed: 1, grade: { score: 84, feedback: 'Визуал шатлалын даалгавар сайн. Өнгөний контрастыг сайжруулж болно.' } },
  { student: 'bilguun@bilig.mn', course: 'Орчин үеийн JavaScript', completed: 3, grade: { score: 76, feedback: 'Суурь ойлголт зөв. Closure сэдвээр дахин давт.' } },
  { student: 'bilguun@bilig.mn', course: 'Python програмчлалын үндэс', completed: 2, grade: null },
  { student: 'togoldor@bilig.mn', course: 'Python програмчлалын үндэс', completed: 4, grade: { score: 88, feedback: 'Файл боловсруулалтын даалгавар цэвэрхэн бичигдсэн.' } },
  { student: 'togoldor@bilig.mn', course: 'Өгөгдлийн шинжилгээ: SQL ба Pandas', completed: 1, grade: null },
  { student: 'khuslen@bilig.mn', course: 'UI/UX дизайны үндэс', completed: 5, grade: { score: 95, feedback: 'Дизайн системийн даалгавар маш сайн. Баяр хүргэе!' } },
  { student: 'khuslen@bilig.mn', course: 'Figma: Практик прототип', completed: 3, grade: { score: 89, feedback: 'Прототипийн урсгал ойлгомжтой. Animation-ыг бага зэрэг зөөллөх.' } }
];

function clear() {
  db.exec(`
    DELETE FROM lesson_completions;
    DELETE FROM grades;
    DELETE FROM enrollments;
    DELETE FROM lessons;
    DELETE FROM courses;
    DELETE FROM sessions;
    DELETE FROM users;
    DELETE FROM sqlite_sequence;
  `);
}

function updateDemoPasswords(password) {
  const passwordHash = hashPassword(password);
  const update = db.prepare(
    'UPDATE users SET password_hash = ? WHERE email = ? AND role = ?'
  );
  const run = db.transaction(() => {
    for (const teacher of teachers) update.run(passwordHash, teacher.email, 'teacher');
    for (const student of students) update.run(passwordHash, student.email, 'student');
  });
  run();
}

function seed({ force = false } = {}) {
  const demoPassword = getDemoPassword();
  const userCount = db.prepare('SELECT COUNT(*) AS count FROM users').get().count;
  if (userCount > 0 && !force) {
    updateDemoPasswords(demoPassword);
    return false;
  }

  const run = db.transaction(() => {
    if (force) clear();

    const insertUser = db.prepare(`
      INSERT INTO users (name, email, password_hash, role, title, bio, avatar_color)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const passwordHash = hashPassword(demoPassword);

    const teacherIds = new Map();
    for (const teacher of teachers) {
      const info = insertUser.run(
        teacher.name, teacher.email, passwordHash, 'teacher',
        teacher.title, teacher.bio, teacher.avatar_color
      );
      teacherIds.set(teacher.email, info.lastInsertRowid);
    }

    const studentIds = new Map();
    for (const student of students) {
      const info = insertUser.run(
        student.name, student.email, passwordHash, 'student', '', '', student.avatar_color
      );
      studentIds.set(student.email, info.lastInsertRowid);
    }

    const insertCourse = db.prepare(`
      INSERT INTO courses (teacher_id, title, slug, summary, description, category, level, hours, price, cover)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertLesson = db.prepare(`
      INSERT INTO lessons (course_id, position, title, summary, content, duration_min)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    const courseIds = new Map();
    const courseIdsByTitle = new Map();

    for (const course of courses) {
      const slug = slugify(course.title);
      const info = insertCourse.run(
        teacherIds.get(course.teacher), course.title, slug, course.summary,
        course.description, course.category, course.level, course.hours, course.price, course.cover
      );
      const courseId = info.lastInsertRowid;
      courseIds.set(slug, courseId);
      courseIdsByTitle.set(course.title, courseId);

      course.lessons.forEach((lesson, index) => {
        insertLesson.run(
          courseId, index + 1, lesson.title, lesson.summary, lesson.content, lesson.duration
        );
      });
    }

    const insertEnrollment = db.prepare('INSERT INTO enrollments (course_id, student_id) VALUES (?, ?)');
    const courseLessons = db.prepare('SELECT id FROM lessons WHERE course_id = ? ORDER BY position');
    const insertCompletion = db.prepare(`
      INSERT OR IGNORE INTO lesson_completions (enrollment_id, lesson_id)
      VALUES (?, ?)
    `);
    const insertGrade = db.prepare(`
      INSERT INTO grades (course_id, student_id, score, feedback)
      VALUES (?, ?, ?, ?)
    `);

    for (const plan of enrollmentPlan) {
      const courseId = courseIdsByTitle.get(plan.course);
      const studentId = studentIds.get(plan.student);
      if (!courseId || !studentId) throw new Error(`Unknown enrollment target: ${plan.course}`);

      const enrollmentId = insertEnrollment.run(courseId, studentId).lastInsertRowid;
      const lessons = courseLessons.all(courseId);
      for (const lesson of lessons.slice(0, plan.completed)) {
        insertCompletion.run(enrollmentId, lesson.id);
      }
      if (plan.grade) {
        insertGrade.run(courseId, studentId, plan.grade.score, plan.grade.feedback);
      }
    }
  });

  run();
  return true;
}

if (require.main === module) {
  const inserted = seed({ force: process.argv.includes('--force') });
  console.log(inserted
    ? 'Жишээ өгөгдөл амжилттай орлоо.'
    : 'Өгөгдөл аль хэдийн байна. Дахин оруулахыг хүсвэл: npm run seed');
}

module.exports = { seed };
