import { type CounselorPersona, type StressCategoryMeta } from '../types/counseling';

export const HERO_CLASSROOM_IMAGE = '/src/assets/images/hero_classroom_dusk_1796621883791.jpg';
export const TEA_DESK_IMAGE = '/src/assets/images/sanctuary_tea_desk_1796621884531.jpg';

export const STRESS_CATEGORIES: StressCategoryMeta[] = [
  {
    id: 'complaint',
    label: '민원 · 학부모 소통',
    shortLabel: '민원',
    description: '학부모 항의, 일과 외 연락, 정서적 압박 및 소통 갈등',
    barColor: '#8B3E2F',
  },
  {
    id: 'admin',
    label: '업무 · 행정 공문',
    shortLabel: '업무',
    description: '공문 처리, NEIS·생기부 마감, 담임 및 과중한 행정 잡무',
    barColor: '#1E4D3B',
  },
  {
    id: 'class',
    label: '수업 · 평가 부담',
    shortLabel: '수업',
    description: '수업 준비, 평가·채점, 공개수업 및 교육과정 운영 피로',
    barColor: '#3B6353',
  },
  {
    id: 'guidance',
    label: '생활지도 · 학생 관계',
    shortLabel: '생활지도',
    description: '학생 간 갈등 중재, 문제행동 지도, 학급 경영의 어려움',
    barColor: '#5A6D5C',
  },
  {
    id: 'colleague',
    label: '동료 · 조직 관계',
    shortLabel: '관계',
    description: '교무실 분위기, 관리자·동료와의 협업 갈등 및 고립감',
    barColor: '#6C736B',
  },
  {
    id: 'burnout',
    label: '개인 소진 · 감정 피로',
    shortLabel: '개인 소진',
    description: '만성 무기력, 죄책감, 완벽주의 압박, 퇴근 후 회복 어려움',
    barColor: '#3F5261',
  },
];

