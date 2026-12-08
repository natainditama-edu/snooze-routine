import type { ChallengeEngineMode, ChallengeType, Locale } from "../types";

export interface ChallengeCatalogCopy {
  title: string;
  instruction: string;
  targetPrompt: string;
}

export interface ChallengeCatalogSpec {
  id: ChallengeType;
  code: string;
  mode: ChallengeEngineMode;
  baseDurationSeconds: number;
  requiresExactOath?: boolean;
  copy: Record<Locale, ChallengeCatalogCopy>;
}

export const ALL_CHALLENGE_TYPES: readonly ChallengeType[] = [
  "typing_oath",
  "sleep_apology",
  "sleep_haiku",
  "camera_pose",
  "sleepy_salute",
  "yawn_freeze",
  "mic_humming",
  "whisper_pledge",
  "slow_exhale",
  "orbit_object",
  "charger_proof",
  "dark_ceiling",
  "camera_sway",
  "slow_head_nod",
  "gentle_wave",
];

export const CHALLENGE_CATALOG: readonly ChallengeCatalogSpec[] = [
  {
    id: "typing_oath",
    code: "CH-01",
    mode: "typing",
    baseDurationSeconds: 0,
    requiresExactOath: true,
    copy: {
      id: {
        title: "Sumpah Tidur Tanpa Salah Ketik",
        instruction: "Ketik ulang kalimat sumpah tidur tanpa salah satu huruf pun, lalu tulis alasan mendesakmu.",
        targetPrompt: "Urgent nighttime reason explaining why unlocking cannot wait until morning",
      },
      en: {
        title: "Zero-Typo Sleep Oath",
        instruction: "Retype the sleep oath without a single typo, then write your urgent reason.",
        targetPrompt: "Urgent nighttime reason explaining why unlocking cannot wait until morning",
      },
      zh: {
        title: "零错字睡眠誓言",
        instruction: "无错字输入睡眠誓言，并写下今晚必须解锁的具体理由。",
        targetPrompt: "Urgent nighttime reason explaining why unlocking cannot wait until morning",
      },
      es: {
        title: "Juramento sin Errores",
        instruction: "Escribe el juramento exacto sin errores y explica tu motivo urgente.",
        targetPrompt: "Urgent nighttime reason explaining why unlocking cannot wait until morning",
      },
      ja: {
        title: "誤字なし睡眠誓約",
        instruction: "誓約文を一字一句正確に入力し、今夜必要な理由を書いてください。",
        targetPrompt: "Urgent nighttime reason explaining why unlocking cannot wait until morning",
      },
    },
  },
  {
    id: "sleep_apology",
    code: "CH-02",
    mode: "typing",
    baseDurationSeconds: 0,
    copy: {
      id: {
        title: "Surat Maaf ke Diri Sendiri Besok Pagi",
        instruction: "Tulis permintaan maaf yang jujur dan sedikit jenaka kepada dirimu besok pagi karena masih begadang.",
        targetPrompt: "A sincere and humorous apology note to tomorrow morning's self for staying up late",
      },
      en: {
        title: "Apology to Tomorrow's Self",
        instruction: "Write a sincere, slightly funny apology to your morning self for staying up past bedtime.",
        targetPrompt: "A sincere and humorous apology note to tomorrow morning's self for staying up late",
      },
      zh: {
        title: "给明天早上的自己写道歉信",
        instruction: "给明天早起犯困的自己写一段真诚又带点幽默的熬夜道歉。",
        targetPrompt: "A sincere and humorous apology note to tomorrow morning's self for staying up late",
      },
      es: {
        title: "Disculpa a tu Yo de Mañana",
        instruction: "Escribe una disculpa sincera y algo divertida para tu yo cansado de mañana por trasnochar.",
        targetPrompt: "A sincere and humorous apology note to tomorrow morning's self for staying up late",
      },
      ja: {
        title: "明朝の自分への謝罪文",
        instruction: "明日の朝眠くなる自分へ向けて、少しユーモアのある正直な謝罪文を書いてください。",
        targetPrompt: "A sincere and humorous apology note to tomorrow morning's self for staying up late",
      },
    },
  },
  {
    id: "sleep_haiku",
    code: "CH-03",
    mode: "typing",
    baseDurationSeconds: 0,
    copy: {
      id: {
        title: "Pantun Singkat Anti Begadang",
        instruction: "Buat pantun atau puisi pendek tentang meletakkan ponsel dan segera tidur agar AI menyetujuinya.",
        targetPrompt: "A short playful bedtime rhyme or poem about putting the phone away and going to sleep",
      },
      en: {
        title: "Midnight Sleep Poem",
        instruction: "Write a short playful rhyme or haiku about putting your phone down and going to sleep.",
        targetPrompt: "A short playful bedtime rhyme or poem about putting the phone away and going to sleep",
      },
      zh: {
        title: "深夜戒手机小诗",
        instruction: "写一首关于放下手机、乖乖睡觉的简短打油诗或三行诗。",
        targetPrompt: "A short playful bedtime rhyme or poem about putting the phone away and going to sleep",
      },
      es: {
        title: "Poema Nocturno para Dormir",
        instruction: "Escribe una rima o poema breve y divertido sobre soltar el teléfono e irte a dormir.",
        targetPrompt: "A short playful bedtime rhyme or poem about putting the phone away and going to sleep",
      },
      ja: {
        title: "深夜のスマホ卒業川柳",
        instruction: "スマホを置いて眠ることをテーマにした短い詩や川柳を書いてください。",
        targetPrompt: "A short playful bedtime rhyme or poem about putting the phone away and going to sleep",
      },
    },
  },
  {
    id: "camera_pose",
    code: "CH-04",
    mode: "pose",
    baseDurationSeconds: 20,
    copy: {
      id: {
        title: "Pose Patung Dua Jari",
        instruction: "Angkat tanda dua jari di samping wajah dan diam seperti patung sampai waktu habis.",
        targetPrompt: "Person holding a steady two-finger peace sign beside their face on camera",
      },
      en: {
        title: "Two-Finger Statue Pose",
        instruction: "Hold a two-finger peace sign beside your face and freeze like a statue until time ends.",
        targetPrompt: "Person holding a steady two-finger peace sign beside their face on camera",
      },
      zh: {
        title: "双指雕像定格",
        instruction: "在脸旁比出剪刀手，像雕像一样保持静止直到倒计时结束。",
        targetPrompt: "Person holding a steady two-finger peace sign beside their face on camera",
      },
      es: {
        title: "Pose de Estatua con Dos Dedos",
        instruction: "Haz la señal de dos dedos junto a tu rostro y quédate quieto como una estatua.",
        targetPrompt: "Person holding a steady two-finger peace sign beside their face on camera",
      },
      ja: {
        title: "ピースサイン静止ポーズ",
        instruction: "顔の横でピースサインを作り、タイマーが終わるまで銅像のように静止してください。",
        targetPrompt: "Person holding a steady two-finger peace sign beside their face on camera",
      },
    },
  },
  {
    id: "sleepy_salute",
    code: "CH-05",
    mode: "pose",
    baseDurationSeconds: 20,
    copy: {
      id: {
        title: "Hormat Penjaga Jam Tidur",
        instruction: "Berikan pose hormat rapi di samping dahi menghadap kamera tanpa bergerak.",
        targetPrompt: "Person holding a steady hand salute beside their forehead facing the camera",
      },
      en: {
        title: "Sleep Guard Salute",
        instruction: "Hold a crisp hand salute beside your forehead facing the camera without moving.",
        targetPrompt: "Person holding a steady hand salute beside their forehead facing the camera",
      },
      zh: {
        title: "熬夜守卫敬礼",
        instruction: "面向镜头在额头旁保持标准敬礼手势，静止不动直到结束。",
        targetPrompt: "Person holding a steady hand salute beside their forehead facing the camera",
      },
      es: {
        title: "Saludo del Guardia Nocturno",
        instruction: "Mantén un saludo firme junto a tu frente mirando a la cámara sin moverte.",
        targetPrompt: "Person holding a steady hand salute beside their forehead facing the camera",
      },
      ja: {
        title: "ねむけ警備の敬礼ポーズ",
        instruction: "カメラに向かって額の横で敬礼のポーズを保ったまま静止してください。",
        targetPrompt: "Person holding a steady hand salute beside their forehead facing the camera",
      },
    },
  },
  {
    id: "yawn_freeze",
    code: "CH-06",
    mode: "pose",
    baseDurationSeconds: 20,
    copy: {
      id: {
        title: "Pose Mengantuk Tangan di Dagu",
        instruction: "Topang dagumu dengan satu tangan sambil memasang ekspresi mengantuk dan tahan diam.",
        targetPrompt: "Person resting their chin on their hand with a sleepy expression facing the camera",
      },
      en: {
        title: "Sleepy Chin-Rest Freeze",
        instruction: "Rest your chin on one hand with your sleepiest face and hold completely still.",
        targetPrompt: "Person resting their chin on their hand with a sleepy expression facing the camera",
      },
      zh: {
        title: "托腮犯困定格",
        instruction: "单手托住下巴露出困倦表情，面向镜头保持静止不动。",
        targetPrompt: "Person resting their chin on their hand with a sleepy expression facing the camera",
      },
      es: {
        title: "Pose de Sueño en la Barbilla",
        instruction: "Apoya la barbilla en una mano con cara de sueño y mantente inmóvil.",
        targetPrompt: "Person resting their chin on their hand with a sleepy expression facing the camera",
      },
      ja: {
        title: "ほおづえ眠気ポーズ",
        instruction: "片手でほおづえをついて眠そうな表情を作り、そのまま静止してください。",
        targetPrompt: "Person resting their chin on their hand with a sleepy expression facing the camera",
      },
    },
  },
  {
    id: "mic_humming",
    code: "CH-07",
    mode: "mic",
    baseDurationSeconds: 18,
    copy: {
      id: {
        title: "Senandung Pengantar Tidur",
        instruction: "Bersenandung pelan dan stabil di zona tenang tanpa berteriak.",
        targetPrompt: "Gentle continuous soft lullaby humming inside quiet nighttime volume band",
      },
      en: {
        title: "Soft Lullaby Hum",
        instruction: "Hum a soft, steady lullaby inside the quiet target zone without shouting.",
        targetPrompt: "Gentle continuous soft lullaby humming inside quiet nighttime volume band",
      },
      zh: {
        title: "轻声摇篮曲哼唱",
        instruction: "在轻柔区间内平稳低声哼唱摇篮曲，不要大声喊叫。",
        targetPrompt: "Gentle continuous soft lullaby humming inside quiet nighttime volume band",
      },
      es: {
        title: "Tarareo de Canción de Cuna",
        instruction: "Tararea suavemente y sin pausa dentro de la zona tranquila nocturna.",
        targetPrompt: "Gentle continuous soft lullaby humming inside quiet nighttime volume band",
      },
      ja: {
        title: "静かな子守唄ハミング",
        instruction: "静かな音量ゾーンを保ちながら、穏やかにハミングを続けてください。",
        targetPrompt: "Gentle continuous soft lullaby humming inside quiet nighttime volume band",
      },
    },
  },
  {
    id: "whisper_pledge",
    code: "CH-08",
    mode: "mic",
    baseDurationSeconds: 18,
    copy: {
      id: {
        title: "Bisikan ASMR Janji Tidur",
        instruction: "Bisikkan pelan berulang kali: 'Aku janji segera tidur' agar tetap berada di zona tenang.",
        targetPrompt: "Soft rhythmic bedtime whispering into microphone inside quiet volume band",
      },
      en: {
        title: "Midnight ASMR Whisper",
        instruction: "Softly whisper 'I promise to sleep soon' repeatedly inside the quiet zone.",
        targetPrompt: "Soft rhythmic bedtime whispering into microphone inside quiet volume band",
      },
      zh: {
        title: "深夜轻声耳语承诺",
        instruction: "轻声重复低语“我保证马上睡觉”，保持声音在轻柔区间内。",
        targetPrompt: "Soft rhythmic bedtime whispering into microphone inside quiet volume band",
      },
      es: {
        title: "Susurro Nocturno de Promesa",
        instruction: "Susurra suavemente 'prometo dormir pronto' sin salir de la zona baja.",
        targetPrompt: "Soft rhythmic bedtime whispering into microphone inside quiet volume band",
      },
      ja: {
        title: "深夜のささやき約束",
        instruction: "「すぐ寝ます」と静かにささやき続け、安定ゾーンを維持してください。",
        targetPrompt: "Soft rhythmic bedtime whispering into microphone inside quiet volume band",
      },
    },
  },
  {
    id: "slow_exhale",
    code: "CH-09",
    mode: "mic",
    baseDurationSeconds: 18,
    copy: {
      id: {
        title: "Hembusan Napas Ombak Pelan",
        instruction: "Hembuskan bunyi 'shhh' pelan dan teratur ke mikrofon untuk menenangkan pikiran.",
        targetPrompt: "Calm steady soft exhale shhh breathing sound into microphone",
      },
      en: {
        title: "Ocean Breath Exhale",
        instruction: "Make a calm, steady 'shhh' exhale into the mic to slow down your breathing.",
        targetPrompt: "Calm steady soft exhale shhh breathing sound into microphone",
      },
      zh: {
        title: "海浪呼气放松",
        instruction: "对着麦克风平稳轻缓地发出“嘘”的呼气声，放慢呼吸节奏。",
        targetPrompt: "Calm steady soft exhale shhh breathing sound into microphone",
      },
      es: {
        title: "Respiración Suave de Ola",
        instruction: "Haz un suave sonido de exhalación 'shhh' constante frente al micrófono.",
        targetPrompt: "Calm steady soft exhale shhh breathing sound into microphone",
      },
      ja: {
        title: "波音のゆっくり吐息",
        instruction: "マイクに向かって「シー」と静かに一定の息を吐き続けてください。",
        targetPrompt: "Calm steady soft exhale shhh breathing sound into microphone",
      },
    },
  },
  {
    id: "orbit_object",
    code: "CH-10",
    mode: "object",
    baseDurationSeconds: 15,
    copy: {
      id: {
        title: "Bukti Bantal atau Selimut",
        instruction: "Foto bantal, guling, atau selimut di kasurmu untuk membuktikan kamu siap tidur.",
        targetPrompt: "A pillow, bolster, or blanket on a bed",
      },
      en: {
        title: "Pillow or Blanket Proof",
        instruction: "Photograph a pillow or blanket on your bed to prove you are near sleep.",
        targetPrompt: "A pillow, bolster, or blanket on a bed",
      },
      zh: {
        title: "枕头或被子打卡",
        instruction: "拍摄床上的枕头或被子，证明你已经准备好入睡。",
        targetPrompt: "A pillow, bolster, or blanket on a bed",
      },
      es: {
        title: "Foto de Almohada o Manta",
        instruction: "Toma una foto de tu almohada o manta sobre la cama.",
        targetPrompt: "A pillow, bolster, or blanket on a bed",
      },
      ja: {
        title: "枕または毛布の撮影確認",
        instruction: "ベッドの上の枕か毛布を撮影して就寝準備を確認してください。",
        targetPrompt: "A pillow, bolster, or blanket on a bed",
      },
    },
  },
  {
    id: "charger_proof",
    code: "CH-11",
    mode: "object",
    baseDurationSeconds: 15,
    copy: {
      id: {
        title: "Bukti Charger atau Lampu Kamar",
        instruction: "Foto kabel charger, stopkontak, atau lampu tidur di kamarmu.",
        targetPrompt: "A phone charger cable, power outlet, or bedside lamp",
      },
      en: {
        title: "Charger or Bedside Lamp",
        instruction: "Photograph a phone charger, power outlet, or bedside lamp in your room.",
        targetPrompt: "A phone charger cable, power outlet, or bedside lamp",
      },
      zh: {
        title: "充电器或床头灯拍照",
        instruction: "拍摄房间里的手机充电线、插座或床头灯。",
        targetPrompt: "A phone charger cable, power outlet, or bedside lamp",
      },
      es: {
        title: "Cargador o Lámpara de Noche",
        instruction: "Toma una foto de tu cargador, enchufe o lámpara de noche.",
        targetPrompt: "A phone charger cable, power outlet, or bedside lamp",
      },
      ja: {
        title: "充電器または照明の確認",
        instruction: "部屋の充電器、コンセント、またはベッドサイドライトを撮影してください。",
        targetPrompt: "A phone charger cable, power outlet, or bedside lamp",
      },
    },
  },
  {
    id: "dark_ceiling",
    code: "CH-12",
    mode: "object",
    baseDurationSeconds: 15,
    copy: {
      id: {
        title: "Foto Plafon atau Jam Dinding",
        instruction: "Arahkan kamera ke atas dan foto plafon kamarmu atau jam dinding sebagai bukti suasana kamar.",
        targetPrompt: "A bedroom ceiling, ceiling light, or wall clock in a room",
      },
      en: {
        title: "Bedroom Ceiling Check",
        instruction: "Point your camera up and photograph your bedroom ceiling or wall clock.",
        targetPrompt: "A bedroom ceiling, ceiling light, or wall clock in a room",
      },
      zh: {
        title: "卧室天花板打卡",
        instruction: "将镜头朝上拍摄卧室天花板或墙上的时钟。",
        targetPrompt: "A bedroom ceiling, ceiling light, or wall clock in a room",
      },
      es: {
        title: "Foto del Techo del Dormitorio",
        instruction: "Apunta la cámara hacia arriba y fotografía el techo o reloj de tu habitación.",
        targetPrompt: "A bedroom ceiling, ceiling light, or wall clock in a room",
      },
      ja: {
        title: "寝室の天井チェック",
        instruction: "カメラを上に向けて寝室の天井または壁掛け時計を撮影してください。",
        targetPrompt: "A bedroom ceiling, ceiling light, or wall clock in a room",
      },
    },
  },
  {
    id: "camera_sway",
    code: "CH-13",
    mode: "sway",
    baseDurationSeconds: 20,
    copy: {
      id: {
        title: "Ayunan Bahu Santai",
        instruction: "Ayunkan bahumu ke kiri dan kanan perlahan di depan kamera tanpa berhenti.",
        targetPrompt: "Person gently swaying their shoulders left and right on camera",
      },
      en: {
        title: "Gentle Shoulder Sway",
        instruction: "Slowly sway your shoulders left and right on camera without stopping.",
        targetPrompt: "Person gently swaying their shoulders left and right on camera",
      },
      zh: {
        title: "缓慢放松晃肩",
        instruction: "在镜头前左右缓慢摇动肩膀，放松肌肉不要停下。",
        targetPrompt: "Person gently swaying their shoulders left and right on camera",
      },
      es: {
        title: "Balanceo Suave de Hombros",
        instruction: "Balancea suavemente los hombros de lado a lado frente a la cámara.",
        targetPrompt: "Person gently swaying their shoulders left and right on camera",
      },
      ja: {
        title: "ゆったり肩スウェイ",
        instruction: "カメラの前で肩を左右にゆっくり揺らし続けてください。",
        targetPrompt: "Person gently swaying their shoulders left and right on camera",
      },
    },
  },
  {
    id: "slow_head_nod",
    code: "CH-14",
    mode: "sway",
    baseDurationSeconds: 20,
    copy: {
      id: {
        title: "Anggukan Burung Hantu Mengantuk",
        instruction: "Anggukkan kepala pelan naik turun seperti burung hantu mengantuk di depan kamera.",
        targetPrompt: "Person gently nodding their head up and down on camera",
      },
      en: {
        title: "Sleepy Owl Head Nod",
        instruction: "Slowly nod your head up and down like a sleepy owl in front of the camera.",
        targetPrompt: "Person gently nodding their head up and down on camera",
      },
      zh: {
        title: "猫头鹰犯困点头",
        instruction: "在镜头前像犯困的猫头鹰一样缓慢上下点头。",
        targetPrompt: "Person gently nodding their head up and down on camera",
      },
      es: {
        title: "Cabeceo de Búho Dormilón",
        instruction: "Asiente despacio con la cabeza frente a la cámara como un búho con sueño.",
        targetPrompt: "Person gently nodding their head up and down on camera",
      },
      ja: {
        title: "ねむいフクロウうなずき",
        instruction: "眠いフクロウのように、カメラの前でゆっくり頭を上下にうなずかせてください。",
        targetPrompt: "Person gently nodding their head up and down on camera",
      },
    },
  },
  {
    id: "gentle_wave",
    code: "CH-15",
    mode: "sway",
    baseDurationSeconds: 20,
    copy: {
      id: {
        title: "Lambaian Selamat Malam ke Medsos",
        instruction: "Lambaikan tangan pelan ke kamera seolah berpamitan kepada timeline media sosial.",
        targetPrompt: "Person slowly waving their hand goodbye in front of the camera",
      },
      en: {
        title: "Goodnight Wave to Your Feed",
        instruction: "Slowly wave one hand at the camera to say goodnight to your social media feed.",
        targetPrompt: "Person slowly waving their hand goodbye in front of the camera",
      },
      zh: {
        title: "向社交媒体挥手晚安",
        instruction: "对着镜头慢慢挥手，像向深夜刷屏说晚安一样保持轻柔动作。",
        targetPrompt: "Person slowly waving their hand goodbye in front of the camera",
      },
      es: {
        title: "Adiós Lento a las Redes",
        instruction: "Mueve una mano lentamente frente a la cámara despidiéndote de las redes.",
        targetPrompt: "Person slowly waving their hand goodbye in front of the camera",
      },
      ja: {
        title: "SNSにおやすみハンドウェーブ",
        instruction: "SNSにおやすみを言うように、カメラの前で片手をゆっくり振り続けてください。",
        targetPrompt: "Person slowly waving their hand goodbye in front of the camera",
      },
    },
  },
];

const CATALOG_MAP = new Map<ChallengeType, ChallengeCatalogSpec>(CHALLENGE_CATALOG.map((item) => [item.id, item]));

export function getChallengeSpec(id: ChallengeType): ChallengeCatalogSpec {
  return CATALOG_MAP.get(id) ?? CHALLENGE_CATALOG[0];
}
