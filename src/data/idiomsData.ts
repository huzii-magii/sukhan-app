import { MoodTag, SukhanEntry } from '../types/sukhan';

interface RawIdiom {
  id: string;
  urdu: string;
  romanized: string;
  english: string;
  exU: string;
  exE: string;
  mood: MoodTag;
}

const RAW_IDIOMS: RawIdiom[] = [
  { id: 'i01', urdu: 'باغ باغ ہونا', romanized: 'Baagh baagh hona', english: 'To be overjoyed, beaming with delight', exU: 'پرانے دوست سے مل کر دل باغ باغ ہو گیا۔', exE: 'Meeting an old friend made the heart beam with joy.', mood: 'Love' },
  { id: 'i02', urdu: 'آنکھوں کا تارا', romanized: 'Aankhon ka taara', english: 'Apple of one’s eye, deeply cherished', exU: 'چھوٹا بھائی پورے گھر کی آنکھوں کا تارا ہے۔', exE: 'The youngest brother is the apple of the whole family’s eye.', mood: 'Love' },
  { id: 'i03', urdu: 'کمر کس لینا', romanized: 'Kamar kas lena', english: 'To brace oneself, commit firmly to action', exU: 'امتحان سے پہلے اس نے پوری طرح کمر کس لی۔', exE: 'Before the exam, they braced themselves with full focus.', mood: 'Motivation' },
  { id: 'i04', urdu: 'آب آب ہونا', romanized: 'Aab aab hona', english: 'To blush deeply with modesty or shyness', exU: 'اپنی تعریف سن کر وہ آب آب ہو گئے۔', exE: 'Hearing praise of themselves, they blushed with modesty.', mood: 'Humor' },
  { id: 'i05', urdu: 'دل بھر آنا', romanized: 'Dil bhar aana', english: 'To be overwhelmed with tender emotion', exU: 'پرانی تصویر دیکھ کر اُن کا دل بھر آیا۔', exE: 'Looking at the old photograph, their heart welled up.', mood: 'Sadness' },
  { id: 'i06', urdu: 'دودھ کا دودھ پانی کا پانی', romanized: 'Doodh ka doodh, paani ka paani', english: 'Crystal-clear truth separated from falsehood', exU: 'حقیقت سامنے آتے ہی دودھ کا دودھ پانی کا پانی ہو گیا۔', exE: 'As soon as the facts emerged, truth stood unmistakably clear.', mood: 'Wisdom' },
  { id: 'i07', urdu: 'ہوا سے باتیں کرنا', romanized: 'Hawa se baatein karna', english: 'To move swiftly, soar effortlessly', exU: 'پہاڑی سڑک پر گھوڑا ہوا سے باتیں کر رہا تھا۔', exE: 'Along the mountain road, the horse flew like the wind.', mood: 'Motivation' },
  { id: 'i08', urdu: 'ٹھوکر کھا کر سنبھلنا', romanized: 'Thokar kha kar sambhalna', english: 'To stumble and emerge wiser and steadier', exU: 'انسان اکثر ٹھوکر کھا کر ہی سنبھلتا ہے۔', exE: 'One often finds true footing only after stumbling once.', mood: 'Wisdom' },
  { id: 'i09', urdu: 'چار چاند لگانا', romanized: 'Chaar chaand lagaana', english: 'To elevate beauty, grace an occasion', exU: 'اُن کی موسیقی نے محفل کو چار چاند لگا دیے۔', exE: 'Their music added extraordinary radiance to the evening.', mood: 'Love' },
  { id: 'i10', urdu: 'پہاڑ ٹوٹ پڑنا', romanized: 'Pahaad toot padna', english: 'A sudden heavy calamity striking', exU: 'بُری خبر سنتے ہی گویا غم کا پہاڑ ٹوٹ پڑا۔', exE: 'Upon hearing the grim news, sorrow fell like a collapsing mountain.', mood: 'Sadness' },
  { id: 'i11', urdu: 'گھر بیٹھے گنگا نہانا', romanized: 'Ghar baithe Ganga nahaana', english: 'Achieving a great wish effortlessly', exU: 'کبھی کبھی گھر بیٹھے گنگا نہانے جیسا موقع مل جاتا ہے۔', exE: 'Now and then a stroke of fortune arrives right at your doorstep.', mood: 'Humor' },
  { id: 'i12', urdu: 'دل کو قرار آنا', romanized: 'Dil ko qaraar aana', english: 'For the heart to settle into peace', exU: 'بارش کے بعد ٹھنڈی ہوا چلی تو دل کو قرار آیا۔', exE: 'When the cool breeze blew after rain, the heart grew calm.', mood: 'Calm' },
  { id: 'i13', urdu: 'سر آنکھوں پر رکھنا', romanized: 'Sar aankhon par rakhna', english: 'To welcome warmly with utmost respect', exU: 'مہمانوں کی ہر بات سر آنکھوں پر رکھی گئی۔', exE: 'Every wish of the guests was honored with utmost warmth.', mood: 'Wisdom' },
  { id: 'i14', urdu: 'میدان مار لینا', romanized: 'Maidaan maar lena', english: 'To triumph decisively after hard effort', exU: 'مسلسل محنت سے آخرکار اُس نے میدان مار لیا۔', exE: 'Through steady perseverance, they won the day.', mood: 'Motivation' },
  { id: 'i15', urdu: 'جان پر کھیل جانا', romanized: 'Jaan par khel jaana', english: 'To risk everything bravely for a noble cause', exU: 'سپاہی وطن کے دفاع میں جان پر کھیل جاتے ہیں۔', exE: 'Defenders risk everything bravely to protect the homeland.', mood: 'Patriotism' },
  { id: 'i16', urdu: 'خدا خدا کر کے', romanized: 'Khuda Khuda kar ke', english: 'At long last, after anxious prayer and waiting', exU: 'خدا خدا کر کے ٹرین اسٹیشن پر پہنچی۔', exE: 'After endless waiting, the train finally pulled into the station.', mood: 'Humor' },
  { id: 'i17', urdu: 'دل صاف ہونا', romanized: 'Dil saaf hona', english: 'To harbor no malice, remain pure-hearted', exU: 'جس کا دل صاف ہو، اُس کی نیند پرسکون ہوتی ہے۔', exE: 'Whoever keeps a pure heart sleeps peacefully.', mood: 'Spirituality' },
  { id: 'i18', urdu: 'گہری نیند سونا', romanized: 'Gehri neend sona', english: 'To rest without worry', exU: 'اطمینان کے بعد انسان گہری نیند سوتا ہے۔', exE: 'With a quiet conscience, one sleeps deeply.', mood: 'Calm' },
  { id: 'i19', urdu: 'بات کا بتنگڑ بنانا', romanized: 'Baat ka batangar banaana', english: 'To blow a tiny remark out of proportion', exU: 'چھوٹی سی بات کا بتنگڑ مت بنائیں۔', exE: 'Don’t make a mountain out of a casual remark.', mood: 'Humor' },
  { id: 'i20', urdu: 'لوہا منوانا', romanized: 'Loha manwaana', english: 'To earn undeniable respect for mastery', exU: 'اُس نے اپنے فن کا لوہا دنیا بھر میں منوایا۔', exE: 'They earned worldwide respect for their craft.', mood: 'Motivation' },
  { id: 'i21', urdu: 'سائے کی طرح ساتھ رہنا', romanized: 'Saaye ki tarah saath rehna', english: 'To stay steadfastly beside someone like a shadow', exU: 'مشکل دنوں میں وہ سائے کی طرح ساتھ رہا۔', exE: 'Throughout hard days, they stayed beside me like a shadow.', mood: 'Love' },
  { id: 'i22', urdu: 'آسمان سر پر اٹھانا', romanized: 'Aasmaan sar par uthaana', english: 'To raise a lively commotion', exU: 'شرارتی بچوں نے پورا گھر سر پر اٹھا رکھا تھا۔', exE: 'The playful kids turned the whole living room upside down.', mood: 'Humor' },
  { id: 'i23', urdu: 'خاک میں مل جانا', romanized: 'Khaak mein mil jaana', english: 'For grand hopes to crumble to dust', exU: 'غفلت کی وجہ سے برسوں کی محنت خاک میں مل گئی۔', exE: 'Through carelessness, years of effort crumbled away.', mood: 'Sadness' },
  { id: 'i24', urdu: 'دل سے دعا نکلنا', romanized: 'Dil se dua nikalna', english: 'A sincere blessing rising spontaneously', exU: 'نیکی دیکھ کر ہمیشہ دل سے دعا نکلتی ہے۔', exE: 'Seeing genuine kindness always stirs a blessing from the heart.', mood: 'Spirituality' },
];

export const IDIOM_ENTRIES: SukhanEntry[] = RAW_IDIOMS.map((item, idx) => ({
  id: item.id,
  type: 'idiom',
  urdu: item.urdu,
  romanized: item.romanized,
  english: item.english,
  exampleUrdu: item.exU,
  exampleEnglish: item.exE,
  note: `${item.romanized} — "${item.exE}"`,
  author: 'Urdu Muhavara',
  mood: item.mood,
  durationSec: idx % 2 === 0 ? 10 : 15,
  frequencyPerDay: 3,
  enabled: idx < 6,
  pinned: false,
}));