export const COUNSELOR_PERSONAS: CounselorPersona[] = [
  {
    id: 'seoyun',
    name: '서윤',
    title: '다정한 선배 교사',
    subtitle: '18년 차 동료의 공감',
    description: '학부모 민원, 생활지도, 끝없는 공문까지 교무실의 공기를 누구보다 잘 아는 선배처럼 편들어 드립니다.',
    botanicalLabel: '백동백',
    imageSrc: '/src/assets/images/emblem_seoyun_camellia_1796621885293.jpg',
    openingGreeting:
      '선생님, 오늘도 교실 불 끄고 나오시느라 정말 애쓰셨어요. 교무실에서는 아무렇지 않은 척 웃어야 하잖아요. 여기서는 잠깐 가방 내려놓고, 오늘 유독 마음을 긁고 지나간 일부터 천천히 들려주세요.',
    starterPrompts: [
      '오늘 학부모 민원 전화를 받고 나서 손이 떨리고 마음이 무너졌어요.',
      '학생들 앞에서는 괜찮은 척했는데, 종 치고 나니 갑자기 눈물이 나요.',
      '수업 준비보다 공문과 행정 업무에 치여서 내가 교사가 맞나 싶어요.',
      '잘해보려 할수록 자꾸 내 탓 같고, 교직이 너무 외롭게 느껴져요.',
    ],
  },
  {
    id: 'dohyun',
    name: '도현',
    title: '소진 회복 심리상담가',
    subtitle: '감정 경계선 · 자기연민',
    description: '완벽한 교사여야 한다는 압박과 죄책감을 내려놓고, 사건과 나의 가치를 부드럽게 분리하도록 돕습니다.',
    botanicalLabel: '소나무',
    imageSrc: '/src/assets/images/emblem_dohyun_pine_1796621886286.jpg',
    openingGreeting:
      '어서 오세요, 선생님. 하루 종일 수많은 사람의 감정을 받아내다 보면 정작 내 마음이 어디쯤 있는지 놓치기 쉽습니다. 지금 몸과 마음에 남아 있는 가장 무거운 감정 하나만 편하게 말씀해 주셔도 괜찮습니다.',
    starterPrompts: [
      '퇴근했는데도 학교 일이 머릿속에서 떠나지 않아 쉬지를 못하겠어요.',
      '한 아이의 문제 행동이 자꾸 제 부족함 때문인 것 같아 죄책감이 커요.',
      '예전에는 수업이 즐거웠는데, 요즘은 출근 생각만 해도 가슴이 답답해요.',
      '모두의 기대를 맞추려다 정작 제 마음이 텅 비어버린 기분이에요.',
    ],
  },
  {
    id: 'onyu',
    name: '온유',
    title: '조용한 경청자',
    subtitle: '조언 없는 순수한 곁',
    description: '해결책이나 뻔한 응원 대신, 선생님의 지친 말을 끝까지 듣고 그 마음을 고스란히 안아드립니다.',
    botanicalLabel: '갈대',
    imageSrc: '/src/assets/images/emblem_onyu_reed_1796621887045.jpg',
    openingGreeting:
      '선생님, 오늘은 아무것도 해결하지 않으셔도 됩니다. 힘내라는 말도, 이렇게 해보라는 조언도 하지 않을게요. 그저 지금 떠오르는 문장 하나, 한숨 섞인 말 한마디만 조용히 내려놓고 가세요.',
    starterPrompts: [
      '아무 해결책도 듣고 싶지 않고, 그냥 오늘 정말 힘들었다고 말하고 싶어요.',
      '오늘은 누구의 이름도 부르고 싶지 않고 그냥 멍하니 있고 싶어요.',
      '다들 내가 잘 버틸 거라고 생각하지만, 사실 저도 많이 지쳤어요.',
      '그냥 오늘 하루 정말 수고했다는 말 한마디가 듣고 싶어서 왔어요.',
    ],
  },
  {
    id: 'jimin',
    name: '지민',
    title: '현실 정리 메이트',
    subtitle: '소통 문구 · 업무 덜어내기',
    description: '학부모 답장 문구, 정중한 경계 표현, 내일 할 일의 우선순위를 함께 다듬어 머릿속 짐을 덜어드립니다.',
    botanicalLabel: '은행잎',
    imageSrc: '/src/assets/images/emblem_jimin_ginkgo_1796621887790.jpg',
    openingGreeting:
      '선생님, 오늘도 수고 많으셨어요. 마음이 지칠 때는 작은 답장 한 줄 쓰는 것도 큰 벽처럼 느껴지죠. 지금 머릿속을 짓누르는 민원 답변이나 밀린 업무가 있다면 함께 차분히 정리해 볼까요?',
    starterPrompts: [
      '감정적으로 항의하는 학부모님께 정중하지만 단호하게 답장할 문구를 같이 써주세요.',
      '퇴근 후 늦은 시간 연락에 대해 예의 바르게 경계를 안내하는 문구가 필요해요.',
      '이번 주 할 일이 너무 많아 머리가 하얘요. 오늘 밤 내려놓아도 될 일을 같이 골라주세요.',
      '생활지도 이후 보호자 상담을 앞두고 있는데, 차분하게 대화할 순서를 정리하고 싶어요.',
    ],
  },
];

export const EMOTION_OPTIONS = [
  '지침',
  '속상함',
  '막막함',
  '억울함',
  '멍함',
  '그냥 울고 싶음',
] as const;

export const LETTER_THEMES = [
  {
    id: 'parent',
    label: '학부모 민원과 감정 소진',
    hint: '예기치 못한 항의나 무례한 말에 마음이 크게 다친 날',
  },
  {
    id: 'guidance',
    label: '생활지도 후 찾아온 무력감',
    hint: '진심을 다해 지도했지만 벽에 부딪힌 듯한 허탈함이 남는 날',
  },
  {
    id: 'admin',
    label: '끝없는 공문과 행정 업무',
    hint: '아이들보다 서류와 마감에 쫓기며 본업을 잃은 듯한 날',
  },
  {
    id: 'doubt',
    label: '잘하고 있는지 흔들리는 밤',
    hint: '좋은 교사가 되고 싶었던 처음의 마음이 자꾸 작아지는 날',
  },
  {
    id: 'rest',
    label: '아무 이유 없이 텅 빈 하루',
    hint: '특별한 사건은 없지만 온몸의 에너지가 바닥난 날',
  },
];

export interface BoundaryScript {
  id: string;
  category: string;
  title: string;
  situation: string;
  text: string;
}

export const BOUNDARY_SCRIPTS: BoundaryScript[] = [
  {
    id: 'after-hours',
    category: '퇴근 후 연락 경계',
    title: '일과 시간 외 연락 안내',
    situation: '저녁이나 주말에 학부모 메시지가 도착했을 때',
    text: '안녕하세요, 어머님(아버님). 보내주신 말씀 잘 확인했습니다. 현재 일과 시간이 종료되어 내일 등교 후 아이와 차분히 확인한 뒤, 근무 시간(오전 8시 30분~오후 4시 30분) 내에 연락드려 자세히 말씀 나누겠습니다. 평안한 저녁 보내세요.',
  },
  {
    id: 'pause-call',
    category: '감정적 항의 대응',
    title: '격앙된 통화 잠시 멈추기',
    situation: '상대방의 언성이 높아져 정상적인 대화가 어려울 때',
    text: '어머님께서 많이 속상하신 마음은 이해합니다. 다만 지금처럼 언성이 높아진 상태에서는 아이를 위한 정확한 소통이 어렵습니다. 서로 마음을 가라앉힌 뒤 내일 학교 상담실이나 지정된 시간에 다시 차분히 말씀 나누었으면 합니다. 오늘은 여기서 통화를 마무리하겠습니다.',
  },
  {
    id: 'written-record',
    category: '민원 사실 확인',
    title: '즉답을 피하고 확인 시간 확보하기',
    situation: '사실 확인이 필요한 사안에 대해 즉각적인 사과나 결론을 요구받을 때',
    text: '말씀해 주신 내용 무겁게 들었습니다. 정확한 사실관계를 확인하는 것이 무엇보다 중요하므로, 관련 학생과 당시 상황을 면밀히 살핀 뒤 확인된 내용을 바탕으로 다시 안내드리겠습니다. 확인에 필요한 시간을 잠시만 주시면 감사하겠습니다.',
  },
  {
    id: 'self-mantra',
    category: '나를 지키는 문장',
    title: '퇴근길 마음 정리 선언',
    situation: '교문을 나서면서도 교실 일이 머릿속에서 맴돌 때',
    text: '오늘 교실에서 일어난 모든 일을 나 혼자 다 짊어질 수는 없다. 나는 오늘 내가 할 수 있는 만큼의 진심을 다했고, 지금 이 시간 이후의 나는 교사가 아니라 쉬어야 할 한 사람이다.',
  },
];

export const SUPPORT_CONTACTS = [
  {
    name: '교육활동보호센터 · 교원치유지원',
    number: '1395',
    hours: '평일 주간 및 시·도교육청 연계 운영',
    description: '교육활동 침해 사안 상담, 법률 지원, 교원 전문 심리상담 및 치유 프로그램 안내',
  },
  {
    name: '정신건강상담전화',
    number: '1577-0199',
    hours: '24시간 연중무휴',
    description: '극심한 스트레스, 우울, 불면, 정서적 소진으로 당장 전문가의 목소리가 필요할 때',
  },
  {
    name: '자살예방상담전화',
    number: '109',
    hours: '24시간 연중무휴 (무료)',
    description: '더 이상 버티기 어렵다는 생각이 들 때, 혼자 견디지 않도록 즉시 연결되는 전문 상담',
  },
];
