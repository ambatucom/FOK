import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { initializeApp } from 'firebase/app';
import {
  getAuth,
  signInAnonymously,
  signInWithCustomToken,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  doc,
  setDoc,
  onSnapshot,
  collection
} from 'firebase/firestore';
import {
  Radar,
  Lock,
  AlertTriangle,
  CheckCircle2,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCcw,
  UserX,
  X,
  BookOpen,
  ClipboardCheck,
  GitBranch,
  ChevronRight,
  ChevronLeft,
  Zap,
  ShieldAlert,
  Lightbulb,
  Compass,
  Award,
  ArrowRight,
  Layers,
  Flame,
  List,
  Square,
  History,
  Sun,
  Moon,
  Users,
  Cloud,
  CloudOff,
  Copy,
  Check,
  Trophy,
  Edit3
} from 'lucide-react';

// ============================================================================
// 1. HỆ THỐNG MÀU SẮC MATERIAL DESIGN 3 & KHỞI TẠO FIREBASE
// ============================================================================
const NODE_WIDTH = 272;
const NODE_HEIGHT = 116;
const CANVAS_WIDTH = 1460;
const CANVAS_HEIGHT = 930;
const M3_EASE = [0.2, 0, 0, 1];

// Khởi tạo Firebase an toàn từ biến môi trường Vite (.env) hoặc fallback offline
const THEME_STORAGE_KEY = 'fog_of_knowledge_theme_v1';
const NAME_STORAGE_KEY = 'fog_of_knowledge_display_name_v1';

const appId =
  import.meta.env.VITE_APP_ID ||
  (typeof __app_id !== 'undefined' ? __app_id : 'fog-of-knowledge-10');

let firebaseApp = null;
let auth = null;
let db = null;
try {
  let firebaseConfig = null;
  if (import.meta.env.VITE_FIREBASE_API_KEY && import.meta.env.VITE_FIREBASE_PROJECT_ID) {
    firebaseConfig = {
      apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
      authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID
    };
  } else if (typeof __firebase_config !== 'undefined' && __firebase_config) {
    firebaseConfig =
      typeof __firebase_config === 'string' ? JSON.parse(__firebase_config) : __firebase_config;
  }

  if (firebaseConfig) {
    firebaseApp = initializeApp(firebaseConfig);
    auth = getAuth(firebaseApp);
    db = getFirestore(firebaseApp);
  }
} catch (err) {
  console.error('Lỗi khởi tạo Firebase:', err);
}

// Khung tọa độ 4 cụm chuẩn dùng chung cho cả 3 môn (đồng bộ 100% với getBezierPath & fitView)
const CLUSTER_RECTS = {
  c1: { x: 44, y: 44, width: 676, height: 224 },
  c2: { x: 740, y: 44, width: 676, height: 224 },
  c3: { x: 44, y: 340, width: 1372, height: 224 },
  c4: { x: 44, y: 636, width: 1372, height: 224 }
};

const M3_PALETTE = {
  light: {
    surface: '#FBF8FF',
    dotColor: 'rgba(199, 197, 208, 0.42)',
    lowest: '#FFFFFF',
    low: '#F5F2FA',
    default: '#EFECF4',
    high: '#E9E6EE',
    highest: '#E3E0E9',
    primary: '#4653B8',
    onPrimary: '#FFFFFF',
    primaryContainer: '#DFE0FF',
    onPrimaryContainer: '#000C61',
    masteredContainer: '#C8F5DE',
    onMastered: '#053823',
    masteredAccent: '#0F7653',
    gapContainer: '#FFDAD6',
    onGap: '#410002',
    gapAccent: '#BA1A1A',
    nbContainer: '#D7E3FF',
    onNb: '#001B3E',
    thContainer: '#F2DAFF',
    onTh: '#2E004E',
    outlineVariant: '#C7C5D0',
    onSurface: '#1B1B21',
    onSurfaceVariant: '#46464F',
    edgeDefault: 'rgba(70, 70, 79, 0.28)',
    fogOverlay: 'rgba(233, 230, 238, 0.65)'
  },
  dark: {
    surface: '#121318',
    dotColor: 'rgba(148, 143, 159, 0.22)',
    lowest: '#0D0E13',
    low: '#1A1B21',
    default: '#1E1F25',
    high: '#292A30',
    highest: '#34343B',
    primary: '#BDC2FF',
    onPrimary: '#101E85',
    primaryContainer: '#2D3A9E',
    onPrimaryContainer: '#E0E0FF',
    masteredContainer: '#0B3B28',
    onMastered: '#B5F2D4',
    masteredAccent: '#4FD19B',
    gapContainer: '#5C1515',
    onGap: '#FFDAD6',
    gapAccent: '#FFB4AB',
    nbContainer: '#1B3258',
    onNb: '#D7E3FF',
    thContainer: '#4B1C6B',
    onTh: '#F2DAFF',
    outlineVariant: '#46464F',
    onSurface: '#E4E1E9',
    onSurfaceVariant: '#C7C5D0',
    edgeDefault: 'rgba(199, 197, 208, 0.25)',
    fogOverlay: 'rgba(41, 42, 48, 0.65)'
  }
};

const CLUSTERS = [
  {
    id: 'c1',
    title: 'Cụm 1 · Mệnh đề & Tập hợp',
    subtitle: 'Nền tảng tư duy logic toán học & ngôn ngữ tập hợp',
    rect: CLUSTER_RECTS.c1
  },
  {
    id: 'c2',
    title: 'Cụm 2 · BPT & Hệ BPT bậc nhất hai ẩn',
    subtitle: 'Miền nghiệm mặt phẳng tọa độ & Bài toán tối ưu kinh tế',
    rect: CLUSTER_RECTS.c2
  },
  {
    id: 'c3',
    title: 'Cụm 3 · Hàm số, Đồ thị & Tam thức bậc hai',
    subtitle: 'Trọng tâm đại số lớp 10: Parabol, xét dấu & phương trình căn',
    rect: CLUSTER_RECTS.c3
  },
  {
    id: 'c4',
    title: 'Cụm 4 · Hệ thức lượng & Vectơ',
    subtitle: 'Giải tam giác bằng Cosin/Sin & Đại số Vectơ phẳng',
    rect: CLUSTER_RECTS.c4
  }
];

// ============================================================================
// 2A. MODULE DỮ LIỆU TOÁN 10 (src/data/math10.js - 12 NODE / 120 CÂU)
// ============================================================================
const MATH10_NODES = [
  // --------------------------------------------------------------------------
  // CỤM 1: MỆNH ĐỀ & TẬP HỢP
  // --------------------------------------------------------------------------
  {
    id: 'c1_n1',
    code: 'C1-01',
    clusterId: 'c1',
    clusterName: 'Cụm 1: Mệnh đề & Tập hợp',
    title: 'Mệnh đề toán học',
    shortDesc: 'Mệnh đề đúng/sai, phủ định, kéo theo, đảo, tương đương & ∀, ∃',
    x: 72,
    y: 122,
    prerequisites: [],
    coreKnowledge: {
      formulas: [
        'Mệnh đề phủ định của P là P̄: P đúng ⇔ P̄ sai',
        'Mệnh đề kéo theo P ⇒ Q chỉ SAI khi P đúng và Q sai',
        'Phủ định lượng từ: ¬(∀x ∈ X, P(x)) ⇔ ∃x ∈ X, P̄(x)',
        'Phủ định lượng từ: ¬(∃x ∈ X, P(x)) ⇔ ∀x ∈ X, P̄(x)'
      ],
      tips: 'Trong P ⇒ Q: P là "điều kiện ĐỦ" để có Q; Q là "điều kiện CẦN" để có P. Mẹo nhớ: Đứng trước là ĐỦ, đứng sau là CẦN.',
      traps: 'Rất hay nhầm phủ định của dấu ">" là "<" (đúng phải là "≤"), hoặc nhầm câu cảm thán/câu hỏi là mệnh đề.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Câu nào sau đây là một mệnh đề toán học?',
        options: [
          'Hôm nay trời đẹp quá!',
          'Bạn đã làm bài tập Toán chưa?',
          'Số 15 chia hết cho 3.',
          'x + 2 > 5.'
        ],
        correct: 2,
        explanation: '"Số 15 chia hết cho 3" là câu khẳng định có tính đúng (xác định rõ đúng/sai). Câu "x + 2 > 5" là mệnh đề chứa biến.'
      },
      {
        level: 'Nhận biết',
        q: 'Mệnh đề phủ định của mệnh đề P: "π là số vô tỉ" là:',
        options: [
          'π là số nguyên.',
          'π không phải là số vô tỉ.',
          'π là số thực.',
          'π lớn hơn 3.'
        ],
        correct: 1,
        explanation: 'Để phủ định mệnh đề P, ta thêm (hoặc bớt) từ "không" / "không phải" trước vị ngữ của P.'
      },
      {
        level: 'Nhận biết',
        q: 'Mệnh đề kéo theo P ⇒ Q chỉ sai trong trường hợp nào?',
        options: [
          'P đúng, Q đúng.',
          'P sai, Q đúng.',
          'P đúng, Q sai.',
          'P sai, Q sai.'
        ],
        correct: 2,
        explanation: 'Theo định nghĩa bảng chân trị, P ⇒ Q chỉ sai duy nhất khi giả thiết P đúng nhưng kết luận Q sai.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho mệnh đề P: "Nếu tứ giác ABCD là hình vuông thì ABCD là hình chữ nhật". Mệnh đề đảo của P là:',
        options: [
          'Nếu ABCD là hình chữ nhật thì ABCD là hình vuông.',
          'Nếu ABCD không là hình vuông thì ABCD không là hình chữ nhật.',
          'ABCD là hình vuông khi và chỉ khi ABCD là hình chữ nhật.',
          'Nếu ABCD không là hình chữ nhật thì ABCD không là hình vuông.'
        ],
        correct: 0,
        explanation: 'Mệnh đề đảo của P ⇒ Q là Q ⇒ P.'
      },
      {
        level: 'Nhận biết',
        q: 'Ký hiệu "∀x ∈ ℝ, x² ≥ 0" được đọc là:',
        options: [
          'Tồn tại số thực x sao cho x² ≥ 0.',
          'Với mọi số thực x, bình phương của nó luôn không âm.',
          'Với mọi số nguyên x, bình phương của nó luôn dương.',
          'Có duy nhất một số thực x sao cho x² ≥ 0.'
        ],
        correct: 1,
        explanation: 'Ký hiệu ∀ đọc là "với mọi", ℝ là tập số thực, x² ≥ 0 nghĩa là bình phương không âm.'
      },
      {
        level: 'Nhận biết',
        q: 'Mệnh đề nào sau đây là mệnh đề ĐÚNG?',
        options: [
          '∃x ∈ ℝ, x² + 1 = 0.',
          '∀x ∈ ℝ, x² > 0.',
          '∃n ∈ ℕ, n² = n.',
          '∀n ∈ ℕ, 2n là số lẻ.'
        ],
        correct: 2,
        explanation: 'Với n = 0 hoặc n = 1 thuộc ℕ thì n² = n đúng. Câu B sai vì khi x = 0 thì x² = 0 không lớn hơn 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho mệnh đề chứa biến P(x): "2x - 1 > 3". Mệnh đề nào sau đây đúng?',
        options: ['P(0)', 'P(1)', 'P(2)', 'P(3)'],
        correct: 3,
        explanation: 'Thay x = 3 vào: 2(3) - 1 = 5 > 3 (đúng). Với x = 2: 2(2) - 1 = 3 không lớn hơn hẳn 3.'
      },
      {
        level: 'Thông hiểu',
        q: 'Phủ định của mệnh đề "∀x ∈ ℝ, x² - x + 1 > 0" là mệnh đề nào?',
        options: [
          '∃x ∈ ℝ, x² - x + 1 < 0.',
          '∃x ∈ ℝ, x² - x + 1 ≤ 0.',
          '∀x ∈ ℝ, x² - x + 1 ≤ 0.',
          '∃x ∈ ℝ, x² - x + 1 = 0.'
        ],
        correct: 1,
        explanation: 'Phủ định của ∀ là ∃, và phủ định của dấu ">" là "≤". Rất nhiều bạn mắc bẫy chọn "<".'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong định lí "Nếu một số tự nhiên có chữ số tận cùng bằng 0 thì nó chia hết cho 5", phát biểu nào đúng?',
        options: [
          '"Số tự nhiên chia hết cho 5" là điều kiện đủ để có chữ số tận cùng bằng 0.',
          '"Số tự nhiên có chữ số tận cùng bằng 0" là điều kiện cần để chia hết cho 5.',
          '"Số tự nhiên có chữ số tận cùng bằng 0" là điều kiện đủ để chia hết cho 5.',
          'Hai mệnh đề trên là điều kiện cần và đủ của nhau.'
        ],
        correct: 2,
        explanation: 'Định lí dạng P ⇒ Q nên P (tận cùng bằng 0) là điều kiện ĐỦ để có Q (chia hết cho 5).'
      },
      {
        level: 'Thông hiểu',
        q: 'Mệnh đề nào sau đây SAI?',
        options: [
          '∀x ∈ ℝ, x² - 2x + 2 > 0.',
          '∃x ∈ ℚ, 2x² - 1 = 0.',
          '∃x ∈ ℝ, x² - 3x + 2 = 0.',
          '∀n ∈ ℕ, n(n + 1) chia hết cho 2.'
        ],
        correct: 1,
        explanation: 'Phương trình 2x² - 1 = 0 có nghiệm x = ±√2/2 là số vô tỉ, không thuộc tập số hữu tỉ ℚ.'
      }
    ]
  },
  {
    id: 'c1_n2',
    code: 'C1-02',
    clusterId: 'c1',
    clusterName: 'Cụm 1: Mệnh đề & Tập hợp',
    title: 'Tập hợp & Phép toán tập hợp',
    shortDesc: 'Tập con, giao (∩), hợp (∪), hiệu (\\), phần bù & các khoảng trên ℝ',
    x: 420,
    y: 122,
    prerequisites: ['c1_n1'],
    coreKnowledge: {
      formulas: [
        'A ∩ B = {x | x ∈ A và x ∈ B} ; A ∪ B = {x | x ∈ A hoặc x ∈ B}',
        'Hiệu: A \\ B = {x | x ∈ A và x ∉ B} ; Phần bù: C_E(A) = E \\ A (khi A ⊂ E)',
        'Số tập con của tập có n phần tử là 2ⁿ',
        'Công thức lực lượng: n(A ∪ B) = n(A) + n(B) - n(A ∩ B)'
      ],
      tips: 'Khi làm phép toán trên các khoảng/đoạn số thực, luôn vẽ trục số và kiểm tra kỹ hai đầu mút (ngoặc tròn hay ngoặc vuông).',
      traps: 'Khi tìm A \\ B với B = (a; b), vì a ∉ B nên nếu a ∈ A thì a VẪN thuộc A \\ B (đổi ngoặc tròn thành ngoặc vuông).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Cho tập hợp A = {x ∈ ℕ | x ≤ 3}. Viết tập A dưới dạng liệt kê phần tử:',
        options: ['A = {1; 2; 3}', 'A = {0; 1; 2; 3}', 'A = {0; 1; 2}', 'A = {1; 2}'],
        correct: 1,
        explanation: 'Tập số tự nhiên ℕ bao gồm cả số 0, nên các phần tử ≤ 3 là 0, 1, 2, 3.'
      },
      {
        level: 'Nhận biết',
        q: 'Tập hợp X = {a; b; c} có bao nhiêu tập hợp con?',
        options: ['3', '6', '8', '9'],
        correct: 2,
        explanation: 'Tập có n = 3 phần tử nên số tập con là 2³ = 8 (bao gồm cả ∅ và chính X).'
      },
      {
        level: 'Nhận biết',
        q: 'Cho A = {1; 2; 3; 4} và B = {3; 4; 5; 6}. Tập hợp A ∩ B là:',
        options: ['{1; 2; 3; 4; 5; 6}', '{3; 4}', '{1; 2}', '{5; 6}'],
        correct: 1,
        explanation: 'Giao của A và B gồm các phần tử chung của cả hai tập hợp là 3 và 4.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho A = {0; 2; 4} và B = {1; 2; 3}. Tập hợp A ∪ B là:',
        options: ['{2}', '{0; 1; 2; 3; 4}', '{0; 4}', '{1; 3}'],
        correct: 1,
        explanation: 'Hợp của hai tập hợp gồm tất cả các phần tử thuộc A hoặc thuộc B.'
      },
      {
        level: 'Nhận biết',
        q: 'Tập hợp {x ∈ ℝ | -2 < x ≤ 5} được viết dưới dạng khoảng/nửa khoảng là:',
        options: ['[-2; 5]', '(-2; 5)', '(-2; 5]', '[-2; 5)'],
        correct: 2,
        explanation: 'Dấu "<" ứng với ngoặc tròn "(", dấu "≤" ứng với ngoặc vuông "]" ⇒ (-2; 5].'
      },
      {
        level: 'Nhận biết',
        q: 'Cho A = {1; 3; 5; 7} và B = {3; 5}. Tập hợp A \\ B là:',
        options: ['{3; 5}', '{1; 7}', '{1; 3; 5; 7}', '∅'],
        correct: 1,
        explanation: 'A \\ B gồm các phần tử thuộc A nhưng không thuộc B, đó là {1; 7}.'
      },
      {
        level: 'Nhận biết',
        q: 'Khẳng định nào sau đây luôn ĐÚNG với mọi tập hợp A?',
        options: ['∅ ∈ A', '∅ ⊂ A', 'A ⊂ ∅', 'A ∩ ∅ = A'],
        correct: 1,
        explanation: 'Tập rỗng ∅ là tập con của mọi tập hợp (∅ ⊂ A).'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho A = (-∞; 3] và B = (0; +∞). Tập hợp A \\ B là:',
        options: ['(-∞; 0)', '(-∞; 0]', '(3; +∞)', '[0; 3]'],
        correct: 1,
        explanation: 'Vì 0 ∈ A và 0 ∉ B nên khi bỏ B khỏi A, phần tử 0 vẫn được giữ lại ⇒ A \\ B = (-∞; 0].'
      },
      {
        level: 'Thông hiểu',
        q: 'Lớp 10A có 40 học sinh, trong đó có 25 em thích Toán, 20 em thích Văn và 10 em thích cả hai môn. Hỏi có bao nhiêu em KHÔNG thích cả hai môn trên?',
        options: ['5', '10', '15', '0'],
        correct: 0,
        explanation: 'Số em thích ít nhất 1 môn: n(T ∪ V) = 25 + 20 - 10 = 35. Số em không thích cả hai: 40 - 35 = 5.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho A = [m; m + 2] và B = [1; 5]. Tìm tất cả giá trị m để A ⊂ B:',
        options: ['1 < m < 3', '1 ≤ m ≤ 3', '1 ≤ m ≤ 5', 'm ≥ 1'],
        correct: 1,
        explanation: 'Để [m; m + 2] ⊂ [1; 5] cần { m ≥ 1 ; m + 2 ≤ 5 } ⇔ 1 ≤ m ≤ 3.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 2: BPT & HỆ BPT BẬC NHẤT HAI ẨN
  // --------------------------------------------------------------------------
  {
    id: 'c2_n1',
    code: 'C2-01',
    clusterId: 'c2',
    clusterName: 'Cụm 2: BPT & Hệ BPT bậc nhất hai ẩn',
    title: 'BPT bậc nhất hai ẩn',
    shortDesc: 'Dạng ax + by ≤ c, biểu diễn miền nghiệm nửa mặt phẳng trên Oxy',
    x: 768,
    y: 122,
    prerequisites: ['c1_n2'],
    coreKnowledge: {
      formulas: [
        'BPT bậc nhất hai ẩn có dạng: ax + by < c (hoặc ≤, >, ≥) với a² + b² ≠ 0',
        'Đường thẳng bờ d: ax + by = c chia mặt phẳng thành 2 nửa mặt phẳng',
        'Cách xác định miền nghiệm: Chọn điểm M₀(x₀; y₀) ∉ d (thường là O(0;0)) thay vào BPT'
      ],
      tips: 'Dấu "≤" hoặc "≥" thì miền nghiệm KỂ CẢ bờ d (vẽ nét liền). Dấu "<" hoặc ">" thì KHÔNG kể bờ d (vẽ nét đứt).',
      traps: 'Khi đường thẳng d đi qua gốc tọa độ O(0;0) (tức c = 0), KHÔNG được dùng O(0;0) để thử miền nghiệm mà phải chọn điểm khác như (1;0) hoặc (0;1).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Bất phương trình nào sau đây là bất phương trình bậc nhất hai ẩn?',
        options: [
          'x² + y ≤ 2',
          '2x - 3y > 5',
          'x + y + z ≤ 1',
          'xy - 2x < 0'
        ],
        correct: 1,
        explanation: '2x - 3y > 5 có đúng hai ẩn x, y với bậc đều bằng 1.'
      },
      {
        level: 'Nhận biết',
        q: 'Cặp số nào sau đây là một nghiệm của bất phương trình 2x - y > 3?',
        options: ['(1; 0)', '(2; 1)', '(3; 2)', '(0; -2)'],
        correct: 2,
        explanation: 'Thay (3; 2): 2(3) - 2 = 4 > 3 (đúng). Thay (2; 1): 4 - 1 = 3 không lớn hơn hẳn 3.'
      },
      {
        level: 'Nhận biết',
        q: 'Miền nghiệm của bất phương trình x + y ≤ 2 là nửa mặt phẳng:',
        options: [
          'Chứa gốc tọa độ O(0;0) và kể cả bờ x + y = 2.',
          'Chứa gốc tọa độ O(0;0) và không kể bờ x + y = 2.',
          'Không chứa gốc tọa độ O(0;0) và kể cả bờ.',
          'Không chứa gốc tọa độ O(0;0) và không kể bờ.'
        ],
        correct: 0,
        explanation: 'Thay O(0;0): 0 + 0 = 0 ≤ 2 (đúng), và có dấu "=" nên lấy cả bờ.'
      },
      {
        level: 'Nhận biết',
        q: 'Điểm O(0;0) thuộc miền nghiệm của bất phương trình nào sau đây?',
        options: [
          'x + 2y > 1',
          '3x - y ≥ 2',
          'x - y < 1',
          '2x + 3y ≤ -1'
        ],
        correct: 2,
        explanation: 'Thay (0;0) vào x - y < 1 được 0 < 1 (đúng).'
      },
      {
        level: 'Nhận biết',
        q: 'Bất phương trình x ≥ 0 có miền nghiệm trên mặt phẳng tọa độ Oxy là:',
        options: [
          'Nửa mặt phẳng nằm phía trên trục Ox.',
          'Nửa mặt phẳng nằm bên phải trục Oy (kể cả trục Oy).',
          'Nửa mặt phẳng nằm bên trái trục Oy.',
          'Chỉ gồm góc phần tư thứ nhất.'
        ],
        correct: 1,
        explanation: 'Hoành độ x ≥ 0 ứng với toàn bộ nửa mặt phẳng bên phải trục tung Oy, kể cả trục Oy.'
      },
      {
        level: 'Nhận biết',
        q: 'Đường thẳng bờ của miền nghiệm bất phương trình 3x - 2y + 6 < 0 đi qua hai điểm nào?',
        options: ['(-2; 0) và (0; 3)', '(2; 0) và (0; -3)', '(-2; 0) và (0; -3)', '(3; 0) và (0; -2)'],
        correct: 0,
        explanation: 'Với 3x - 2y + 6 = 0: cho y = 0 ⇒ x = -2; cho x = 0 ⇒ y = 3.'
      },
      {
        level: 'Nhận biết',
        q: 'Số nghiệm của một bất phương trình bậc nhất hai ẩn ax + by ≤ c (a² + b² ≠ 0) là:',
        options: ['Vô nghiệm', 'Có duy nhất 1 nghiệm', 'Có đúng 2 nghiệm', 'Có vô số nghiệm'],
        correct: 3,
        explanation: 'Miền nghiệm là một nửa mặt phẳng nên luôn chứa vô số cặp số (x; y).'
      },
      {
        level: 'Thông hiểu',
        q: 'Bất phương trình 2(x - 1) + 3(y + 2) ≤ x - y + 5 tương đương với bất phương trình nào?',
        options: ['x + 4y ≤ 1', 'x + 2y ≤ 1', 'x + 4y ≤ 9', '3x + 4y ≤ 1'],
        correct: 0,
        explanation: 'Khai triển: 2x - 2 + 3y + 6 ≤ x - y + 5 ⇔ 2x + 3y + 4 ≤ x - y + 5 ⇔ x + 4y ≤ 1.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tìm tất cả giá trị m để cặp số (1; -2) là nghiệm của bất phương trình mx + 3y - 1 > 0:',
        options: ['m > 7', 'm < 7', 'm > -5', 'm ≥ 7'],
        correct: 0,
        explanation: 'Thay x = 1, y = -2: m(1) + 3(-2) - 1 > 0 ⇔ m - 7 > 0 ⇔ m > 7.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một bạn học sinh dùng 100.000đ mua x quyển vở (giá 8.000đ/quyển) và y chiếc bút (giá 5.000đ/chiếc). Bất phương trình biểu thị điều kiện số tiền không vượt quá 100.000đ là:',
        options: [
          '8x + 5y < 100',
          '8x + 5y ≤ 100',
          '5x + 8y ≤ 100',
          '8x + 5y ≥ 100'
        ],
        correct: 1,
        explanation: '8000x + 5000y ≤ 100000 ⇔ 8x + 5y ≤ 100 ("không vượt quá" tương ứng dấu ≤).'
      }
    ]
  },
  {
    id: 'c2_n2',
    code: 'C2-02',
    clusterId: 'c2',
    clusterName: 'Cụm 2: BPT & Hệ BPT bậc nhất hai ẩn',
    title: 'Hệ BPT bậc nhất hai ẩn & Tối ưu',
    shortDesc: 'Giao các miền nghiệm (đa giác) & tìm Max/Min biểu thức F(x; y)',
    x: 1116,
    y: 122,
    prerequisites: ['c2_n1'],
    coreKnowledge: {
      formulas: [
        'Miền nghiệm của hệ BPT là GIAO các miền nghiệm của từng BPT trong hệ',
        'Bài toán tối ưu: Tìm GTLN/GTNN của F(x; y) = ax + by trên miền đa giác lồi',
        'Định lí cơ bản: F(x; y) luôn đạt GTLN và GTNN tại một trong các ĐỈNH của đa giác miền nghiệm'
      ],
      tips: 'Quy trình 3 bước giải bài toán tối ưu: (1) Vẽ miền nghiệm đa giác → (2) Tìm tọa độ tất cả các đỉnh → (3) Thay từng đỉnh vào F(x; y) để so sánh.',
      traps: 'Quên điều kiện thực tế x ≥ 0, y ≥ 0 khi lập hệ BPT cho bài toán sản xuất/kinh tế, hoặc xác định thiếu 1 đỉnh của đa giác.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Hệ nào sau đây là hệ bất phương trình bậc nhất hai ẩn?',
        options: [
          '{ x + y ≤ 2 ; x² - y > 1 }',
          '{ 2x - y ≥ 0 ; x + 3y < 5 }',
          '{ x + y + z ≤ 3 ; x ≥ 0 }',
          '{ xy ≤ 4 ; x > 0 }'
        ],
        correct: 1,
        explanation: 'Cả hai bất phương trình trong đáp án B đều là bậc nhất theo hai ẩn x, y.'
      },
      {
        level: 'Nhận biết',
        q: 'Cặp số nào sau đây là nghiệm của hệ { x + y ≤ 3 ; x - y > 0 }?',
        options: ['(1; 2)', '(2; 2)', '(2; 1)', '(0; 1)'],
        correct: 2,
        explanation: 'Thay (2; 1): 2 + 1 = 3 ≤ 3 (đúng) và 2 - 1 = 1 > 0 (đúng).'
      },
      {
        level: 'Nhận biết',
        q: 'Miền nghiệm của hệ { x ≥ 0 ; y ≥ 0 } trên mặt phẳng Oxy là:',
        options: [
          'Góc phần tư thứ nhất (kể cả hai tia Ox, Oy).',
          'Góc phần tư thứ hai.',
          'Góc phần tư thứ ba.',
          'Góc phần tư thứ tư.'
        ],
        correct: 0,
        explanation: 'x ≥ 0 và y ≥ 0 là toàn bộ góc phần tư thứ nhất kể cả hai nửa trục dương Ox, Oy.'
      },
      {
        level: 'Nhận biết',
        q: 'Biểu thức F(x; y) = ax + by trên một miền đa giác lồi khép kín luôn đạt GTLN và GTNN tại:',
        options: [
          'Tâm của đa giác.',
          'Trung điểm một cạnh bất kỳ.',
          'Một trong các đỉnh của đa giác.',
          'Gốc tọa độ O(0;0).'
        ],
        correct: 2,
        explanation: 'Theo định lí quy hoạch tuyến tính lớp 10, F(x; y) = ax + by đạt Max/Min tại các đỉnh của miền đa giác.'
      },
      {
        level: 'Nhận biết',
        q: 'Điểm O(0;0) KHÔNG thuộc miền nghiệm của hệ bất phương trình nào sau đây?',
        options: [
          '{ x + y ≤ 1 ; 2x - y ≥ 0 }',
          '{ x - 2y < 3 ; x + y > -1 }',
          '{ x + y ≥ 2 ; x ≥ 0 }',
          '{ 3x + y ≤ 5 ; y ≥ 0 }'
        ],
        correct: 2,
        explanation: 'Thay (0;0) vào x + y ≥ 2 được 0 ≥ 2 (sai).'
      },
      {
        level: 'Nhận biết',
        q: 'Miền nghiệm của hệ { x ≥ 0 ; y ≥ 0 ; x + y ≤ 2 } là hình gì?',
        options: ['Hình vuông', 'Tam giác vuông cân', 'Hình chữ nhật', 'Hình thang'],
        correct: 1,
        explanation: 'Miền nghiệm là tam giác OAB với O(0;0), A(2;0), B(0;2), là tam giác vuông cân tại O.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho miền nghiệm là tam giác có 3 đỉnh O(0;0), A(3;0), B(0;4). Giá trị của F(x; y) = 2x + 3y tại đỉnh B là:',
        options: ['0', '6', '12', '10'],
        correct: 2,
        explanation: 'Thay B(0; 4) vào F: F(0; 4) = 2(0) + 3(4) = 12.'
      },
      {
        level: 'Thông hiểu',
        q: 'Giá trị lớn nhất của F(x; y) = 3x + 2y trên miền nghiệm của hệ { x ≥ 0 ; y ≥ 0 ; x + y ≤ 4 } là:',
        options: ['8', '10', '12', '16'],
        correct: 2,
        explanation: 'Các đỉnh: O(0;0) → F=0; A(4;0) → F=12; B(0;4) → F=8. Vậy Max F = 12 tại (4; 0).'
      },
      {
        level: 'Thông hiểu',
        q: 'Giá trị nhỏ nhất của F(x; y) = y - x trên miền nghiệm của hệ { y - 2x ≤ 2 ; 2y - x ≥ 4 ; x + y ≤ 5 } là:',
        options: ['-1', '1', '2', '3'],
        correct: 1,
        explanation: 'Giải giao điểm 3 đường thẳng được 3 đỉnh: A(0; 2) → F=2; B(1; 4) → F=3; C(2; 3) → F=1. Vậy Min F = 1.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một xưởng sản xuất x sản phẩm A (lãi 2 triệu/sp) và y sản phẩm B (lãi 3 triệu/sp) với miền nghiệm là tứ giác có các đỉnh (0;0), (4;0), (2;3), (0;4). Lợi nhuận lớn nhất là:',
        options: ['8 triệu', '12 triệu', '13 triệu', '15 triệu'],
        correct: 2,
        explanation: 'Hàm lợi nhuận F = 2x + 3y. Tính tại các đỉnh: F(0;0)=0, F(4;0)=8, F(2;3)=4+9=13, F(0;4)=12 ⇒ Max = 13 triệu.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 3: HÀM SỐ, ĐỒ THỊ & TAM THỨC BẬC HAI
  // --------------------------------------------------------------------------
  {
    id: 'c3_n1',
    code: 'C3-01',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Hàm số, Đồ thị & Tam thức bậc hai',
    title: 'Hàm số và Tập xác định',
    shortDesc: 'Tập xác định, tập giá trị, đồng biến/nghịch biến trên khoảng',
    x: 72,
    y: 418,
    prerequisites: ['c1_n2'],
    coreKnowledge: {
      formulas: [
        'Phân thức A(x)/B(x) xác định khi B(x) ≠ 0',
        'Căn bậc hai √A(x) xác định khi A(x) ≥ 0',
        'Căn ở mẫu 1/√A(x) xác định khi A(x) > 0',
        'Đồng biến trên (a;b): x₁ < x₂ ⇒ f(x₁) < f(x₂) (đồ thị đi lên từ trái sang phải)'
      ],
      tips: 'Khi tìm tập xác định có nhiều điều kiện, lấy GIAO (∩) tất cả các điều kiện trên trục số.',
      traps: 'Khi căn nằm dưới mẫu 1/√(x - 1), nhiều bạn chỉ đặt x - 1 ≥ 0 mà quên loại dấu "=" (phải là x - 1 > 0).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Tập xác định của hàm số y = 1 / (x - 3) là:',
        options: ['ℝ', 'ℝ \\ {3}', '(3; +∞)', 'ℝ \\ {-3}'],
        correct: 1,
        explanation: 'Điều kiện mẫu khác 0: x - 3 ≠ 0 ⇔ x ≠ 3 ⇒ D = ℝ \\ {3}.'
      },
      {
        level: 'Nhận biết',
        q: 'Tập xác định của hàm số y = √(x - 2) là:',
        options: ['(2; +∞)', '[2; +∞)', '(-∞; 2]', 'ℝ \\ {2}'],
        correct: 1,
        explanation: 'Biểu thức trong căn không âm: x - 2 ≥ 0 ⇔ x ≥ 2 ⇒ D = [2; +∞).'
      },
      {
        level: 'Nhận biết',
        q: 'Cho hàm số f(x) = 2x² - 3x + 1. Giá trị f(-1) bằng:',
        options: ['0', '2', '6', '-4'],
        correct: 2,
        explanation: 'f(-1) = 2(-1)² - 3(-1) + 1 = 2 + 3 + 1 = 6.'
      },
      {
        level: 'Nhận biết',
        q: 'Điểm nào sau đây thuộc đồ thị hàm số y = 3x - 2?',
        options: ['(1; 2)', '(2; 4)', '(0; 2)', '(-1; 1)'],
        correct: 1,
        explanation: 'Thay x = 2 vào y = 3(2) - 2 = 4 (đúng).'
      },
      {
        level: 'Nhận biết',
        q: 'Hàm số y = -2x + 5 có tính chất nào trên ℝ?',
        options: [
          'Đồng biến trên ℝ.',
          'Nghịch biến trên ℝ.',
          'Không đổi trên ℝ.',
          'Đồng biến trên (0; +∞).'
        ],
        correct: 1,
        explanation: 'Hàm bậc nhất y = ax + b có a = -2 < 0 nên nghịch biến trên ℝ.'
      },
      {
        level: 'Nhận biết',
        q: 'Đồ thị của một hàm số đồng biến trên khoảng (a; b) có đặc điểm:',
        options: [
          'Đi xuống từ trái sang phải.',
          'Đi lên từ trái sang phải.',
          'Song song với trục hoành.',
          'Luôn nằm phía trên trục hoành.'
        ],
        correct: 1,
        explanation: 'Khi x tăng thì y tăng, nên đồ thị đi lên từ trái sang phải.'
      },
      {
        level: 'Nhận biết',
        q: 'Tập xác định của hàm số đa thức y = x³ - 2x + 5 là:',
        options: ['(0; +∞)', 'ℝ \\ {0}', 'ℝ', '[0; +∞)'],
        correct: 2,
        explanation: 'Mọi hàm số đa thức đều xác định với mọi x ∈ ℝ.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tập xác định của hàm số y = √(x + 1) + 1 / √(4 - x) là:',
        options: ['[-1; 4]', '[-1; 4)', '(-1; 4)', '[-1; +∞)'],
        correct: 1,
        explanation: 'Điều kiện: { x + 1 ≥ 0 ; 4 - x > 0 } ⇔ { x ≥ -1 ; x < 4 } ⇒ D = [-1; 4).'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho hàm số f(x) = { 2x + 1 khi x ≥ 1 ; x² - 3 khi x < 1 }. Tính f(2) + f(0):',
        options: ['2', '5', '8', '0'],
        correct: 0,
        explanation: 'Vì 2 ≥ 1 ⇒ f(2) = 2(2)+1 = 5. Vì 0 < 1 ⇒ f(0) = 0² - 3 = -3. Tổng: 5 + (-3) = 2.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tìm tất cả giá trị m để hàm số y = √(x - m) xác định trên khoảng (2; +∞):',
        options: ['m ≤ 2', 'm < 2', 'm ≥ 2', 'm > 2'],
        correct: 0,
        explanation: 'TXĐ là [m; +∞). Để (2; +∞) ⊂ [m; +∞) thì m ≤ 2.'
      }
    ]
  },
  {
    id: 'c3_n2',
    code: 'C3-02',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Hàm số, Đồ thị & Tam thức bậc hai',
    title: 'Hàm số bậc hai',
    shortDesc: 'Parabol y = ax² + bx + c: đỉnh I, trục đối xứng, chiều biến thiên',
    x: 420,
    y: 418,
    prerequisites: ['c3_n1'],
    coreKnowledge: {
      formulas: [
        'Tọa độ đỉnh Parabol: I(-b / 2a ; -Δ / 4a)',
        'Trục đối xứng: đường thẳng x = -b / (2a)',
        'a > 0: bề lõm hướng LÊN (nghịch biến trên (-∞; -b/2a), đồng biến trên (-b/2a; +∞))',
        'a < 0: bề lõm hướng XUỐNG (đồng biến trên (-∞; -b/2a), nghịch biến trên (-b/2a; +∞))'
      ],
      tips: 'Không cần nhớ công thức tung độ đỉnh -Δ/4a! Chỉ cần tính hoành độ x_I = -b/(2a) rồi thay trực tiếp vào hàm số để ra y_I.',
      traps: 'Hay quên dấu trừ trong công thức x_I = -b/(2a), hoặc nhầm chiều đồng biến/nghịch biến giữa a > 0 và a < 0.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Hàm số nào sau đây là hàm số bậc hai?',
        options: ['y = 2x - 1', 'y = x³ - 2x² + 1', 'y = -x² + 4x - 3', 'y = 1/x² + 2'],
        correct: 2,
        explanation: 'Hàm bậc hai có dạng y = ax² + bx + c với a ≠ 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Trục đối xứng của Parabol (P): y = x² - 4x + 5 là đường thẳng:',
        options: ['x = 2', 'x = -2', 'x = 4', 'y = 2'],
        correct: 0,
        explanation: 'Trục đối xứng x = -b/(2a) = -(-4)/(2.1) = 2.'
      },
      {
        level: 'Nhận biết',
        q: 'Tọa độ đỉnh I của Parabol y = x² - 2x + 3 là:',
        options: ['I(1; 2)', 'I(-1; 6)', 'I(1; 4)', 'I(2; 3)'],
        correct: 0,
        explanation: 'x_I = -(-2)/2 = 1; thay x = 1 vào y = 1 - 2 + 3 = 2 ⇒ I(1; 2).'
      },
      {
        level: 'Nhận biết',
        q: 'Parabol y = -2x² + 4x - 1 có bề lõm hướng về phía nào?',
        options: ['Hướng lên trên', 'Hướng xuống dưới', 'Hướng sang phải', 'Hướng sang trái'],
        correct: 1,
        explanation: 'Hệ số a = -2 < 0 nên bề lõm của Parabol hướng xuống dưới.'
      },
      {
        level: 'Nhận biết',
        q: 'Giao điểm của Parabol y = 2x² - 3x + 4 với trục tung Oy là:',
        options: ['(0; 2)', '(0; -3)', '(0; 4)', '(4; 0)'],
        correct: 2,
        explanation: 'Cho x = 0 ⇒ y = 4. Vậy giao điểm với Oy là (0; 4).'
      },
      {
        level: 'Nhận biết',
        q: 'Hàm số y = x² - 6x + 5 đồng biến trên khoảng nào sau đây?',
        options: ['(-∞; 3)', '(3; +∞)', '(-∞; 6)', '(6; +∞)'],
        correct: 1,
        explanation: 'a = 1 > 0 và x_I = 3 ⇒ hàm số đồng biến trên (3; +∞).'
      },
      {
        level: 'Nhận biết',
        q: 'Giá trị nhỏ nhất của hàm số y = x² - 4x + 7 trên ℝ là:',
        options: ['2', '3', '7', '-3'],
        correct: 1,
        explanation: 'Vì a = 1 > 0, GTNN đạt tại đỉnh: x_I = 2 ⇒ y_min = 2² - 4(2) + 7 = 3.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tập giá trị của hàm số y = -x² + 2x + 3 là:',
        options: ['(-∞; 4]', '[4; +∞)', '(-∞; 1]', '[1; +∞)'],
        correct: 0,
        explanation: 'a = -1 < 0, đỉnh I(1; 4) nên GTLN là 4 ⇒ Tập giá trị là (-∞; 4].'
      },
      {
        level: 'Thông hiểu',
        q: 'Parabol (P): y = ax² + bx + 2 đi qua điểm A(1; 0) và có trục đối xứng x = 2. Tính a + b:',
        options: ['-2', '2', '-1', '1'],
        correct: 0,
        explanation: 'Đi qua A(1; 0) ⇒ a(1)² + b(1) + 2 = 0 ⇒ a + b = -2 (không cần giải riêng a, b!).'
      },
      {
        level: 'Thông hiểu',
        q: 'Một quả bóng được ném lên theo quỹ đạo h(t) = -5t² + 20t + 1 (mét, t tính bằng giây). Độ cao lớn nhất quả bóng đạt được là:',
        options: ['20 m', '21 m', '25 m', '16 m'],
        correct: 1,
        explanation: 'a = -5 < 0 ⇒ h_max tại t = -20/(2·(-5)) = 2s. Khi đó h(2) = -5(4) + 20(2) + 1 = 21 m.'
      }
    ]
  },
  {
    id: 'c3_n3',
    code: 'C3-03',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Hàm số, Đồ thị & Tam thức bậc hai',
    title: 'Dấu của tam thức bậc hai',
    shortDesc: 'Định lí dấu f(x) = ax² + bx + c, giải BPT bậc hai & điều kiện tham số m',
    x: 768,
    y: 418,
    prerequisites: ['c3_n2'],
    coreKnowledge: {
      formulas: [
        'Δ < 0: f(x) luôn CÙNG DẤU với hệ số a với mọi x ∈ ℝ',
        'Δ = 0: f(x) cùng dấu với a với mọi x ≠ -b/(2a)',
        'Δ > 0 (2 nghiệm x₁ < x₂): "Trong trái - Ngoài cùng" với dấu của a',
        'f(x) > 0 ∀x ∈ ℝ ⇔ { a > 0 ; Δ < 0 }  |  f(x) ≥ 0 ∀x ∈ ℝ ⇔ { a > 0 ; Δ ≤ 0 }'
      ],
      tips: 'Mẹo nhớ cực nhanh: Khi Δ > 0, khoảng GIỮA hai nghiệm mang dấu TRÁI với a; hai khoảng NGOÀI mang dấu CÙNG với a.',
      traps: 'Khi gặp tham số m ở hệ số a (ví dụ mx² - 2x + 1 > 0 ∀x ∈ ℝ), LUÔN phải xét riêng trường hợp a = 0 trước khi dùng Δ!'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Biểu thức nào sau đây là một tam thức bậc hai?',
        options: [
          'f(x) = 3x - 5',
          'f(x) = 2x² - 4x + 1',
          'f(x) = x³ - x² + 2',
          'f(x) = √x² + 1'
        ],
        correct: 1,
        explanation: 'Tam thức bậc hai có dạng f(x) = ax² + bx + c với a ≠ 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho tam thức f(x) = x² - 5x + 6. Tam thức nhận giá trị âm khi x thuộc khoảng nào?',
        options: ['(-∞; 2)', '(2; 3)', '(3; +∞)', '(-∞; 2) ∪ (3; +∞)'],
        correct: 1,
        explanation: 'Nghiệm x = 2, x = 3. Hệ số a = 1 > 0 nên "trong trái" ⇒ f(x) < 0 khi x ∈ (2; 3).'
      },
      {
        level: 'Nhận biết',
        q: 'Tập nghiệm của bất phương trình x² - 4 ≥ 0 là:',
        options: ['[-2; 2]', '(-∞; -2] ∪ [2; +∞)', '(-∞; -2) ∪ (2; +∞)', '[2; +∞)'],
        correct: 1,
        explanation: 'Nghiệm x = ±2, a = 1 > 0 ⇒ lấy hai khoảng ngoài kể cả đầu mút: (-∞; -2] ∪ [2; +∞).'
      },
      {
        level: 'Nhận biết',
        q: 'Tam thức f(x) = x² + 2x + 5 có dấu như thế nào trên ℝ?',
        options: [
          'Luôn dương với mọi x ∈ ℝ.',
          'Luôn âm với mọi x ∈ ℝ.',
          'Đổi dấu 2 lần.',
          'Bằng 0 tại x = -1.'
        ],
        correct: 0,
        explanation: 'Có a = 1 > 0 và Δ\' = 1 - 5 = -4 < 0 ⇒ f(x) > 0 ∀x ∈ ℝ.'
      },
      {
        level: 'Nhận biết',
        q: 'Tập nghiệm của bất phương trình -x² + 4x - 4 ≥ 0 là:',
        options: ['ℝ', '∅', '{2}', 'ℝ \\ {2}'],
        correct: 2,
        explanation: '-x² + 4x - 4 = -(x - 2)² ≥ 0 chỉ xảy ra khi x - 2 = 0 ⇔ x = 2.'
      },
      {
        level: 'Nhận biết',
        q: 'Điều kiện để tam thức f(x) = ax² + bx + c (a ≠ 0) luôn dương với mọi x ∈ ℝ là:',
        options: ['a > 0 và Δ > 0', 'a > 0 và Δ < 0', 'a > 0 và Δ ≤ 0', 'a < 0 và Δ < 0'],
        correct: 1,
        explanation: 'Đồ thị Parabol phải hướng lên (a > 0) và nằm hoàn toàn phía trên trục Ox (Δ < 0).'
      },
      {
        level: 'Nhận biết',
        q: 'Tập nghiệm của bất phương trình -x² + 5x - 6 > 0 là:',
        options: ['(-∞; 2) ∪ (3; +∞)', '(2; 3)', '[2; 3]', '(-3; -2)'],
        correct: 1,
        explanation: 'Nghiệm 2 và 3. Vì a = -1 < 0 nên "trong trái" ⇒ f(x) > 0 khi x ∈ (2; 3).'
      },
      {
        level: 'Thông hiểu',
        q: 'Tìm tất cả giá trị m để f(x) = x² - 2mx + 4 ≥ 0 với mọi x ∈ ℝ:',
        options: ['-2 < m < 2', '-2 ≤ m ≤ 2', 'm ≥ 2 hoặc m ≤ -2', 'm > 2'],
        correct: 1,
        explanation: 'Vì a = 1 > 0, cần Δ\' = m² - 4 ≤ 0 ⇔ -2 ≤ m ≤ 2 (có dấu "=" vì đề yêu cầu f(x) ≥ 0).'
      },
      {
        level: 'Thông hiểu',
        q: 'Tìm tất cả giá trị m để bất phương trình mx² - 2x + 1 > 0 nghiệm đúng với mọi x ∈ ℝ:',
        options: ['m > 1', 'm ≥ 1', 'm > 0', 'm < 1'],
        correct: 0,
        explanation: 'Xét m = 0 ⇒ -2x + 1 > 0 (không đúng ∀x ∈ ℝ). Với m ≠ 0: cần m > 0 và Δ\' = 1 - m < 0 ⇔ m > 1.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tập xác định của hàm số y = √(-x² + 3x - 2) là:',
        options: ['(1; 2)', '[1; 2]', '(-∞; 1] ∪ [2; +∞)', '[-2; -1]'],
        correct: 1,
        explanation: 'Điều kiện -x² + 3x - 2 ≥ 0 ⇔ 1 ≤ x ≤ 2 ⇒ D = [1; 2].'
      }
    ]
  },
  {
    id: 'c3_n4',
    code: 'C3-04',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Hàm số, Đồ thị & Tam thức bậc hai',
    title: 'Phương trình quy về PT bậc hai',
    shortDesc: 'Giải phương trình √(ax²+bx+c) = √(dx²+ex+f) và √(ax²+bx+c) = dx + e',
    x: 1116,
    y: 418,
    prerequisites: ['c3_n3'],
    coreKnowledge: {
      formulas: [
        'Dạng 1: √f(x) = √g(x) ⇒ Bình phương hai vế f(x) = g(x), rồi THỬ LẠI vào PT ban đầu',
        'Dạng 2: √f(x) = g(x) ⇔ { g(x) ≥ 0 ; f(x) = [g(x)]² }',
        'Khi bình phương hai vế của PT chứa căn, luôn có thể sinh ra NGHIỆM NGOẠI LAI'
      ],
      tips: 'Chương trình GDPT 2018 khuyến khích: Bình phương hai vế để ra PT hệ quả, giải tìm x rồi THAY TRỰC TIẾP vào PT gốc để kiểm tra nghiệm — nhanh và ít sai sót nhất!',
      traps: 'Bình phương hai vế xong kết luận ngay tất cả nghiệm mà quên thử lại (hoặc quên điều kiện vế phải g(x) ≥ 0).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Bước bắt buộc sau khi bình phương hai vế để giải phương trình √f(x) = √g(x) là gì?',
        options: [
          'Nhận tất cả các nghiệm vừa tìm được.',
          'Thử lại các giá trị x tìm được vào phương trình ban đầu.',
          'Loại bỏ các nghiệm âm.',
          'Chia đôi các nghiệm tìm được.'
        ],
        correct: 1,
        explanation: 'Phép bình phương hai vế là phép biến đổi hệ quả nên bắt buộc phải thử lại để loại nghiệm ngoại lai.'
      },
      {
        level: 'Nhận biết',
        q: 'Phương trình √(2x - 1) = 3 có nghiệm là:',
        options: ['x = 2', 'x = 4', 'x = 5', 'x = 10'],
        correct: 2,
        explanation: 'Bình phương hai vế: 2x - 1 = 9 ⇔ 2x = 10 ⇔ x = 5 (thử lại đúng).'
      },
      {
        level: 'Nhận biết',
        q: 'Giá trị x = 1 có phải là nghiệm của phương trình √(x + 3) = x - 3 không?',
        options: [
          'Có, vì hai vế đều bằng 2.',
          'Không, vì vế phải bằng -2 < 0.',
          'Có, vì 1 + 3 = 4 > 0.',
          'Không xác định được.'
        ],
        correct: 1,
        explanation: 'Thay x = 1: VT = √4 = 2, VP = 1 - 3 = -2 ≠ 2 nên không phải nghiệm.'
      },
      {
        level: 'Nhận biết',
        q: 'Phương trình √(x² - 3) = √(2x) khi bình phương hai vế ta được phương trình hệ quả:',
        options: [
          'x² - 2x - 3 = 0',
          'x² + 2x - 3 = 0',
          'x² - 2x + 3 = 0',
          'x² - 4x - 3 = 0'
        ],
        correct: 0,
        explanation: 'x² - 3 = 2x ⇔ x² - 2x - 3 = 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Tập nghiệm của phương trình √(x - 2) = -1 là:',
        options: ['{3}', '{1}', '∅', '{2}'],
        correct: 2,
        explanation: 'Căn bậc hai luôn ≥ 0 nên không thể bằng -1 ⇒ Phương trình vô nghiệm (∅).'
      },
      {
        level: 'Nhận biết',
        q: 'Phương trình √(x² + 1) = √(5) có tập nghiệm là:',
        options: ['{2}', '{-2}', '{-2; 2}', '{4}'],
        correct: 2,
        explanation: 'x² + 1 = 5 ⇔ x² = 4 ⇔ x = ±2. Cả hai đều thỏa mãn.'
      },
      {
        level: 'Nhận biết',
        q: 'Điều kiện để vế phải của phương trình √(x² + 2x) = x - 1 không âm là:',
        options: ['x ≥ 0', 'x ≥ 1', 'x > 1', 'x ≤ 1'],
        correct: 1,
        explanation: 'Vế phải là x - 1 ≥ 0 ⇔ x ≥ 1.'
      },
      {
        level: 'Thông hiểu',
        q: 'Số nghiệm của phương trình √(x² - 3x + 2) = x - 2 là:',
        options: ['0', '1', '2', '3'],
        correct: 1,
        explanation: 'ĐK x ≥ 2. Bình phương: x² - 3x + 2 = x² - 4x + 4 ⇔ x = 2 (thỏa mãn). Có đúng 1 nghiệm.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tổng các nghiệm của phương trình √(2x² - 6x + 4) = x - 2 là:',
        options: ['0', '2', '4', '6'],
        correct: 1,
        explanation: 'ĐK x ≥ 2. Bình phương: 2x² - 6x + 4 = x² - 4x + 4 ⇔ x² - 2x = 0 ⇔ x = 0 (loại) hoặc x = 2 (nhận). Tổng = 2.'
      },
      {
        level: 'Thông hiểu',
        q: 'Nghiệm của phương trình √(x² - 4x + 3) = √(1 - x) là:',
        options: ['x = 1', 'x = 2', 'x = 1 hoặc x = 2', 'Vô nghiệm'],
        correct: 0,
        explanation: 'Bình phương: x² - 4x + 3 = 1 - x ⇔ x² - 3x + 2 = 0 ⇒ x = 1 hoặc x = 2. Thử lại: x = 2 làm 1 - x = -1 < 0 (loại). Chỉ nhận x = 1.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 4: HỆ THỨC LƯỢNG & VECTƠ
  // --------------------------------------------------------------------------
  {
    id: 'c4_n1',
    code: 'C4-01',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Hệ thức lượng & Vectơ',
    title: 'Giá trị lượng giác & Định lí Cosin/Sin',
    shortDesc: 'Lượng giác góc 0°–180°, định lí Cosin, định lí Sin & diện tích tam giác',
    x: 72,
    y: 714,
    prerequisites: ['c1_n1'],
    coreKnowledge: {
      formulas: [
        'Hai góc bù nhau (α và 180° - α): sin(180°-α) = sin α ; cos(180°-α) = -cos α',
        'Định lí Cosin: a² = b² + c² - 2bc·cos A  ⇒  cos A = (b² + c² - a²) / (2bc)',
        'Định lí Sin: a/sin A = b/sin B = c/sin C = 2R',
        'Diện tích: S = (1/2)bc·sin A = abc/(4R) = pr = √[p(p-a)(p-b)(p-c)]'
      ],
      tips: 'Góc tù (90° < α < 180°) thì sin α VẪN DƯƠNG, còn cos α, tan α, cot α đều ÂM.',
      traps: 'Hay nhầm dấu trừ trong định lí Cosin (viết nhầm thành +2bc·cos A) hoặc quên nhân hệ số 1/2 trong công thức diện tích S = (1/2)ab·sin C.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Giá trị của sin 150° bằng:',
        options: ['1/2', '-1/2', '√3/2', '-√3/2'],
        correct: 0,
        explanation: 'sin 150° = sin(180° - 30°) = sin 30° = 1/2.'
      },
      {
        level: 'Nhận biết',
        q: 'Giá trị của cos 120° bằng:',
        options: ['1/2', '-1/2', '√3/2', '-√3/2'],
        correct: 1,
        explanation: 'cos 120° = -cos 60° = -1/2.'
      },
      {
        level: 'Nhận biết',
        q: 'Với góc α thỏa mãn 90° < α < 180°, khẳng định nào sau đây ĐÚNG?',
        options: ['sin α < 0', 'cos α > 0', 'tan α < 0', 'cot α > 0'],
        correct: 2,
        explanation: 'Với góc tù, chỉ có sin α > 0; còn cos α, tan α, cot α đều âm.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong tam giác ABC, công thức nào sau đây là Định lí Cosin?',
        options: [
          'a² = b² + c² + 2bc·cos A',
          'a² = b² + c² - 2bc·cos A',
          'a² = b² + c² - bc·cos A',
          'a = b² + c² - 2bc·cos A'
        ],
        correct: 1,
        explanation: 'Định lí Cosin: a² = b² + c² - 2bc·cos A.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong tam giác ABC có bán kính đường tròn ngoại tiếp R, theo Định lí Sin ta có:',
        options: [
          'a / sin A = R',
          'a / sin A = 2R',
          'a / cos A = 2R',
          'a · sin A = 2R'
        ],
        correct: 1,
        explanation: 'Định lí Sin: a/sin A = b/sin B = c/sin C = 2R.'
      },
      {
        level: 'Nhận biết',
        q: 'Diện tích tam giác ABC có AB = 4, AC = 5 và góc A = 30° là:',
        options: ['10', '5', '5√3', '20'],
        correct: 1,
        explanation: 'S = (1/2)·AB·AC·sin A = (1/2)·4·5·(1/2) = 5.'
      },
      {
        level: 'Nhận biết',
        q: 'Hệ thức cơ bản nào sau đây luôn ĐÚNG với mọi góc α ∈ [0°; 180°]?',
        options: [
          'sin²α - cos²α = 1',
          'sin²α + cos²α = 1',
          'sin α + cos α = 1',
          'tan α · sin α = 1'
        ],
        correct: 1,
        explanation: 'sin²α + cos²α = 1 là hằng đẳng thức lượng giác cơ bản.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tam giác ABC có b = 3, c = 5 và góc A = 120°. Độ dài cạnh a bằng:',
        options: ['7', '√19', '√34', '8'],
        correct: 0,
        explanation: 'a² = 3² + 5² - 2·3·5·cos 120° = 9 + 25 - 30·(-1/2) = 49 ⇒ a = 7.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho sin α = 3/5 với 90° < α < 180°. Giá trị của cos α bằng:',
        options: ['4/5', '-4/5', '2/5', '-2/5'],
        correct: 1,
        explanation: 'cos²α = 1 - 9/25 = 16/25 ⇒ cos α = ±4/5. Vì α là góc tù nên cos α < 0 ⇒ cos α = -4/5.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tam giác ABC có a = 6 và góc A = 30°. Bán kính đường tròn ngoại tiếp R bằng:',
        options: ['3', '6', '12', '3√3'],
        correct: 1,
        explanation: '2R = a / sin A = 6 / (1/2) = 12 ⇒ R = 6.'
      }
    ]
  },
  {
    id: 'c4_n2',
    code: 'C4-02',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Hệ thức lượng & Vectơ',
    title: 'Các khái niệm mở đầu Vectơ',
    shortDesc: 'Giá, phương, hướng, độ dài vectơ, vectơ bằng nhau & vectơ đối',
    x: 420,
    y: 714,
    prerequisites: ['c4_n1'],
    coreKnowledge: {
      formulas: [
        'Vectơ là đoạn thẳng có hướng (có điểm đầu và điểm cuối)',
        'Hai vectơ cùng phương ⇔ giá của chúng song song hoặc trùng nhau',
        'Hai vectơ bằng nhau (a→ = b→) ⇔ CÙNG HƯỚNG và CÙNG ĐỘ DÀI',
        'Vectơ-không (0→) cùng phương, cùng hướng với MỌI vectơ và có độ dài bằng 0'
      ],
      tips: 'Hai vectơ bằng nhau bắt buộc thỏa mãn đủ 2 ý: cùng hướng + cùng độ dài. Nếu chỉ cùng độ dài (như 2 cạnh hình vuông) thì KHÔNG bằng nhau.',
      traps: 'Hay nhầm "cùng phương" với "cùng hướng" (hai vectơ ngược hướng vẫn là hai vectơ cùng phương!).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Vectơ là một đoạn thẳng:',
        options: [
          'Có độ dài bằng 1.',
          'Có hướng (xác định điểm đầu và điểm cuối).',
          'Nằm trên trục hoành.',
          'Không có điểm đầu.'
        ],
        correct: 1,
        explanation: 'Theo định nghĩa, vectơ là một đoạn thẳng có hướng.'
      },
      {
        level: 'Nhận biết',
        q: 'Hai vectơ được gọi là cùng phương nếu giá của chúng:',
        options: [
          'Vuông góc với nhau.',
          'Cắt nhau tại trung điểm.',
          'Song song hoặc trùng nhau.',
          'Có độ dài bằng nhau.'
        ],
        correct: 2,
        explanation: 'Hai vectơ cùng phương khi và chỉ khi giá của chúng song song hoặc trùng nhau.'
      },
      {
        level: 'Nhận biết',
        q: 'Hai vectơ bằng nhau khi và chỉ khi chúng:',
        options: [
          'Cùng phương và cùng độ dài.',
          'Cùng hướng và cùng độ dài.',
          'Có chung điểm đầu.',
          'Cùng nằm trên một đường thẳng.'
        ],
        correct: 1,
        explanation: 'Hai vectơ bằng nhau phải vừa cùng hướng vừa có cùng độ dài.'
      },
      {
        level: 'Nhận biết',
        q: 'Vectơ-không (0→) có tính chất nào sau đây?',
        options: [
          'Không cùng phương với vectơ nào.',
          'Có độ dài bằng 1.',
          'Cùng phương và cùng hướng với mọi vectơ.',
          'Chỉ có duy nhất điểm đầu là gốc O.'
        ],
        correct: 2,
        explanation: 'Quy ước vectơ-không cùng phương, cùng hướng với mọi vectơ và |0→| = 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Từ 3 điểm phân biệt A, B, C, có thể lập được bao nhiêu vectơ khác vectơ-không?',
        options: ['3', '6', '9', '4'],
        correct: 1,
        explanation: 'Các vectơ là AB→, BA→, AC→, CA→, BC→, CB→ (tổng 6 vectơ).'
      },
      {
        level: 'Nhận biết',
        q: 'Cho hình bình hành ABCD. Vectơ nào sau đây bằng vectơ AB→?',
        options: ['CD→', 'DC→', 'BC→', 'DA→'],
        correct: 1,
        explanation: 'Trong hình bình hành ABCD, cạnh AB // DC, AB = DC và hướng từ A→B trùng hướng D→C nên AB→ = DC→.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho hình vuông ABCD cạnh a. Độ dài của vectơ AC→ bằng:',
        options: ['a', '2a', 'a√2', 'a√3'],
        correct: 2,
        explanation: '|AC→| = AC = a√2 (đường chéo hình vuông cạnh a).'
      },
      {
        level: 'Thông hiểu',
        q: 'Điều kiện cần và đủ để ba điểm phân biệt A, B, C thẳng hàng là:',
        options: [
          'AB→ = AC→',
          'AB→ và AC→ cùng phương',
          '|AB→| = |AC→|',
          'AB→ và BC→ ngược hướng'
        ],
        correct: 1,
        explanation: 'A, B, C thẳng hàng ⇔ hai vectơ AB→ và AC→ cùng phương.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho lục giác đều ABCDEF tâm O. Số vectơ khác 0→ cùng phương với vectơ OA→ có điểm đầu và điểm cuối là các đỉnh hoặc tâm O là:',
        options: ['4', '6', '8', '10'],
        correct: 3,
        explanation: 'Các đường thẳng song song hoặc trùng với giá OA là AD, BC, EF. Trên đường thẳng AD (gồm 3 điểm A, O, D) lập được 6 vectơ khác 0→ là OA→, AO→, OD→, DO→, AD→, DA→. Trên BC và EF lập thêm 4 vectơ là BC→, CB→, EF→, FE→. Tổng cộng có 6 + 4 = 10 vectơ.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho tứ giác ABCD thỏa mãn AB→ = DC→ và |AB→| = |BC→|. Tứ giác ABCD chắc chắn là hình gì?',
        options: ['Hình chữ nhật', 'Hình thoi', 'Hình vuông', 'Hình thang cân'],
        correct: 1,
        explanation: 'AB→ = DC→ ⇒ ABCD là hình bình hành. Thêm AB = BC (hai cạnh kề bằng nhau) ⇒ ABCD là hình thoi.'
      }
    ]
  },
  {
    id: 'c4_n3',
    code: 'C4-03',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Hệ thức lượng & Vectơ',
    title: 'Tổng, hiệu & Tích một số với vectơ',
    shortDesc: 'Quy tắc 3 điểm, quy tắc hình bình hành, trung điểm, trọng tâm',
    x: 768,
    y: 714,
    prerequisites: ['c4_n2'],
    coreKnowledge: {
      formulas: [
        'Quy tắc 3 điểm: AB→ + BC→ = AC→  |  Quy tắc hiệu: OB→ - OA→ = AB→',
        'Quy tắc hình bình hành ABCD: AB→ + AD→ = AC→',
        'I là trung điểm AB ⇔ IA→ + IB→ = 0→ ⇔ MA→ + MB→ = 2MI→',
        'G là trọng tâm ΔABC ⇔ GA→ + GB→ + GC→ = 0→ ⇔ MA→ + MB→ + MC→ = 3MG→'
      ],
      tips: 'Mẹo quy tắc hiệu OB→ - OA→ = AB→: "Chung gốc O, trừ nhau thì lấy điểm SAU nối lên điểm TRƯỚC" (A → B).',
      traps: 'Hay bị ngược dấu quy tắc hiệu (viết nhầm OB→ - OA→ = BA→), hoặc quên nhân hệ số 2 ở trung điểm / hệ số 3 ở trọng tâm.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Với ba điểm A, B, C bất kỳ, tổng AB→ + BC→ bằng:',
        options: ['CA→', 'AC→', 'BA→', 'CB→'],
        correct: 1,
        explanation: 'Theo quy tắc 3 điểm (quy tắc cộng nối đuôi): AB→ + BC→ = AC→.'
      },
      {
        level: 'Nhận biết',
        q: 'Với ba điểm O, A, B bất kỳ, hiệu OB→ - OA→ bằng:',
        options: ['BA→', 'AB→', 'OA→', 'OB→'],
        correct: 1,
        explanation: 'Theo quy tắc hiệu: OB→ - OA→ = AB→.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho hình bình hành ABCD. Tổng AB→ + AD→ bằng:',
        options: ['BD→', 'DB→', 'AC→', 'CA→'],
        correct: 2,
        explanation: 'Theo quy tắc hình bình hành: AB→ + AD→ = AC→.'
      },
      {
        level: 'Nhận biết',
        q: 'Nếu I là trung điểm của đoạn thẳng AB thì đẳng thức nào sau đây ĐÚNG?',
        options: ['IA→ = IB→', 'IA→ + IB→ = 0→', 'AI→ + BI→ = AB→', 'IA→ - IB→ = 0→'],
        correct: 1,
        explanation: 'IA→ và IB→ là hai vectơ đối nhau nên IA→ + IB→ = 0→.'
      },
      {
        level: 'Nhận biết',
        q: 'Nếu G là trọng tâm của tam giác ABC thì:',
        options: [
          'GA→ + GB→ + GC→ = 0→',
          'GA→ + GB→ = GC→',
          'GA→ = GB→ = GC→',
          'AG→ + BG→ + CG→ = AB→'
        ],
        correct: 0,
        explanation: 'Tính chất đặc trưng của trọng tâm tam giác: GA→ + GB→ + GC→ = 0→.'
      },
      {
        level: 'Nhận biết',
        q: 'Vectơ -3a→ (với a→ ≠ 0→) có đặc điểm nào sau đây?',
        options: [
          'Cùng hướng với a→ và độ dài bằng 3|a→|.',
          'Ngược hướng với a→ và độ dài bằng 3|a→|.',
          'Ngược hướng với a→ và độ dài bằng -3|a→|.',
          'Vuông góc với a→.'
        ],
        correct: 1,
        explanation: 'Vì k = -3 < 0 nên -3a→ ngược hướng với a→ và có độ dài |-3|·|a→| = 3|a→|.'
      },
      {
        level: 'Nhận biết',
        q: 'Với mọi điểm M và trung điểm I của AB, ta luôn có MA→ + MB→ bằng:',
        options: ['MI→', '2MI→', 'IM→', '2IM→'],
        correct: 1,
        explanation: 'Hệ thức trung điểm: MA→ + MB→ = 2MI→.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho hình vuông ABCD cạnh a. Độ dài của vectơ u→ = AB→ + AD→ bằng:',
        options: ['a', '2a', 'a√2', 'a/2'],
        correct: 2,
        explanation: 'AB→ + AD→ = AC→ ⇒ |u→| = AC = a√2.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho tam giác ABC có M là trung điểm BC. Phân tích vectơ AM→ theo AB→ và AC→:',
        options: [
          'AM→ = AB→ + AC→',
          'AM→ = (1/2)AB→ + (1/2)AC→',
          'AM→ = (1/2)AB→ - (1/2)AC→',
          'AM→ = 2AB→ + 2AC→'
        ],
        correct: 1,
        explanation: 'Vì M là trung điểm BC nên AB→ + AC→ = 2AM→ ⇒ AM→ = (1/2)AB→ + (1/2)AC→.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho tam giác đều ABC cạnh a. Độ dài của vectơ AB→ - AC→ bằng:',
        options: ['0', 'a', 'a√3', '2a'],
        correct: 1,
        explanation: 'AB→ - AC→ = CB→ ⇒ |AB→ - AC→| = |CB→| = CB = a.'
      }
    ]
  },
  {
    id: 'c4_n4',
    code: 'C4-04',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Hệ thức lượng & Vectơ',
    title: 'Tích vô hướng của hai vectơ',
    shortDesc: 'Định nghĩa a→·b→ = |a→|·|b→|·cos(a→,b→), điều kiện vuông góc & ứng dụng',
    x: 1116,
    y: 714,
    prerequisites: ['c4_n3', 'c4_n1'],
    coreKnowledge: {
      formulas: [
        'Tích vô hướng: a→ · b→ = |a→| · |b→| · cos(a→, b→) (kết quả là một SỐ THỰC)',
        'Điều kiện vuông góc: a→ ⊥ b→ ⇔ a→ · b→ = 0',
        'Bình phương vô hướng: (a→)² = |a→|² = a²',
        'Chú ý góc giữa hai vectơ: Phải đưa hai vectơ về CHUNG ĐIỂM ĐẦU trước khi đọc góc!'
      ],
      tips: 'Muốn xác định góc (AB→, BC→) trong tam giác, KHÔNG phải là góc B! Phải đổi AB→ = -BA→ để chung gốc B ⇒ góc là 180° - B.',
      traps: 'Bẫy kinh điển nhất Toán 10: Nhầm góc (AB→, BC→) bằng góc B (thực chất là góc ngoài 180° - B vì chưa chung điểm đầu!).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Tích vô hướng của hai vectơ a→ và b→ (khác 0→) được định nghĩa là:',
        options: [
          '|a→| · |b→| · sin(a→, b→)',
          '|a→| · |b→| · cos(a→, b→)',
          '|a→| + |b→| · cos(a→, b→)',
          'Một vectơ vuông góc với cả hai.'
        ],
        correct: 1,
        explanation: 'Định nghĩa: a→ · b→ = |a→| · |b→| · cos(a→, b→), là một số thực.'
      },
      {
        level: 'Nhận biết',
        q: 'Hai vectơ khác 0→ vuông góc với nhau khi và chỉ khi tích vô hướng của chúng bằng:',
        options: ['1', '-1', '0', '90'],
        correct: 2,
        explanation: 'Vì cos 90° = 0 nên a→ ⊥ b→ ⇔ a→ · b→ = 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho |a→| = 3, |b→| = 4 và góc (a→, b→) = 60°. Tích vô hướng a→ · b→ bằng:',
        options: ['6', '6√3', '12', '-6'],
        correct: 0,
        explanation: 'a→ · b→ = 3 · 4 · cos 60° = 12 · (1/2) = 6.'
      },
      {
        level: 'Nhận biết',
        q: 'Góc giữa hai vectơ cùng hướng (khác 0→) bằng:',
        options: ['0°', '90°', '180°', '45°'],
        correct: 0,
        explanation: 'Hai vectơ cùng hướng tạo với nhau góc 0°.'
      },
      {
        level: 'Nhận biết',
        q: 'Góc giữa hai vectơ ngược hướng (khác 0→) bằng:',
        options: ['0°', '90°', '180°', '120°'],
        correct: 2,
        explanation: 'Hai vectơ ngược hướng tạo với nhau góc 180°.'
      },
      {
        level: 'Nhận biết',
        q: 'Cho hình vuông ABCD cạnh a. Tích vô hướng AB→ · AD→ bằng:',
        options: ['a²', '-a²', '0', 'a²√2'],
        correct: 2,
        explanation: 'Vì AB ⊥ AD nên góc (AB→, AD→) = 90° ⇒ AB→ · AD→ = 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Bình phương vô hướng (a→)² luôn bằng:',
        options: ['|a→|', '|a→|²', '2|a→|', '0'],
        correct: 1,
        explanation: '(a→)² = a→ · a→ = |a→|·|a→|·cos 0° = |a→|².'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho tam giác đều ABC cạnh a. Tích vô hướng AB→ · BC→ bằng:',
        options: ['a²/2', '-a²/2', 'a²√3/2', '-a²√3/2'],
        correct: 1,
        explanation: 'Cẩn thận bẫy! Đưa về chung gốc B: góc (AB→, BC→) = 180° - 60° = 120°. Vậy AB→·BC→ = a·a·cos 120° = -a²/2.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho hình vuông ABCD cạnh a. Tích vô hướng AB→ · AC→ bằng:',
        options: ['a²', 'a²√2', 'a²/2', '2a²'],
        correct: 0,
        explanation: 'AB = a, AC = a√2, góc (AB→, AC→) = 45°. Vậy AB→·AC→ = a · a√2 · (√2/2) = a².'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho |a→| = 2, |b→| = 3 và a→ · b→ = 3. Tính độ dài |a→ + b→|:',
        options: ['5', '√13', '√19', '√7'],
        correct: 2,
        explanation: '|a→ + b→|² = |a→|² + 2a→·b→ + |b→|² = 4 + 2(3) + 9 = 19 ⇒ |a→ + b→| = √19.'
      }
    ]
  }
];

// ============================================================================
// 2B. MODULE DỮ LIỆU VẬT LÍ 10 (src/data/physics10.js - 12 NODE / 120 CÂU)
// ============================================================================
const PHYSICS10_CLUSTERS = [
  {
    id: 'c1',
    title: 'Cụm 1 · Động học cơ bản',
    subtitle: 'Độ dịch chuyển, vận tốc, đồ thị chuyển động & gia tốc',
    rect: CLUSTER_RECTS.c1
  },
  {
    id: 'c2',
    title: 'Cụm 2 · Chuyển động biến đổi đều & Ném',
    subtitle: 'Phương trình động học thẳng, rơi tự do & chuyển động ném ngang',
    rect: CLUSTER_RECTS.c2
  },
  {
    id: 'c3',
    title: 'Cụm 3 · Động lực học & Cân bằng vật rắn',
    subtitle: 'Ba định luật Newton, các lực cơ học, Moment lực & định luật Hooke',
    rect: CLUSTER_RECTS.c3
  },
  {
    id: 'c4',
    title: 'Cụm 4 · Năng lượng, Động lượng & Chuyển động tròn',
    subtitle: 'Công, công suất, bảo toàn cơ năng, bảo toàn động lượng & lực hướng tâm',
    rect: CLUSTER_RECTS.c4
  }
];

const PHYSICS10_NODES = [
  // --------------------------------------------------------------------------
  // CỤM 1: ĐỘNG HỌC CƠ BẢN
  // --------------------------------------------------------------------------
  {
    id: 'c1_n1',
    code: 'L1-01',
    clusterId: 'c1',
    clusterName: 'Cụm 1: Động học cơ bản',
    title: 'Độ dịch chuyển, Tốc độ & Vận tốc',
    shortDesc: 'Quãng đường s, độ dịch chuyển d→, tốc độ trung bình, vận tốc & tổng hợp vận tốc',
    x: 72,
    y: 122,
    prerequisites: [],
    coreKnowledge: {
      formulas: [
        'Tốc độ trung bình: v_tb = s / t (đại lượng vô hướng, luôn không âm)',
        'Vận tốc trung bình: v→_tb = d→ / t (đại lượng vectơ, có hướng theo d→)',
        'Công thức tổng hợp vận tốc: v→₁₃ = v→₁₂ + v→₂₃',
        'Khi chuyển động thẳng KHÔNG đổi chiều: d = s và độ lớn vận tốc bằng tốc độ'
      ],
      tips: 'Độ dịch chuyển chỉ phụ thuộc vào điểm đầu và điểm cuối (đi hết 1 vòng tròn quay lại điểm xuất phát thì d = 0 dù s > 0).',
      traps: 'Hay nhầm tốc độ trung bình bằng trung bình cộng hai vận tốc (v₁ + v₂)/2 khi vật đi trên hai nửa quãng đường bằng nhau.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Đại lượng nào sau đây là đại lượng vectơ?',
        options: ['Quãng đường đi được', 'Tốc độ trung bình', 'Độ dịch chuyển', 'Thời gian chuyển động'],
        correct: 2,
        explanation: 'Độ dịch chuyển d→ vừa cho biết độ dài vừa cho biết hướng thay đổi vị trí nên là đại lượng vectơ.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị chuẩn (SI) của vận tốc là:',
        options: ['km/h', 'm/s', 'cm/s', 'm/s²'],
        correct: 1,
        explanation: 'Trong hệ đơn vị quốc tế SI, đơn vị của chiều dài là m, thời gian là s nên đơn vị vận tốc là m/s.'
      },
      {
        level: 'Nhận biết',
        q: 'Độ lớn của độ dịch chuyển bằng quãng đường đi được khi vật chuyển động:',
        options: [
          'Theo đường tròn đều.',
          'Thẳng và không đổi chiều.',
          'Thẳng và có đổi chiều một lần.',
          'Theo quỹ đạo cong bất kỳ.'
        ],
        correct: 1,
        explanation: 'Chỉ khi vật chuyển động thẳng và không đổi chiều thì độ lớn độ dịch chuyển d mới bằng quãng đường s.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vận động viên chạy đúng 1 vòng sân vận động dài 400 m rồi dừng lại tại vạch xuất phát. Độ dịch chuyển của người đó bằng:',
        options: ['400 m', '200 m', '0 m', '800 m'],
        correct: 2,
        explanation: 'Điểm cuối trùng với điểm đầu nên độ dịch chuyển d = 0 m.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính tốc độ trung bình là:',
        options: ['v_tb = s · t', 'v_tb = s / t', 'v_tb = t / s', 'v_tb = Δv / t'],
        correct: 1,
        explanation: 'Tốc độ trung bình bằng tổng quãng đường đi được chia cho thời gian chuyển động: v_tb = s / t.'
      },
      {
        level: 'Nhận biết',
        q: 'Đổi đơn vị: 72 km/h bằng bao nhiêu m/s?',
        options: ['10 m/s', '15 m/s', '20 m/s', '25 m/s'],
        correct: 2,
        explanation: '72 km/h = 72 / 3,6 = 20 m/s.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức cộng vận tốc dạng vectơ cho hệ quy chiếu chuyển động là:',
        options: ['v→₁₃ = v→₁₂ - v→₂₃', 'v→₁₃ = v→₁₂ + v→₂₃', 'v→₁₂ = v→₁₃ + v→₂₃', 'v→₁₃ = v→₂₃ - v→₁₂'],
        correct: 1,
        explanation: 'Vận tốc tuyệt đối bằng tổng vectơ của vận tốc tương đối và vận tốc kéo theo: v→₁₃ = v→₁₂ + v→₂₃.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một người đi bộ 300 m về hướng Đông, sau đó đi tiếp 400 m về hướng Bắc. Độ lớn độ dịch chuyển của người đó là:',
        options: ['700 m', '500 m', '100 m', '350 m'],
        correct: 1,
        explanation: 'Hai đoạn vuông góc nhau nên theo định lí Pythagore: d = √(300² + 400²) = 500 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một ca nô chạy xuôi dòng với vận tốc đối với nước là 15 km/h, nước chảy với vận tốc 3 km/h. Thời gian để ca nô đi xuôi dòng 36 km là:',
        options: ['2 giờ', '2,4 giờ', '3 giờ', '1,8 giờ'],
        correct: 0,
        explanation: 'Khi xuôi dòng: v = 15 + 3 = 18 km/h. Thời gian t = 36 / 18 = 2 giờ.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một ô tô đi nửa quãng đường đầu với tốc độ 40 km/h và nửa quãng đường sau với tốc độ 60 km/h. Tốc độ trung bình trên cả quãng đường là:',
        options: ['50 km/h', '48 km/h', '52 km/h', '45 km/h'],
        correct: 1,
        explanation: 'v_tb = 2v₁v₂ / (v₁ + v₂) = (2 · 40 · 60) / (40 + 60) = 48 km/h (không phải 50 km/h!).'
      }
    ]
  },
  {
    id: 'c1_n2',
    code: 'L1-02',
    clusterId: 'c1',
    clusterName: 'Cụm 1: Động học cơ bản',
    title: 'Đồ thị (d - t), (v - t) & Gia tốc',
    shortDesc: 'Độ dốc đồ thị d-t, khái niệm gia tốc a = Δv/Δt & diện tích dưới đồ thị v-t',
    x: 420,
    y: 122,
    prerequisites: ['c1_n1'],
    coreKnowledge: {
      formulas: [
        'Gia tốc trung bình: a = Δv / Δt = (v - v₀) / (t - t₀) (đơn vị: m/s²)',
        'Chuyển động nhanh dần: a→ và v→ CÙNG CHIỀU (a · v > 0)',
        'Chuyển động chậm dần: a→ và v→ NGƯỢC CHIỀU (a · v < 0)',
        'Độ dốc đồ thị (d - t) = vận tốc v ; Độ dốc đồ thị (v - t) = gia tốc a ; Diện tích dưới đồ thị (v - t) = độ dịch chuyển d'
      ],
      tips: 'Đừng bao giờ nghĩ a < 0 là chậm dần! Nếu vật đi theo chiều âm (v < 0) mà a < 0 thì a·v > 0 nên vật vẫn đang NHANH DẦN.',
      traps: 'Rất hay nhầm đồ thị (d - t) nằm ngang là chuyển động thẳng đều (thực chất d không đổi nghĩa là vật đang ĐỨNG YÊN!).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Gia tốc là đại lượng vật lí đặc trưng cho sự thay đổi nhanh hay chậm của:',
        options: ['Quãng đường', 'Độ dịch chuyển', 'Vận tốc', 'Thời gian'],
        correct: 2,
        explanation: 'Gia tốc a = Δv / Δt đặc trưng cho độ biến thiên của vận tốc theo thời gian.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của gia tốc trong hệ SI là:',
        options: ['m/s', 'm/s²', 'm·s', 'N/kg²'],
        correct: 1,
        explanation: 'Đơn vị của Δv là m/s, của Δt là s nên đơn vị của gia tốc là m/s².'
      },
      {
        level: 'Nhận biết',
        q: 'Trên đồ thị độ dịch chuyển - thời gian (d - t), một đường thẳng song song với trục thời gian Ot biểu diễn vật đang:',
        options: [
          'Chuyển động thẳng đều.',
          'Chuyển động nhanh dần đều.',
          'Đứng yên.',
          'Chuyển động chậm dần đều.'
        ],
        correct: 2,
        explanation: 'd không đổi theo thời gian nghĩa là vị trí vật không thay đổi ⇒ vật đứng yên.'
      },
      {
        level: 'Nhận biết',
        q: 'Độ dốc (hệ số góc) của đồ thị độ dịch chuyển - thời gian (d - t) trong chuyển động thẳng đều cho biết:',
        options: ['Gia tốc của vật', 'Vận tốc của vật', 'Quãng đường đi được', 'Lực tác dụng'],
        correct: 1,
        explanation: 'Hệ số góc tan α = Δd / Δt chính là vận tốc của vật.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vật chuyển động thẳng đều thì gia tốc của vật bằng:',
        options: ['Hằng số dương', 'Hằng số âm', '0', '9,8 m/s²'],
        correct: 2,
        explanation: 'Chuyển động thẳng đều có vận tốc không đổi (Δv = 0) nên gia tốc a = 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong chuyển động thẳng chậm dần đều, tích số giữa gia tốc và vận tốc (a · v) có dấu:',
        options: ['Dương (a · v > 0)', 'Âm (a · v < 0)', 'Bằng 0', 'Luôn đổi dấu'],
        correct: 1,
        explanation: 'Chậm dần thì vectơ gia tốc ngược chiều vectơ vận tốc nên a và v trái dấu (a · v < 0).'
      },
      {
        level: 'Nhận biết',
        q: 'Diện tích phần hình phẳng giới hạn bởi đồ thị (v - t) và trục thời gian Ot trong khoảng [t₁; t₂] có giá trị bằng:',
        options: ['Gia tốc trung bình', 'Độ dịch chuyển của vật', 'Vận tốc cực đại', 'Lực kéo'],
        correct: 1,
        explanation: 'Diện tích dưới đồ thị (v - t) chính là độ dịch chuyển của vật trong khoảng thời gian đó.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một ô tô đang chạy với vận tốc 36 km/h thì tăng tốc đều, sau 5 s đạt vận tốc 72 km/h. Gia tốc của ô tô là:',
        options: ['2 m/s²', '7,2 m/s²', '4 m/s²', '1 m/s²'],
        correct: 0,
        explanation: 'Đổi 36 km/h = 10 m/s; 72 km/h = 20 m/s. Gia tốc a = (20 - 10) / 5 = 2 m/s².'
      },
      {
        level: 'Thông hiểu',
        q: 'Một xe máy đang đi với vận tốc 15 m/s thì phanh gấp, chuyển động thẳng chậm dần đều và dừng hẳn sau 3 s. Gia tốc của xe (chọn chiều dương là chiều chuyển động) là:',
        options: ['5 m/s²', '-5 m/s²', '-3 m/s²', '3 m/s²'],
        correct: 1,
        explanation: 'v = 0, v₀ = 15 m/s, t = 3 s ⇒ a = (0 - 15) / 3 = -5 m/s².'
      },
      {
        level: 'Thông hiểu',
        q: 'Trên đồ thị (v - t), vận tốc của vật tăng đều từ 0 lên 10 m/s trong 4 s đầu, sau đó giữ nguyên 10 m/s trong 6 s tiếp theo. Tổng độ dịch chuyển trong 10 s là:',
        options: ['100 m', '80 m', '60 m', '70 m'],
        correct: 1,
        explanation: 'Diện tích hình thang: d = (1/2)·4·10 + 6·10 = 20 + 60 = 80 m.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 2: CHUYỂN ĐỘNG BIẾN ĐỔI ĐỀU & NÉM
  // --------------------------------------------------------------------------
  {
    id: 'c2_n1',
    code: 'L2-01',
    clusterId: 'c2',
    clusterName: 'Cụm 2: Chuyển động biến đổi đều & Ném',
    title: 'Chuyển động thẳng biến đổi đều',
    shortDesc: 'Ba phương trình động học v = v₀ + at, d = v₀t + ½at² & hệ thức độc lập thời gian',
    x: 768,
    y: 122,
    prerequisites: ['c1_n2'],
    coreKnowledge: {
      formulas: [
        'Vận tốc tức thời: v = v₀ + a·t',
        'Độ dịch chuyển: d = v₀·t + (1/2)a·t²',
        'Hệ thức độc lập với thời gian: v² - v₀² = 2·a·d',
        'Vận tốc trung bình trong chuyển động thẳng BĐĐ: v_tb = (v₀ + v) / 2'
      ],
      tips: 'Khi đề bài KHÔNG nhắc đến thời gian t, dùng ngay hệ thức độc lập v² - v₀² = 2ad để giải trong 1 dòng!',
      traps: 'Với bài toán hãm phanh (chậm dần đều), khi tính quãng đường sau t giây cần kiểm tra xem xe đã dừng hẳn trước thời điểm t hay chưa.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Công thức liên hệ giữa vận tốc v, vận tốc đầu v₀, gia tốc a và thời gian t trong chuyển động thẳng biến đổi đều là:',
        options: ['v = v₀ + a·t²', 'v = v₀ + a·t', 'v = v₀·t + a', 'v = (v₀ + a) / t'],
        correct: 1,
        explanation: 'Từ a = (v - v₀)/t suy ra v = v₀ + a·t.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính độ dịch chuyển d trong chuyển động thẳng biến đổi đều là:',
        options: [
          'd = v₀·t + a·t²',
          'd = v₀·t + (1/2)a·t²',
          'd = (1/2)v₀·t + a·t²',
          'd = v₀ + (1/2)a·t²'
        ],
        correct: 1,
        explanation: 'Công thức chuẩn: d = v₀·t + (1/2)a·t².'
      },
      {
        level: 'Nhận biết',
        q: 'Hệ thức độc lập với thời gian trong chuyển động thẳng biến đổi đều là:',
        options: [
          'v - v₀ = 2ad',
          'v² - v₀² = 2ad',
          'v² + v₀² = 2ad',
          'v² - v₀² = ad'
        ],
        correct: 1,
        explanation: 'Khử t từ hai phương trình v và d ta thu được v² - v₀² = 2ad.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vật bắt đầu chuyển động (v₀ = 0) thẳng nhanh dần đều với gia tốc a = 2 m/s². Vận tốc của vật sau 4 s là:',
        options: ['4 m/s', '6 m/s', '8 m/s', '16 m/s'],
        correct: 2,
        explanation: 'v = v₀ + at = 0 + 2 · 4 = 8 m/s.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vật bắt đầu chuyển động (v₀ = 0) với gia tốc a = 4 m/s². Quãng đường vật đi được trong 3 s đầu là:',
        options: ['12 m', '18 m', '36 m', '6 m'],
        correct: 1,
        explanation: 'd = (1/2)at² = (1/2) · 4 · 3² = 18 m.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong phương trình độ dịch chuyển d = 5t + 2t² (m, s), gia tốc của vật bằng:',
        options: ['2 m/s²', '4 m/s²', '5 m/s²', '1 m/s²'],
        correct: 1,
        explanation: 'So sánh với d = v₀t + (1/2)at² ⇒ (1/2)a = 2 ⇒ a = 4 m/s².'
      },
      {
        level: 'Nhận biết',
        q: 'Đồ thị (v - t) của chuyển động thẳng biến đổi đều có dạng là:',
        options: ['Đường parabol', 'Đường thẳng xiên góc', 'Đường tròn', 'Đường hyperbol'],
        correct: 1,
        explanation: 'Vì v = v₀ + at là hàm bậc nhất theo t với a ≠ 0 nên đồ thị là đường thẳng xiên góc.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một đoàn tàu đang chạy với vận tốc 20 m/s thì hãm phanh chậm dần đều với gia tốc có độ lớn 2 m/s². Quãng đường tàu đi được từ lúc hãm phanh đến khi dừng hẳn là:',
        options: ['50 m', '100 m', '200 m', '40 m'],
        correct: 1,
        explanation: 'Dùng v² - v₀² = 2ad ⇒ 0² - 20² = 2(-2)d ⇒ d = 400 / 4 = 100 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một vật bắt đầu chuyển động nhanh dần đều với gia tốc a = 2 m/s². Quãng đường vật đi được trong giây thứ 3 là:',
        options: ['9 m', '5 m', '4 m', '6 m'],
        correct: 1,
        explanation: 's₃ = d(3) - d(2) = (1/2)·2·3² - (1/2)·2·2² = 9 - 4 = 5 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một ô tô đang đi với vận tốc 10 m/s thì hãm phanh với gia tốc a = -2 m/s². Quãng đường ô tô đi được sau 8 s kể từ lúc hãm phanh là:',
        options: ['16 m', '25 m', '36 m', '40 m'],
        correct: 1,
        explanation: 'Bẫy! Thời gian đến khi dừng hẳn là t_dừng = 10 / 2 = 5 s < 8 s. Sau 5 s xe đứng yên nên s = (10²) / (2·2) = 25 m.'
      }
    ]
  },
  {
    id: 'c2_n2',
    code: 'L2-02',
    clusterId: 'c2',
    clusterName: 'Cụm 2: Chuyển động biến đổi đều & Ném',
    title: 'Rơi tự do & Chuyển động ném ngang',
    shortDesc: 'Gia tốc rơi tự do g, phương trình rơi tự do & quỹ đạo parabol của vật ném ngang',
    x: 1116,
    y: 122,
    prerequisites: ['c2_n1'],
    coreKnowledge: {
      formulas: [
        'Rơi tự do (v₀ = 0): v = g·t ; h = (1/2)g·t² ; v = √(2gh)',
        'Chuyển động ném ngang từ độ cao h với vận tốc v₀:',
        '  + Theo Ox (thẳng đều): x = v₀·t ; v_x = v₀',
        '  + Theo Oy (rơi tự do): y = (1/2)g·t² ; v_y = g·t',
        'Thời gian chạm đất: t = √(2h / g)  |  Tầm bay xa: L = v₀ · √(2h / g)'
      ],
      tips: 'Thời gian chạm đất của vật ném ngang CHỈ phụ thuộc vào độ cao h và g — hoàn toàn KHÔNG phụ thuộc vào vận tốc ném ngang v₀!',
      traps: 'Hay nhầm vật nặng hơn thì rơi tự do nhanh hơn (trong chân không mọi vật rơi với cùng gia tốc g như nhau).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Sự rơi tự do là sự rơi của vật chỉ dưới tác dụng của:',
        options: ['Lực cản không khí', 'Trọng lực', 'Lực ma sát', 'Lực đẩy Archimedes'],
        correct: 1,
        explanation: 'Rơi tự do là chuyển động chỉ chịu tác dụng duy nhất của trọng lực.'
      },
      {
        level: 'Nhận biết',
        q: 'Chuyển động rơi tự do là chuyển động:',
        options: [
          'Thẳng đều.',
          'Thẳng nhanh dần đều theo phương thẳng đứng từ trên xuống.',
          'Thẳng chậm dần đều.',
          'Tròn đều.'
        ],
        correct: 1,
        explanation: 'Rơi tự do là chuyển động thẳng nhanh dần đều, không vận tốc đầu, phương thẳng đứng chiều từ trên xuống.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính quãng đường đi được sau thời gian t của vật rơi tự do là:',
        options: ['s = g·t', 's = (1/2)g·t²', 's = g·t²', 's = 2g·t'],
        correct: 1,
        explanation: 'Vì v₀ = 0 và a = g nên s = (1/2)g·t².'
      },
      {
        level: 'Nhận biết',
        q: 'Quỹ đạo của vật bị ném ngang (bỏ qua sức cản không khí) là một nhánh của đường:',
        options: ['Đường thẳng', 'Đường tròn', 'Đường parabol', 'Đường elip'],
        correct: 2,
        explanation: 'Phương trình quỹ đạo y = (g / 2v₀²)·x² là một nhánh parabol.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong chuyển động ném ngang, chuyển động thành phần theo phương nằm ngang Ox là:',
        options: ['Rơi tự do', 'Chuyển động thẳng đều', 'Chuyển động chậm dần đều', 'Chuyển động nhanh dần đều'],
        correct: 1,
        explanation: 'Theo phương ngang không có lực tác dụng nên a_x = 0 ⇒ chuyển động thẳng đều với vận tốc v₀.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính tầm bay xa L của vật ném ngang từ độ cao h với vận tốc đầu v₀ là:',
        options: ['L = v₀ · √(h/g)', 'L = v₀ · √(2h/g)', 'L = v₀ · (2h/g)', 'L = √(2gh)'],
        correct: 1,
        explanation: 'L = v₀ · t = v₀ · √(2h / g).'
      },
      {
        level: 'Nhận biết',
        q: 'Thả rơi tự do một viên đá từ độ cao 20 m (lấy g = 10 m/s²). Thời gian rơi chạm đất là:',
        options: ['1 s', '2 s', '4 s', '√2 s'],
        correct: 1,
        explanation: 't = √(2h / g) = √(40 / 10) = 2 s.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cùng một độ cao h, vật A thả rơi tự do, vật B ném ngang với vận tốc v₀ = 15 m/s (bỏ qua sức cản không khí). So sánh thời gian chạm đất:',
        options: [
          'Vật A chạm đất trước.',
          'Vật B chạm đất trước.',
          'Hai vật chạm đất cùng một lúc.',
          'Phụ thuộc vào khối lượng hai vật.'
        ],
        correct: 2,
        explanation: 'Cả hai vật đều có thành phần chuyển động theo phương Oy là rơi tự do từ cùng độ cao h nên t = √(2h/g) bằng nhau.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một vật được ném ngang từ độ cao 45 m với vận tốc đầu v₀ = 20 m/s (lấy g = 10 m/s²). Tầm bay xa của vật là:',
        options: ['45 m', '60 m', '90 m', '30 m'],
        correct: 1,
        explanation: 'Thời gian t = √(2·45/10) = 3 s. Tầm xa L = v₀·t = 20 · 3 = 60 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một vật thả rơi tự do chạm đất với vận tốc 40 m/s (lấy g = 10 m/s²). Độ cao thả vật là:',
        options: ['40 m', '80 m', '160 m', '20 m'],
        correct: 1,
        explanation: 'Từ v² = 2gh ⇒ h = v² / (2g) = 1600 / 20 = 80 m.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 3: ĐỘNG LỰC HỌC & CÂN BẰNG VẬT RẮN
  // --------------------------------------------------------------------------
  {
    id: 'c3_n1',
    code: 'L3-01',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Động lực học & Cân bằng vật rắn',
    title: 'Tổng hợp lực & Ba định luật Newton',
    shortDesc: 'Quy tắc hình bình hành, quán tính, F→ = m·a→ & cặp lực - phản lực',
    x: 72,
    y: 418,
    prerequisites: ['c1_n2'],
    coreKnowledge: {
      formulas: [
        'Tổng hợp hai lực đồng quy: F² = F₁² + F₂² + 2F₁F₂·cos α  (|F₁ - F₂| ≤ F ≤ F₁ + F₂)',
        'Định luật I Newton: Nếu F→_hl = 0→ thì vật đứng yên hoặc chuyển động thẳng đều',
        'Định luật II Newton: a→ = F→_hl / m  ⇔  F→_hl = m·a→',
        'Định luật III Newton: F→_AB = -F→_BA (cùng giá, cùng độ lớn, ngược chiều, đặt vào HAI VẬT KHÁC NHAU)'
      ],
      tips: 'Lực và phản lực KHÔNG BAO GIỜ triệt tiêu nhau vì chúng đặt lên hai vật khác nhau!',
      traps: 'Hiểu nhầm "có lực tác dụng thì vật mới duy trì chuyển động" (sai! Lực chỉ làm THAY ĐỔI vận tốc, tức gây ra gia tốc).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Đại lượng đặc trưng cho mức quán tính của một vật là:',
        options: ['Vận tốc', 'Khối lượng', 'Gia tốc', 'Thể tích'],
        correct: 1,
        explanation: 'Khối lượng m là đại lượng đặc trưng cho mức quán tính của vật (m càng lớn, càng khó thay đổi vận tốc).'
      },
      {
        level: 'Nhận biết',
        q: 'Biểu thức của Định luật II Newton là:',
        options: ['F→ = m / a→', 'a→ = F→ / m', 'a→ = m · F→', 'F→ = m · v→'],
        correct: 1,
        explanation: 'Gia tốc cùng hướng với hợp lực, tỉ lệ thuận với hợp lực và tỉ lệ nghịch với khối lượng: a→ = F→ / m.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của lực trong hệ SI là Newton (N). 1 N tương đương với:',
        options: ['1 kg·m/s', '1 kg·m/s²', '1 g·m/s²', '1 kg·m²/s²'],
        correct: 1,
        explanation: 'Từ F = m·a suy ra 1 N = 1 kg · 1 m/s².'
      },
      {
        level: 'Nhận biết',
        q: 'Nếu hợp lực tác dụng lên một vật đang chuyển động đột ngột triệt tiêu (F_hl = 0) thì vật sẽ:',
        options: [
          'Dừng lại ngay lập tức.',
          'Chuyển động chậm dần rồi dừng lại.',
          'Tiếp tục chuyển động thẳng đều với vận tốc đang có.',
          'Chuyển động nhanh dần đều.'
        ],
        correct: 2,
        explanation: 'Theo Định luật I Newton, khi hợp lực bằng 0 vật giữ nguyên trạng thái chuyển động thẳng đều.'
      },
      {
        level: 'Nhận biết',
        q: 'Cặp "lực và phản lực" trong Định luật III Newton có đặc điểm nào sau đây?',
        options: [
          'Đặt vào cùng một vật nên cân bằng nhau.',
          'Đặt vào hai vật khác nhau nên không cân bằng nhau.',
          'Cùng chiều và cùng độ lớn.',
          'Xuất hiện trước sau cách nhau một khoảng thời gian.'
        ],
        correct: 1,
        explanation: 'Lực và phản lực luôn đặt lên hai vật tương tác khác nhau nên không thể triệt tiêu nhau.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vật có khối lượng 2 kg chịu tác dụng của hợp lực 10 N. Gia tốc của vật là:',
        options: ['20 m/s²', '5 m/s²', '0,2 m/s²', '8 m/s²'],
        correct: 1,
        explanation: 'a = F / m = 10 / 2 = 5 m/s².'
      },
      {
        level: 'Nhận biết',
        q: 'Hai lực đồng quy có độ lớn F₁ = 3 N và F₂ = 4 N vuông góc với nhau. Độ lớn hợp lực là:',
        options: ['7 N', '1 N', '5 N', '12 N'],
        correct: 2,
        explanation: 'Vì hai lực vuông góc: F = √(3² + 4²) = 5 N.'
      },
      {
        level: 'Thông hiểu',
        q: 'Hai lực đồng quy có độ lớn 6 N và 8 N. Giá trị nào sau đây KHÔNG THỂ là độ lớn của hợp lực?',
        options: ['2 N', '10 N', '14 N', '16 N'],
        correct: 3,
        explanation: 'Hợp lực phải thỏa mãn |F₁ - F₂| ≤ F ≤ F₁ + F₂ ⇔ 2 N ≤ F ≤ 14 N. Do đó 16 N là không thể.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một vật khối lượng 4 kg đang đứng yên chịu tác dụng của lực không đổi F = 12 N. Quãng đường vật đi được sau 2 s là:',
        options: ['6 m', '12 m', '3 m', '24 m'],
        correct: 0,
        explanation: 'Gia tốc a = F/m = 12/4 = 3 m/s². Quãng đường s = (1/2)at² = (1/2)·3·2² = 6 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một xe tải tông vào một xe con đang đỗ bên đường. So sánh độ lớn lực tương tác giữa hai xe:',
        options: [
          'Xe tải tác dụng lên xe con lực lớn hơn.',
          'Xe con tác dụng lên xe tải lực lớn hơn.',
          'Hai lực có độ lớn bằng nhau.',
          'Xe con không tác dụng lực lên xe tải.'
        ],
        correct: 2,
        explanation: 'Theo Định luật III Newton, lực và phản lực luôn có cùng độ lớn (xe con biến dạng nhiều hơn do khối lượng nhỏ hơn nên gia tốc lớn hơn).'
      }
    ]
  },
  {
    id: 'c3_n2',
    code: 'L3-02',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Động lực học & Cân bằng vật rắn',
    title: 'Các lực cơ học thường gặp',
    shortDesc: 'Trọng lực P = mg, lực ma sát trượt/nghỉ, lực căng dây & lực cản môi trường',
    x: 420,
    y: 418,
    prerequisites: ['c3_n1'],
    coreKnowledge: {
      formulas: [
        'Trọng lực: P→ = m·g→ (phương thẳng đứng, chiều hướng xuống tâm Trái Đất)',
        'Lực ma sát trượt: F_mst = μ_t · N (ngược chiều chuyển động, tỉ lệ với áp lực N)',
        'Trên mặt phẳng ngang (lực kéo ngang): N = P = m·g ⇒ F_mst = μ_t·m·g',
        'Lực đẩy Archimedes (chất lưu): F_A = ρ · g · V'
      ],
      tips: 'Hệ số ma sát trượt μ_t KHÔNG phụ thuộc vào diện tích tiếp xúc hay tốc độ, chỉ phụ thuộc vào vật liệu và tình trạng hai bề mặt!',
      traps: 'Khi lực kéo F nghiêng một góc α lên trên so với mặt ngang, áp lực N = P - F·sinα (NHỎ HƠN P), không được mặc định N = mg!'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Công thức tính độ lớn trọng lực tác dụng lên vật khối lượng m là:',
        options: ['P = m / g', 'P = m · g', 'P = g / m', 'P = (1/2)m·g'],
        correct: 1,
        explanation: 'Trọng lượng P = m · g.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính độ lớn lực ma sát trượt là:',
        options: ['F_mst = μ_t · N', 'F_mst = μ_t / N', 'F_mst = N / μ_t', 'F_mst = μ_t · v'],
        correct: 0,
        explanation: 'Lực ma sát trượt tỉ lệ thuận với độ lớn áp lực N: F_mst = μ_t · N.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực ma sát trượt KHÔNG phụ thuộc vào yếu tố nào sau đây?',
        options: [
          'Áp lực vuông góc lên bề mặt tiếp xúc.',
          'Bản chất vật liệu của hai mặt tiếp xúc.',
          'Diện tích bề mặt tiếp xúc.',
          'Tình trạng nhẵn hay nhám của bề mặt.'
        ],
        correct: 2,
        explanation: 'Lực ma sát trượt không phụ thuộc vào diện tích tiếp xúc và tốc độ của vật.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực căng của một sợi dây nhẹ, không dãn tác dụng lên vật luôn có chiều:',
        options: [
          'Hướng dọc theo sợi dây và kéo vật về phía dây.',
          'Vuông góc với sợi dây.',
          'Luôn hướng thẳng đứng xuống dưới.',
          'Đẩy vật ra xa sợi dây.'
        ],
        correct: 0,
        explanation: 'Dây chỉ có thể kéo chứ không thể đẩy, nên lực căng hướng dọc theo dây từ vật vào giữa dây.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực ma sát nghỉ xuất hiện khi nào?',
        options: [
          'Khi vật trượt nhanh trên mặt sàn.',
          'Khi vật chịu lực kéo nhưng vẫn đứng yên trên mặt tiếp xúc.',
          'Khi vật đang rơi tự do trong chân không.',
          'Khi vật đang nổi trong nước tĩnh.'
        ],
        correct: 1,
        explanation: 'Ma sát nghỉ giữ cho vật không bị trượt khi có ngoại lực tác dụng song song mặt tiếp xúc.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực đẩy Archimedes tác dụng lên vật nhúng trong chất lỏng có công thức:',
        options: ['F_A = ρ · g · V', 'F_A = m · g', 'F_A = μ · N', 'F_A = ρ · V'],
        correct: 0,
        explanation: 'F_A = ρ · g · V, với ρ là khối lượng riêng chất lỏng và V là thể tích phần chất lỏng bị chiếm chỗ.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực cản của không khí tác dụng lên một vật chuyển động sẽ:',
        options: [
          'Giảm khi tốc độ vật tăng.',
          'Tăng khi tốc độ vật tăng và diện tích cản lớn.',
          'Không phụ thuộc hình dạng vật.',
          'Cùng chiều với chiều chuyển động của vật.'
        ],
        correct: 1,
        explanation: 'Lực cản chất lưu luôn ngược chiều chuyển động và tăng khi tốc độ hoặc tiết diện cản tăng.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một thùng hàng khối lượng 10 kg nằm trên sàn ngang có hệ số ma sát trượt μ = 0,2 (lấy g = 10 m/s²). Kéo thùng bằng lực ngang F = 35 N. Gia tốc của thùng là:',
        options: ['3,5 m/s²', '1,5 m/s²', '2,0 m/s²', '5,5 m/s²'],
        correct: 1,
        explanation: 'F_mst = μmg = 0,2 · 10 · 10 = 20 N. Gia tốc a = (F - F_mst)/m = (35 - 20)/10 = 1,5 m/s².'
      },
      {
        level: 'Thông hiểu',
        q: 'Kéo một vật nặng 5 kg trên sàn ngang bằng lực 20 N hướng lên hợp với phương ngang góc 30° (lấy g = 10 m/s²). Áp lực N của vật lên sàn bằng:',
        options: ['50 N', '40 N', '60 N', '30 N'],
        correct: 1,
        explanation: 'Theo phương thẳng đứng: N + F·sin 30° = P ⇒ N = 50 - 20·(1/2) = 40 N.'
      },
      {
        level: 'Thông hiểu',
        q: 'Đẩy một cái tủ nặng trên sàn bằng lực ngang 50 N nhưng tủ vẫn đứng yên. Độ lớn lực ma sát nghỉ khi đó bằng:',
        options: ['0 N', '50 N', 'Lớn hơn 50 N', 'Không xác định được vì thiếu μ'],
        correct: 1,
        explanation: 'Vì tủ đứng yên cân bằng nên F_msn = F_đẩy = 50 N.'
      }
    ]
  },
  {
    id: 'c3_n3',
    code: 'L3-03',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Động lực học & Cân bằng vật rắn',
    title: 'Moment lực & Cân bằng vật rắn',
    shortDesc: 'Moment M = F·d, cánh tay đòn, quy tắc moment lực & ngẫu lực',
    x: 768,
    y: 418,
    prerequisites: ['c3_n2'],
    coreKnowledge: {
      formulas: [
        'Moment lực đối với trục quay: M = F · d (đơn vị: N·m)',
        'Cánh tay đòn d: khoảng cách VUÔNG GÓC từ trục quay đến GIÁ của lực',
        'Quy tắc moment lực (cân bằng quay): ∑M_thuận = ∑M_ngược',
        'Moment của ngẫu lực: M = F · d (với d là khoảng cách giữa hai giá của ngẫu lực)'
      ],
      tips: 'Nếu giá của lực ĐI QUA trục quay thì cánh tay đòn d = 0 ⇒ Moment lực M = 0 (lực không có tác dụng làm quay).',
      traps: 'Nhầm khoảng cách từ trục quay đến điểm đặt lực là cánh tay đòn d! Phải kẻ đường vuông góc từ trục quay xuống giá của lực (d = l · sin α).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Moment lực đối với một trục quay là đại lượng đặc trưng cho:',
        options: [
          'Tác dụng làm vật chuyển động tịnh tiến.',
          'Tác dụng làm quay của lực quanh trục quay đó.',
          'Tác dụng làm biến dạng vật.',
          'Độ lớn quán tính của vật.'
        ],
        correct: 1,
        explanation: 'Moment lực đặc trưng cho tác dụng làm quay của lực đối với trục quay.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính độ lớn moment lực là:',
        options: ['M = F / d', 'M = F · d', 'M = F · d²', 'M = (1/2)F·d'],
        correct: 1,
        explanation: 'M = F · d, trong đó d là cánh tay đòn.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của moment lực trong hệ SI là:',
        options: ['N/m', 'N·m', 'kg·m/s', 'J/s'],
        correct: 1,
        explanation: 'Đơn vị của F là N, của d là m nên đơn vị của M là N·m.'
      },
      {
        level: 'Nhận biết',
        q: 'Cánh tay đòn d của lực đối với trục quay O là:',
        options: [
          'Khoảng cách từ O đến điểm đặt của lực.',
          'Khoảng cách từ O đến giá của lực.',
          'Chiều dài của thanh rắn.',
          'Độ dài vectơ lực.'
        ],
        correct: 1,
        explanation: 'Cánh tay đòn d là khoảng cách vuông góc từ trục quay đến đường thẳng chứa vectơ lực (giá của lực).'
      },
      {
        level: 'Nhận biết',
        q: 'Ngẫu lực là hệ hai lực có đặc điểm:',
        options: [
          'Song song, cùng chiều, cùng độ lớn.',
          'Song song, ngược chiều, có độ lớn bằng nhau và cùng tác dụng vào một vật.',
          'Cùng giá, ngược chiều và bằng nhau.',
          'Vuông góc nhau và cùng độ lớn.'
        ],
        correct: 1,
        explanation: 'Ngẫu lực gồm 2 lực song song, ngược chiều, cùng độ lớn, khác giá, cùng đặt vào một vật.'
      },
      {
        level: 'Nhận biết',
        q: 'Khi giá của lực đi qua trục quay thì tác dụng làm quay của lực bằng:',
        options: ['Lớn nhất', 'Bằng 0', 'Bằng F', 'Âm vô cùng'],
        correct: 1,
        explanation: 'Giá lực đi qua trục quay nên d = 0 ⇒ M = F · 0 = 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Điều kiện cân bằng tổng quát của một vật rắn là:',
        options: [
          'Tổng các lực tác dụng bằng 0.',
          'Tổng các moment lực bằng 0.',
          'Tổng các lực tác dụng bằng 0 VÀ tổng moment lực đối với trục bất kỳ bằng 0.',
          'Vật không chịu tác dụng của lực nào.'
        ],
        correct: 2,
        explanation: 'Vật rắn cân bằng khi đồng thời không chuyển động tịnh tiến (∑F→ = 0→) và không quay (∑M = 0).'
      },
      {
        level: 'Thông hiểu',
        q: 'Một thanh nhẹ dài 1 m có trục quay ở đầu O. Tác dụng lực F = 20 N vào đầu còn lại hợp với thanh một góc 30°. Moment của lực đối với O là:',
        options: ['20 N·m', '10 N·m', '10√3 N·m', '0 N·m'],
        correct: 1,
        explanation: 'Cánh tay đòn d = l · sin 30° = 1 · 0,5 = 0,5 m ⇒ M = F · d = 20 · 0,5 = 10 N·m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một chiếc bập bênh cân bằng tại điểm tựa O. Bạn A nặng 40 kg ngồi cách O một đoạn 1,5 m. Bạn B nặng 30 kg phải ngồi cách O bao xa ở phía bên kia để bập bênh cân bằng?',
        options: ['1,5 m', '2,0 m', '2,5 m', '1,125 m'],
        correct: 1,
        explanation: 'Theo quy tắc moment: P_A·d_A = P_B·d_B ⇒ 40·1,5 = 30·d_B ⇒ d_B = 2,0 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một người dùng hai tay vặn vô lăng ô tô đường kính 40 cm bằng một ngẫu lực, mỗi tay tác dụng lực 15 N tiếp tuyến với vành vô lăng. Moment của ngẫu lực là:',
        options: ['6 N·m', '3 N·m', '12 N·m', '600 N·m'],
        correct: 0,
        explanation: 'Khoảng cách hai giá lực là đường kính d = 0,4 m ⇒ M = F · d = 15 · 0,4 = 6 N·m.'
      }
    ]
  },
  {
    id: 'c3_n4',
    code: 'L3-04',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Động lực học & Cân bằng vật rắn',
    title: 'Biến dạng vật rắn & Định luật Hooke',
    shortDesc: 'Biến dạng kéo/nén, giới hạn đàn hồi & lực đàn hồi lò xo F_đh = k|Δl|',
    x: 1116,
    y: 418,
    prerequisites: ['c3_n3'],
    coreKnowledge: {
      formulas: [
        'Định luật Hooke (trong giới hạn đàn hồi): F_đh = k · |Δl| = k · |l - l₀|',
        'Độ cứng lò xo k có đơn vị là N/m (phụ thuộc vật liệu và kích thước lò xo)',
        'Khi treo vật khối lượng m vào lò xo thẳng đứng ở vị trí cân bằng: k · Δl₀ = m · g',
        'Chiều lực đàn hồi: luôn ngược chiều biến dạng (có xu hướng đưa lò xo về chiều dài tự nhiên l₀)'
      ],
      tips: 'Nhớ đổi độ dãn Δl từ cm sang mét (m) trước khi nhân với độ cứng k (N/m)!',
      traps: 'Hay thay nhầm chiều dài lúc sau l vào công thức F = k·l thay vì độ biến dạng Δl = |l - l₀|.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Trong giới hạn đàn hồi, độ lớn lực đàn hồi của lò xo tỉ lệ thuận với:',
        options: ['Chiều dài tự nhiên l₀', 'Độ biến dạng |Δl|', 'Khối lượng lò xo', 'Bình phương độ biến dạng'],
        correct: 1,
        explanation: 'Theo Định luật Hooke: F_đh = k · |Δl|.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của độ cứng k của lò xo trong hệ SI là:',
        options: ['N·m', 'N/m', 'N/m²', 'kg/m'],
        correct: 1,
        explanation: 'k = F_đh / |Δl| nên có đơn vị là N/m.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực đàn hồi của lò xo xuất hiện khi lò xo bị:',
        options: ['Đặt nằm ngang trên bàn', 'Kéo dãn hoặc nén lại', 'Chuyển động thẳng đều', 'Nung nóng nhẹ'],
        correct: 1,
        explanation: 'Lực đàn hồi xuất hiện khi vật rắn bị biến dạng đàn hồi (kéo dãn hoặc nén).'
      },
      {
        level: 'Nhận biết',
        q: 'Vật chịu biến dạng nén trong trường hợp nào sau đây?',
        options: [
          'Dây cáp đang nâng kiện hàng.',
          'Trụ cầu chịu sức nặng của mặt cầu và xe cộ.',
          'Dây cung đang bị kéo căng.',
          'Lò xo đang treo quả nặng.'
        ],
        correct: 1,
        explanation: 'Trụ cầu bị ép ngắn lại theo phương tác dụng lực ⇒ chịu biến dạng nén.'
      },
      {
        level: 'Nhận biết',
        q: 'Một lò xo có độ cứng k = 100 N/m bị kéo dãn 5 cm. Độ lớn lực đàn hồi là:',
        options: ['500 N', '5 N', '20 N', '0,5 N'],
        correct: 1,
        explanation: 'Đổi Δl = 5 cm = 0,05 m ⇒ F_đh = 100 · 0,05 = 5 N.'
      },
      {
        level: 'Nhận biết',
        q: 'Nếu kéo lò xo vượt quá giới hạn đàn hồi của nó thì:',
        options: [
          'Lò xo vẫn trở về hình dạng ban đầu khi thôi tác dụng lực.',
          'Lò xo không thể lấy lại hoàn toàn hình dạng ban đầu (biến dạng dẻo/hỏng).',
          'Độ cứng k tăng gấp đôi.',
          'Lực đàn hồi bằng 0.'
        ],
        correct: 1,
        explanation: 'Vượt quá giới hạn đàn hồi, vật mất tính đàn hồi và bị biến dạng vĩnh viễn.'
      },
      {
        level: 'Nhận biết',
        q: 'Khi lò xo bị nén, lực đàn hồi ở hai đầu lò xo có chiều:',
        options: ['Hướng vào trong lò xo', 'Hướng ra ngoài hai đầu lò xo', 'Vuông góc trục lò xo', 'Cùng chiều nhau'],
        correct: 1,
        explanation: 'Lực đàn hồi luôn chống lại sự biến dạng; khi bị nén, lò xo đẩy ra hai phía để dãn trở lại.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một lò xo có chiều dài tự nhiên l₀ = 20 cm, độ cứng k = 50 N/m. Treo vật m = 200 g vào lò xo theo phương thẳng đứng (g = 10 m/s²). Chiều dài lò xo khi cân bằng là:',
        options: ['24 cm', '22 cm', '25 cm', '16 cm'],
        correct: 0,
        explanation: 'Đổi m = 0,2 kg ⇒ P = 2 N. Độ dãn Δl = P/k = 2/50 = 0,04 m = 4 cm ⇒ l = 20 + 4 = 24 cm.'
      },
      {
        level: 'Thông hiểu',
        q: 'Treo vật 100 g vào lò xo thì lò xo dài 22 cm; treo vật 300 g thì lò xo dài 26 cm. Chiều dài tự nhiên l₀ của lò xo là:',
        options: ['18 cm', '20 cm', '21 cm', '19 cm'],
        correct: 1,
        explanation: 'Tăng thêm 200 g làm lò xo dài thêm 4 cm ⇒ cứ 100 g dãn 2 cm. Vậy l₀ = 22 - 2 = 20 cm.'
      },
      {
        level: 'Thông hiểu',
        q: 'Hai lò xo có độ cứng k₁ = 100 N/m và k₂ = 200 N/m cùng chịu tác dụng lực kéo F = 10 N. Tỉ số độ dãn Δl₁ / Δl₂ bằng:',
        options: ['1/2', '2', '1/4', '4'],
        correct: 1,
        explanation: 'Cùng lực F nên Δl tỉ lệ nghịch với k: Δl₁ / Δl₂ = k₂ / k₁ = 200 / 100 = 2.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 4: NĂNG LƯỢNG, ĐỘNG LƯỢNG & CHUYỂN ĐỘNG TRÒN
  // --------------------------------------------------------------------------
  {
    id: 'c4_n1',
    code: 'L4-01',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Động lượng & Chuyển động tròn',
    title: 'Công cơ học & Công suất',
    shortDesc: 'Công A = F·d·cosα, công phát động/cản, công suất P = A/t = F·v & hiệu suất',
    x: 72,
    y: 714,
    prerequisites: ['c1_n1'],
    coreKnowledge: {
      formulas: [
        'Công của lực không đổi: A = F · d · cos α (đơn vị: Jun - J ; 1 J = 1 N·m)',
        'α < 90°: Công phát động (A > 0) | α = 90°: A = 0 | α > 90°: Công cản (A < 0)',
        'Công suất: P = A / t = F · v (khi lực cùng chiều chuyển động; đơn vị: Oát - W)',
        'Hiệu suất: H = (P_có_ích / P_toàn_phần) × 100% = (A_ci / A_tp) × 100%'
      ],
      tips: 'Lực VUÔNG GÓC với phương chuyển động (như trọng lực khi xe chạy trên đường ngang) luôn sinh công bằng 0!',
      traps: 'Hay nhầm giữa kWh (đơn vị của CÔNG / năng lượng điện, 1 kWh = 3,6·10⁶ J) với kW (đơn vị của CÔNG SUẤT).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Công thức tính công của lực không đổi F tác dụng lên vật làm vật dịch chuyển đoạn d hợp với lực góc α là:',
        options: ['A = F · d · sin α', 'A = F · d · cos α', 'A = F · d · tan α', 'A = F · d / cos α'],
        correct: 1,
        explanation: 'Định nghĩa công cơ học: A = F · d · cos α.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của công trong hệ SI là:',
        options: ['Oát (W)', 'Jun (J)', 'Newton (N)', 'Mã lực (HP)'],
        correct: 1,
        explanation: 'Đơn vị SI của công và năng lượng là Jun (J).'
      },
      {
        level: 'Nhận biết',
        q: 'Khi góc α giữa vectơ lực và vectơ độ dịch chuyển bằng 90° thì công của lực bằng:',
        options: ['F · d', '-F · d', '0', 'F / d'],
        correct: 2,
        explanation: 'Vì cos 90° = 0 nên lực vuông góc với độ dịch chuyển không sinh công (A = 0).'
      },
      {
        level: 'Nhận biết',
        q: 'Công suất là đại lượng đặc trưng cho:',
        options: [
          'Độ lớn lực tác dụng.',
          'Tốc độ thực hiện công (công thực hiện trong 1 giây).',
          'Quãng đường vật đi được.',
          'Năng lượng dự trữ của vật.'
        ],
        correct: 1,
        explanation: 'Công suất P = A / t đo tốc độ thực hiện công.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của công suất trong hệ SI là:',
        options: ['Jun (J)', 'Oát (W)', 'kWh', 'N·m'],
        correct: 1,
        explanation: '1 W = 1 J/s là đơn vị chuẩn của công suất.'
      },
      {
        level: 'Nhận biết',
        q: 'Lực ma sát trượt tác dụng lên vật đang chuyển động luôn thực hiện:',
        options: ['Công phát động (A > 0)', 'Công cản (A < 0)', 'Công bằng 0', 'Công suất cực đại'],
        correct: 1,
        explanation: 'Lực ma sát trượt ngược chiều chuyển động (α = 180°, cos 180° = -1) nên luôn sinh công âm (công cản).'
      },
      {
        level: 'Nhận biết',
        q: 'Một động cơ thực hiện công 6000 J trong thời gian 30 s. Công suất của động cơ là:',
        options: ['200 W', '180000 W', '20 W', '300 W'],
        correct: 0,
        explanation: 'P = A / t = 6000 / 30 = 200 W.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một người kéo vali bằng lực F = 40 N hợp với phương ngang góc 60° đi được quãng đường 10 m trên sàn ngang. Công của lực kéo là:',
        options: ['400 J', '200 J', '200√3 J', '0 J'],
        correct: 1,
        explanation: 'A = F · d · cos 60° = 40 · 10 · (1/2) = 200 J.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một ô tô chạy đều trên đường ngang với vận tốc 72 km/h, lực kéo của động cơ là 1500 N. Công suất của động cơ là:',
        options: ['30 kW', '108 kW', '15 kW', '75 kW'],
        correct: 0,
        explanation: 'Đổi 72 km/h = 20 m/s. Công suất P = F · v = 1500 · 20 = 30000 W = 30 kW.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một động cơ điện có công suất tiêu thụ 2 kW dùng để nâng đều vật 160 kg lên cao 10 m trong 10 s (g = 10 m/s²). Hiệu suất của động cơ là:',
        options: ['60%', '75%', '80%', '90%'],
        correct: 2,
        explanation: 'Công có ích A_ci = mgh = 160·10·10 = 16000 J ⇒ P_ci = 1600 W. Hiệu suất H = 1600 / 2000 = 80%.'
      }
    ]
  },
  {
    id: 'c4_n2',
    code: 'L4-02',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Động lượng & Chuyển động tròn',
    title: 'Động năng, Thế năng & Bảo toàn cơ năng',
    shortDesc: 'W_đ = ½mv², W_t = mgh, định lí động năng & định luật bảo toàn cơ năng',
    x: 420,
    y: 714,
    prerequisites: ['c4_n1'],
    coreKnowledge: {
      formulas: [
        'Động năng: W_đ = (1/2)m·v² (vô hướng, luôn không âm)',
        'Thế năng trọng trường: W_t = m·g·h (phụ thuộc mốc chọn thế năng)',
        'Cơ năng: W = W_đ + W_t',
        'Định luật bảo toàn cơ năng (chỉ chịu trọng lực, không ma sát): W_đ1 + W_t1 = W_đ2 + W_t2'
      ],
      tips: 'Khi bỏ qua ma sát, vận tốc vật trượt từ độ cao h xuống chân dốc v = √(2gh) KHÔNG phụ thuộc vào hình dạng con dốc hay khối lượng vật!',
      traps: 'Khi tính độ biến thiên động năng hay bảo toàn cơ năng, nhớ bình phương vận tốc v² (tăng v lên 2 lần thì W_đ tăng 4 lần).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Công thức tính động năng của một vật khối lượng m chuyển động với tốc độ v là:',
        options: ['W_đ = m·v²', 'W_đ = (1/2)m·v²', 'W_đ = (1/2)m·v', 'W_đ = m·g·v'],
        correct: 1,
        explanation: 'Động năng W_đ = (1/2)m·v².'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính thế năng trọng trường của vật ở độ cao h so với mốc thế năng là:',
        options: ['W_t = m·g·h', 'W_t = (1/2)m·g·h', 'W_t = m·h', 'W_t = m·g / h'],
        correct: 0,
        explanation: 'Thế năng trọng trường W_t = m·g·h.'
      },
      {
        level: 'Nhận biết',
        q: 'Động năng của một vật có tính chất nào sau đây?',
        options: [
          'Là đại lượng vectơ.',
          'Có thể nhận giá trị âm.',
          'Là đại lượng vô hướng và không âm.',
          'Không phụ thuộc hệ quy chiếu.'
        ],
        correct: 2,
        explanation: 'Vì m > 0 và v² ≥ 0 nên động năng là đại lượng vô hướng, luôn ≥ 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Cơ năng của vật chuyển động trong trọng trường được bảo toàn khi:',
        options: [
          'Vật chỉ chịu tác dụng của trọng lực (không có ma sát, lực cản).',
          'Vật chịu lực ma sát trượt lớn.',
          'Vật chuyển động chậm dần do lực cản không khí.',
          'Vật có khối lượng rất lớn.'
        ],
        correct: 0,
        explanation: 'Cơ năng chỉ bảo toàn khi không có lực không thế (như ma sát, lực cản) sinh công.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vật khối lượng 2 kg chuyển động với tốc độ 4 m/s. Động năng của vật là:',
        options: ['8 J', '16 J', '32 J', '4 J'],
        correct: 1,
        explanation: 'W_đ = (1/2)·2·4² = 16 J.'
      },
      {
        level: 'Nhận biết',
        q: 'Nếu khối lượng vật không đổi và tốc độ tăng lên 3 lần thì động năng của vật tăng lên:',
        options: ['3 lần', '6 lần', '9 lần', '1,5 lần'],
        correct: 2,
        explanation: 'Động năng tỉ lệ với v² nên v tăng 3 lần ⇒ W_đ tăng 3² = 9 lần.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong quá trình một quả bóng rơi tự do từ trên cao xuống (bỏ qua sức cản không khí):',
        options: [
          'Động năng giảm, thế năng tăng.',
          'Động năng tăng, thế năng giảm, tổng cơ năng không đổi.',
          'Cả động năng và thế năng đều tăng.',
          'Cơ năng giảm dần về 0.'
        ],
        correct: 1,
        explanation: 'Khi rơi, h giảm (W_t giảm) và v tăng (W_đ tăng), tổng cơ năng được bảo toàn.'
      },
      {
        level: 'Thông hiểu',
        q: 'Ném thẳng đứng một vật lên cao từ mặt đất với vận tốc đầu 10 m/s (g = 10 m/s², bỏ qua sức cản). Độ cao cực đại vật đạt được là:',
        options: ['10 m', '5 m', '20 m', '2,5 m'],
        correct: 1,
        explanation: 'Bảo toàn cơ năng: (1/2)mv₀² = mgh_max ⇒ h_max = v₀² / (2g) = 100 / 20 = 5 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Thả một vật rơi tự do từ độ cao 20 m so với mặt đất. Ở độ cao nào thì động năng bằng thế năng?',
        options: ['5 m', '10 m', '15 m', '4 m'],
        correct: 1,
        explanation: 'Khi W_đ = W_t thì W = 2W_t ⇒ mgh_max = 2mgh ⇒ h = h_max / 2 = 10 m.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một vật khối lượng 1 kg trượt không vận tốc đầu từ đỉnh dốc cao 5 m xuống chân dốc đạt vận tốc 8 m/s (g = 10 m/s²). Công của lực ma sát trên dốc là:',
        options: ['-18 J', '18 J', '-32 J', '-50 J'],
        correct: 0,
        explanation: 'W_đầu = mgh = 50 J; W_cuối = (1/2)mv² = 32 J. Công lực ma sát A_ms = W_cuối - W_đầu = 32 - 50 = -18 J.'
      }
    ]
  },
  {
    id: 'c4_n3',
    code: 'L4-03',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Động lượng & Chuyển động tròn',
    title: 'Động lượng & Bảo toàn động lượng',
    shortDesc: 'Vectơ p→ = m·v→, xung lượng F→·Δt = Δp→, hệ kín & va chạm mềm/đàn hồi',
    x: 768,
    y: 714,
    prerequisites: ['c4_n2'],
    coreKnowledge: {
      formulas: [
        'Động lượng: p→ = m·v→ (đại lượng vectơ, đơn vị kg·m/s hoặc N·s)',
        'Liên hệ xung lượng và động lượng: F→ · Δt = Δp→ = p→₂ - p→₁',
        'Định luật bảo toàn động lượng (hệ kín): p→_trước = p→_sau  ⇔  m₁v→₁ + m₂v→₂ = m₁v→₁\' + m₂v→₂\'',
        'Va chạm mềm (dính vào nhau): m₁v→₁ + m₂v→₂ = (m₁ + m₂)V→ (động năng KHÔNG bảo toàn)'
      ],
      tips: 'Vì động lượng là ĐẠI LƯỢNG VECTƠ, khi chiếu lên trục tọa độ nhớ lấy DẤU ÂM cho vật chuyển động ngược chiều dương!',
      traps: 'Hay cộng đại số độ lớn p₁ + p₂ cho hai vật chuyển động ngược chiều hoặc vuông góc nhau.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Biểu thức định nghĩa động lượng của một vật là:',
        options: ['p→ = m · a→', 'p→ = m · v→', 'p→ = (1/2)m·v→', 'p→ = F→ · v→'],
        correct: 1,
        explanation: 'Động lượng p→ = m · v→ là đại lượng vectơ cùng hướng với vận tốc.'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị của động lượng trong hệ SI là:',
        options: ['kg·m/s', 'kg·m/s²', 'J/s', 'N/m'],
        correct: 0,
        explanation: 'Từ p = m·v suy ra đơn vị là kg·m/s (cũng tương đương N·s).'
      },
      {
        level: 'Nhận biết',
        q: 'Định luật bảo toàn động lượng chỉ áp dụng cho:',
        options: ['Mọi vật chuyển động nhanh', 'Hệ kín (hệ cô lập)', 'Vật rơi tự do', 'Vật có khối lượng không đổi chịu ngoại lực lớn'],
        correct: 1,
        explanation: 'Tổng động lượng của một hệ kín (không có ngoại lực hoặc tổng ngoại lực bằng 0) luôn được bảo toàn.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong va chạm mềm giữa hai vật, đại lượng nào sau đây được bảo toàn?',
        options: ['Động năng', 'Động lượng', 'Cả động năng và vận tốc', 'Thế năng'],
        correct: 1,
        explanation: 'Trong va chạm mềm (hệ kín), động lượng bảo toàn còn một phần động năng chuyển hóa thành nhiệt năng.'
      },
      {
        level: 'Nhận biết',
        q: 'Xung lượng của lực F không đổi tác dụng trong khoảng thời gian Δt là:',
        options: ['F→ / Δt', 'F→ · Δt', 'F→ · (Δt)²', 'm · Δt'],
        correct: 1,
        explanation: 'Xung lượng của lực bằng F→ · Δt và bằng độ biến thiên động lượng Δp→.'
      },
      {
        level: 'Nhận biết',
        q: 'Chuyển động bằng phản lực (như tên lửa phóng lên vũ trụ) tuân theo định luật nào?',
        options: ['Định luật Hooke', 'Định luật bảo toàn động lượng', 'Định luật Ôm', 'Định luật Archimedes'],
        correct: 1,
        explanation: 'Khí phụt ra sau mang động lượng hướng xuống nên thân tên lửa nhận động lượng ngược lại đẩy lên trên.'
      },
      {
        level: 'Nhận biết',
        q: 'Một vật khối lượng 3 kg chuyển động với vận tốc 4 m/s có độ lớn động lượng bằng:',
        options: ['12 kg·m/s', '24 kg·m/s', '7 kg·m/s', '0,75 kg·m/s'],
        correct: 0,
        explanation: 'p = m·v = 3 · 4 = 12 kg·m/s.'
      },
      {
        level: 'Thông hiểu',
        q: 'Hai vật có động lượng p₁ = 3 kg·m/s và p₂ = 4 kg·m/s chuyển động theo hai phương vuông góc nhau. Độ lớn tổng động lượng của hệ là:',
        options: ['7 kg·m/s', '1 kg·m/s', '5 kg·m/s', '12 kg·m/s'],
        correct: 2,
        explanation: 'Vì p→₁ ⊥ p→₂ nên p = √(3² + 4²) = 5 kg·m/s.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một xe m₁ = 2 kg chạy với vận tốc 6 m/s đến va chạm mềm vào xe m₂ = 4 kg đang đứng yên. Vận tốc hai xe sau va chạm là:',
        options: ['3 m/s', '2 m/s', '4 m/s', '1 m/s'],
        correct: 1,
        explanation: 'Bảo toàn động lượng: m₁v₁ = (m₁ + m₂)V ⇒ 2·6 = (2 + 4)V ⇒ V = 2 m/s.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một quả bóng khối lượng 0,5 kg bay vuông góc vào tường với tốc độ 10 m/s rồi bật ngược lại theo phương cũ với tốc độ 10 m/s. Độ lớn độ biến thiên động lượng của bóng là:',
        options: ['0 kg·m/s', '5 kg·m/s', '10 kg·m/s', '20 kg·m/s'],
        correct: 2,
        explanation: 'Bẫy dấu! Chọn chiều dương hướng ra khỏi tường: p₁ = -5, p₂ = +5 ⇒ Δp = 5 - (-5) = 10 kg·m/s.'
      }
    ]
  },
  {
    id: 'c4_n4',
    code: 'L4-04',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Động lượng & Chuyển động tròn',
    title: 'Chuyển động tròn đều & Lực hướng tâm',
    shortDesc: 'Tốc độ góc ω, chu kì T, tần số f, gia tốc hướng tâm a_ht & lực hướng tâm F_ht',
    x: 1116,
    y: 714,
    prerequisites: ['c4_n3', 'c4_n1'],
    coreKnowledge: {
      formulas: [
        'Tốc độ góc: ω = Δθ / Δt = 2π / T = 2π·f (đơn vị: rad/s)',
        'Liên hệ tốc độ dài và tốc độ góc: v = ω · r',
        'Gia tốc hướng tâm: a_ht = v² / r = ω² · r (luôn hướng vào tâm quỹ đạo)',
        'Lực hướng tâm: F_ht = m · a_ht = m·v² / r = m·ω²·r'
      ],
      tips: 'Lực hướng tâm KHÔNG phải một loại lực mới riêng biệt; nó là hợp lực (hoặc một lực như hấp dẫn, ma sát nghỉ, lực căng dây) đóng vai trò kéo vật vào tâm!',
      traps: 'Nghĩ rằng chuyển động tròn đều có vận tốc không đổi và gia tốc bằng 0 (Sai! Hướng của v→ đổi liên tục nên luôn có gia tốc hướng tâm a_ht ≠ 0).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Đơn vị của tốc độ góc ω trong hệ SI là:',
        options: ['m/s', 'rad/s', 'Hz', 'vòng/phút'],
        correct: 1,
        explanation: 'Tốc độ góc ω = Δθ / Δt có đơn vị chuẩn là rad/s.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức liên hệ giữa tốc độ dài v, tốc độ góc ω và bán kính quỹ đạo r là:',
        options: ['v = ω / r', 'v = ω · r', 'v = ω² · r', 'ω = v · r'],
        correct: 1,
        explanation: 'Tốc độ dài v = ω · r.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong chuyển động tròn đều, vectơ gia tốc hướng tâm luôn:',
        options: [
          'Cùng hướng với vectơ vận tốc.',
          'Hướng vào tâm của quỹ đạo tròn.',
          'Hướng ra xa tâm quỹ đạo.',
          'Bằng 0.'
        ],
        correct: 1,
        explanation: 'Gia tốc hướng tâm luôn vuông góc với vận tốc và hướng vào tâm đường tròn.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính độ lớn gia tốc hướng tâm là:',
        options: ['a_ht = v / r', 'a_ht = v² / r', 'a_ht = v · r²', 'a_ht = ω · r²'],
        correct: 1,
        explanation: 'a_ht = v² / r = ω² · r.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính độ lớn lực hướng tâm là:',
        options: ['F_ht = m·v / r', 'F_ht = m·v² / r', 'F_ht = m·ω / r', 'F_ht = m·r / v²'],
        correct: 1,
        explanation: 'Theo Định luật II Newton: F_ht = m · a_ht = m·v² / r.'
      },
      {
        level: 'Nhận biết',
        q: 'Chu kì T trong chuyển động tròn đều là:',
        options: [
          'Số vòng vật đi được trong 1 giây.',
          'Thời gian để vật đi hết một vòng tròn.',
          'Quãng đường đi được trong 1 vòng.',
          'Góc quét được trong 1 giây.'
        ],
        correct: 1,
        explanation: 'Chu kì T là khoảng thời gian để vật thực hiện trọn 1 vòng quay.'
      },
      {
        level: 'Nhận biết',
        q: 'Mặt Trăng chuyển động gần như tròn đều quanh Trái Đất nhờ lực nào đóng vai trò lực hướng tâm?',
        options: ['Lực ma sát', 'Lực hấp dẫn giữa Trái Đất và Mặt Trăng', 'Lực đàn hồi', 'Lực căng dây'],
        correct: 1,
        explanation: 'Lực hấp dẫn đóng vai trò lực hướng tâm giữ Mặt Trăng trên quỹ đạo.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một bánh xe quay đều với tần số 5 vòng/giây. Tốc độ góc của bánh xe là:',
        options: ['5π rad/s', '10π rad/s', '2,5π rad/s', '10 rad/s'],
        correct: 1,
        explanation: 'ω = 2π·f = 2π · 5 = 10π rad/s.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một ô tô khối lượng 1000 kg chạy qua khúc cua bằng phẳng bán kính 50 m với tốc độ 10 m/s. Lực ma sát nghỉ cực tiểu cần thiết để xe không bị trượt văng ra ngoài là:',
        options: ['2000 N', '5000 N', '1000 N', '200 N'],
        correct: 0,
        explanation: 'Lực ma sát nghỉ đóng vai trò lực hướng tâm: F_ht = mv² / r = (1000 · 10²) / 50 = 2000 N.'
      },
      {
        level: 'Thông hiểu',
        q: 'So sánh hai điểm A và B trên cùng một cánh quạt đang quay đều, biết r_A = 2 r_B. Tỉ số gia tốc hướng tâm a_A / a_B bằng:',
        options: ['1', '2', '4', '1/2'],
        correct: 1,
        explanation: 'Hai điểm trên cùng cánh quạt có cùng tốc độ góc ω ⇒ a_ht = ω²·r tỉ lệ thuận với r ⇒ a_A / a_B = r_A / r_B = 2.'
      }
    ]
  }
];

// ============================================================================
// 2C. MODULE DỮ LIỆU HÓA HỌC 10 (src/data/chemistry10.js - 12 NODE / 120 CÂU)
// ============================================================================
const CHEMISTRY10_CLUSTERS = [
  {
    id: 'c1',
    title: 'Cụm 1 · Cấu tạo nguyên tử',
    subtitle: 'Các hạt cơ bản, đồng vị, nguyên tử khối trung bình & cấu hình electron',
    rect: CLUSTER_RECTS.c1
  },
  {
    id: 'c2',
    title: 'Cụm 2 · Bảng tuần hoàn nguyên tố',
    subtitle: 'Cấu tạo bảng tuần hoàn & quy luật biến đổi tính chất tuần hoàn',
    rect: CLUSTER_RECTS.c2
  },
  {
    id: 'c3',
    title: 'Cụm 3 · Liên kết hóa học & Oxi hóa - khử',
    subtitle: 'Liên kết ion, cộng hóa trị, liên kết Hydrogen & phản ứng oxi hóa - khử',
    rect: CLUSTER_RECTS.c3
  },
  {
    id: 'c4',
    title: 'Cụm 4 · Năng lượng, Tốc độ & Nhóm Halogen',
    subtitle: 'Enthalpy phản ứng, tốc độ phản ứng, đơn chất Halogen & Hydrogen halide',
    rect: CLUSTER_RECTS.c4
  }
];

const CHEMISTRY10_NODES = [
  // --------------------------------------------------------------------------
  // CỤM 1: CẤU TẠO NGUYÊN TỬ
  // --------------------------------------------------------------------------
  {
    id: 'c1_n1',
    code: 'H1-01',
    clusterId: 'c1',
    clusterName: 'Cụm 1: Cấu tạo nguyên tử',
    title: 'Thành phần nguyên tử & Đồng vị',
    shortDesc: 'Proton (p), Neutron (n), Electron (e), số khối A = Z + N & nguyên tử khối trung bình',
    x: 72,
    y: 122,
    prerequisites: [],
    coreKnowledge: {
      formulas: [
        'Nguyên tử trung hòa về điện: Số proton (Z) = Số electron (E)',
        'Số khối: A = Z + N (N là số neutron trong hạt nhân)',
        'Kí hiệu nguyên tử: ᴬ_Z X  (Z = số hiệu nguyên tử = điện tích hạt nhân)',
        'Nguyên tử khối trung bình: Ā = (A₁·x₁ + A₂·x₂ + ...) / 100'
      ],
      tips: 'Các đồng vị là những nguyên tử có CÙNG số proton (Z) nhưng KHÁC số neutron (N) ⇒ khác số khối A.',
      traps: 'Hay nhầm giữa "điện tích hạt nhân" (+Z) và "số đơn vị điện tích hạt nhân" (Z); hoặc quên rằng hạt nhân nguyên tử ¹H không có neutron.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Hạt nhân nguyên tử thường được cấu tạo bởi những loại hạt nào?',
        options: ['Proton và electron', 'Proton và neutron', 'Neutron và electron', 'Chỉ có proton'],
        correct: 1,
        explanation: 'Hạt nhân gồm proton (mang điện dương) và neutron (không mang điện); electron nằm ở lớp vỏ.'
      },
      {
        level: 'Nhận biết',
        q: 'Loại hạt nào sau đây mang điện tích âm (-1)?',
        options: ['Proton', 'Neutron', 'Electron', 'Hạt nhân'],
        correct: 2,
        explanation: 'Electron mang điện tích quy ước -1; proton mang +1; neutron không mang điện.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong một nguyên tử trung hòa về điện, mối liên hệ đúng là:',
        options: ['Số proton = số neutron', 'Số proton = số electron', 'Số neutron = số electron', 'A = Z + E'],
        correct: 1,
        explanation: 'Vì nguyên tử trung hòa điện nên số hạt mang điện dương (p) bằng số hạt mang điện âm (e).'
      },
      {
        level: 'Nhận biết',
        q: 'Số khối A của hạt nhân nguyên tử được tính bằng công thức:',
        options: ['A = Z + E', 'A = Z + N', 'A = N - Z', 'A = 2Z + N'],
        correct: 1,
        explanation: 'Số khối A bằng tổng số proton (Z) và số neutron (N): A = Z + N.'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên tử ²³₁₁Na có số proton và số neutron lần lượt là:',
        options: ['11 và 23', '11 và 12', '12 và 11', '23 và 11'],
        correct: 1,
        explanation: 'Z = 11 ⇒ có 11 proton; N = A - Z = 23 - 11 = 12 neutron.'
      },
      {
        level: 'Nhận biết',
        q: 'Đồng vị là những nguyên tử của cùng một nguyên tố hóa học có cùng số proton nhưng khác nhau về:',
        options: ['Số electron', 'Số neutron', 'Điện tích hạt nhân', 'Số hiệu nguyên tử'],
        correct: 1,
        explanation: 'Các đồng vị cùng Z nhưng khác số neutron N (nên khác số khối A).'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên tố hóa học là tập hợp các nguyên tử có cùng:',
        options: ['Số khối A', 'Số neutron N', 'Số đơn vị điện tích hạt nhân Z', 'Nguyên tử khối'],
        correct: 2,
        explanation: 'Số proton Z (điện tích hạt nhân) là đặc trưng duy nhất xác định một nguyên tố hóa học.'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong tự nhiên, chlorine có hai đồng vị bền là ³⁵Cl (75%) và ³⁷Cl (25%). Nguyên tử khối trung bình của chlorine là:',
        options: ['35,5', '36,0', '35,45', '36,5'],
        correct: 0,
        explanation: 'Ā = (35·75 + 37·25) / 100 = 35,5.'
      },
      {
        level: 'Thông hiểu',
        q: 'Tổng số hạt cơ bản (p, n, e) trong nguyên tử nguyên tố X là 34, trong đó số hạt mang điện nhiều hơn số hạt không mang điện là 10. Số hiệu nguyên tử Z của X là:',
        options: ['11', '12', '13', '10'],
        correct: 0,
        explanation: 'Hệ: 2Z + N = 34 và 2Z - N = 10 ⇒ 4Z = 44 ⇒ Z = 11 (Na).'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong ion ²⁷₁₃Al³⁺, tổng số hạt electron là:',
        options: ['13', '16', '10', '14'],
        correct: 2,
        explanation: 'Nguyên tử Al có 13e; khi tạo ion Al³⁺ đã nhường đi 3e nên còn 13 - 3 = 10 electron.'
      }
    ]
  },
  {
    id: 'c1_n2',
    code: 'H1-02',
    clusterId: 'c1',
    clusterName: 'Cụm 1: Cấu tạo nguyên tử',
    title: 'Orbital nguyên tử & Cấu hình electron',
    shortDesc: 'Hình dạng AO s/p, lớp & phân lớp, nguyên lí Pauli, quy tắc Hund & e hóa trị',
    x: 420,
    y: 122,
    prerequisites: ['c1_n1'],
    coreKnowledge: {
      formulas: [
        'Số AO trong phân lớp: s (1 AO, max 2e) | p (3 AO, max 6e) | d (5 AO, max 10e) | f (7 AO, max 14e)',
        'Số electron tối đa ở lớp thứ n (n ≤ 4): 2n²',
        'Trật tự mức năng lượng: 1s 2s 2p 3s 3p 4s 3d 4p...',
        'Lớp ngoài cùng có 1, 2, 3e → thường là kim loại | 5, 6, 7e → phi kim | 8e (He: 2e) → khí hiếm'
      ],
      tips: 'Khi viết cấu hình electron cho Z > 20, điền electron vào 4s trước 3d theo mức năng lượng, sau đó SẮP XẾP LẠI 3d đứng trước 4s theo lớp!',
      traps: 'Hay viết nhầm cấu hình của Fe (Z = 26) thành [Ar]4s²3d⁶ thay vì [Ar]3d⁶4s², dẫn đến xác định sai số electron lớp ngoài cùng.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Orbital nguyên tử s (AO s) có hình dạng gì?',
        options: ['Hình số 8 nổi', 'Hình cầu', 'Hình lập phương', 'Hình trụ'],
        correct: 1,
        explanation: 'AO s có dạng hình cầu; AO p có dạng hình số 8 nổi.'
      },
      {
        level: 'Nhận biết',
        q: 'Mỗi orbital nguyên tử (AO) chứa tối đa bao nhiêu electron?',
        options: ['1 electron', '2 electron', '6 electron', '8 electron'],
        correct: 1,
        explanation: 'Theo nguyên lí Pauli, mỗi AO chứa tối đa 2 electron có chiều tự quay ngược nhau.'
      },
      {
        level: 'Nhận biết',
        q: 'Phân lớp p có bao nhiêu orbital và chứa tối đa bao nhiêu electron?',
        options: ['1 AO, 2e', '3 AO, 6e', '5 AO, 10e', '7 AO, 14e'],
        correct: 1,
        explanation: 'Phân lớp p gồm 3 AO (px, py, pz) chứa tối đa 6 electron.'
      },
      {
        level: 'Nhận biết',
        q: 'Lớp electron thứ 3 (lớp M) chứa tối đa bao nhiêu electron?',
        options: ['2', '8', '18', '32'],
        correct: 2,
        explanation: 'Số e tối đa của lớp n là 2n² = 2 · 3² = 18 electron.'
      },
      {
        level: 'Nhận biết',
        q: 'Cấu hình electron của nguyên tử oxygen (Z = 8) ở trạng thái cơ bản là:',
        options: ['1s²2s²2p³', '1s²2s²2p⁴', '1s²2s²2p⁵', '1s²2s²2p⁶'],
        correct: 1,
        explanation: 'Tổng số e = 8: 2 + 2 + 4 = 8 ⇒ 1s²2s²2p⁴.'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên tử có cấu hình electron 1s²2s²2p⁶3s¹ thuộc loại nguyên tố nào?',
        options: ['Phi kim', 'Kim loại', 'Khí hiếm', 'Halogen'],
        correct: 1,
        explanation: 'Lớp ngoài cùng có 1 electron (Na, Z = 11) nên là nguyên tố kim loại.'
      },
      {
        level: 'Nhận biết',
        q: 'Theo quy tắc Hund, khi điền electron vào các AO trong cùng một phân lớp, các electron phân bố sao cho:',
        options: [
          'Ghép đôi hết vào 1 AO trước.',
          'Số electron độc thân là lớn nhất.',
          'Số electron độc thân bằng 0.',
          'Điền từ AO năng lượng cao xuống thấp.'
        ],
        correct: 1,
        explanation: 'Quy tắc Hund: electron điền vào từng AO trống với cùng chiều tự quay để số e độc thân đạt tối đa.'
      },
      {
        level: 'Thông hiểu',
        q: 'Nguyên tử nitrogen (Z = 7: 1s²2s²2p³) ở trạng thái cơ bản có bao nhiêu electron độc thân?',
        options: ['1', '2', '3', '5'],
        correct: 2,
        explanation: 'Phân lớp 2p³ có 3 AO, theo quy tắc Hund mỗi AO chứa 1 electron ⇒ có 3 electron độc thân.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cấu hình electron đúng của nguyên tử sắt Fe (Z = 26) là:',
        options: ['[Ar]4s²3d⁶', '[Ar]3d⁶4s²', '[Ar]3d⁸', '[Ar]3d⁵4s³'],
        correct: 1,
        explanation: 'Điền 4s² trước 3d⁶ rồi sắp xếp theo thứ tự lớp ⇒ [Ar]3d⁶4s².'
      },
      {
        level: 'Thông hiểu',
        q: 'Nguyên tử X có tổng số electron ở các phân lớp p là 11. Số hiệu nguyên tử Z của X là:',
        options: ['15', '17', '16', '13'],
        correct: 1,
        explanation: 'Các phân lớp p: 2p⁶ và 3p⁵ (tổng 6 + 5 = 11). Cấu hình: 1s²2s²2p⁶3s²3p⁵ ⇒ Z = 17 (Cl).'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 2: BẢNG TUẦN HOÀN NGUYÊN TỐ
  // --------------------------------------------------------------------------
  {
    id: 'c2_n1',
    code: 'H2-01',
    clusterId: 'c2',
    clusterName: 'Cụm 2: Bảng tuần hoàn nguyên tố',
    title: 'Cấu tạo Bảng tuần hoàn',
    shortDesc: 'Nguyên tắc sắp xếp, ô nguyên tố (Z), chu kì, nhóm A/B & các khối nguyên tố s, p, d, f',
    x: 768,
    y: 122,
    prerequisites: ['c1_n2'],
    coreKnowledge: {
      formulas: [
        'Số thứ tự ô nguyên tố = Số hiệu nguyên tử Z',
        'Số thứ tự chu kì = Số lớp electron trong nguyên tử',
        'Số thứ tự nhóm A = Số electron lớp ngoài cùng (nguyên tố khối s và p)',
        'Nhóm B gồm các nguyên tố khối d và f (kim loại chuyển tiếp)'
      ],
      tips: 'Mẹo nhanh: Nhìn cấu hình lớp ngoài cùng ns^a np^b ⇒ Chu kì = n, Nhóm = (a + b)A!',
      traps: 'Hay nhầm Helium (1s²) thuộc nhóm IIA vì có 2e lớp ngoài cùng (thực chất He là khí hiếm thuộc nhóm VIIIA!).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Các nguyên tố trong bảng tuần hoàn hiện đại được sắp xếp theo chiều tăng dần của:',
        options: ['Nguyên tử khối', 'Điện tích hạt nhân (Z)', 'Số neutron', 'Bán kính nguyên tử'],
        correct: 1,
        explanation: 'Bảng tuần hoàn sắp xếp theo chiều tăng dần điện tích hạt nhân nguyên tử Z.'
      },
      {
        level: 'Nhận biết',
        q: 'Số thứ tự của chu kì bằng:',
        options: [
          'Số electron lớp ngoài cùng.',
          'Số lớp electron của nguyên tử.',
          'Số proton trong hạt nhân.',
          'Số phân lớp electron.'
        ],
        correct: 1,
        explanation: 'Các nguyên tố cùng chu kì có cùng số lớp electron bằng số thứ tự chu kì.'
      },
      {
        level: 'Nhận biết',
        q: 'Đối với các nguyên tố nhóm A (trừ He), số thứ tự nhóm bằng:',
        options: ['Số lớp electron', 'Số electron lớp ngoài cùng', 'Số hiệu nguyên tử', 'Số electron ở lớp trong'],
        correct: 1,
        explanation: 'Số thứ tự nhóm A = số electron hóa trị = số electron lớp ngoài cùng.'
      },
      {
        level: 'Nhận biết',
        q: 'Bảng tuần hoàn gồm có bao nhiêu chu kì?',
        options: ['5 chu kì', '6 chu kì', '7 chu kì', '8 chu kì'],
        correct: 2,
        explanation: 'Bảng tuần hoàn có 7 chu kì (3 chu kì nhỏ: 1, 2, 3 và 4 chu kì lớn: 4, 5, 6, 7).'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên tố X có Z = 12 (1s²2s²2p⁶3s²). Vị trí của X trong bảng tuần hoàn là:',
        options: [
          'Chu kì 3, nhóm IIA',
          'Chu kì 2, nhóm IIIA',
          'Chu kì 3, nhóm IA',
          'Chu kì 3, nhóm IIB'
        ],
        correct: 0,
        explanation: '3 lớp e ⇒ chu kì 3; 2e lớp ngoài cùng ở phân lớp s ⇒ nhóm IIA (Mg).'
      },
      {
        level: 'Nhận biết',
        q: 'Khối nguyên tố p gồm các nguyên tố thuộc nhóm nào?',
        options: ['Nhóm IA và IIA', 'Từ nhóm IIIA đến VIIIA (trừ He)', 'Các nhóm B', 'Họ Lanthanide và Actinide'],
        correct: 1,
        explanation: 'Nguyên tố p có electron cuối cùng điền vào phân lớp p, thuộc các nhóm IIIA → VIIIA (trừ He).'
      },
      {
        level: 'Nhận biết',
        q: 'Nhóm VIIIA trong bảng tuần hoàn là nhóm các nguyên tố:',
        options: ['Kim loại kiềm', 'Kim loại kiềm thổ', 'Halogen', 'Khí hiếm'],
        correct: 3,
        explanation: 'Nhóm VIIIA gồm He, Ne, Ar, Kr, Xe, Rn là nhóm khí hiếm.'
      },
      {
        level: 'Thông hiểu',
        q: 'Nguyên tố Y thuộc chu kì 3, nhóm VA. Cấu hình electron của nguyên tử Y là:',
        options: [
          '1s²2s²2p⁶3s²3p³',
          '1s²2s²2p³',
          '1s²2s²2p⁶3s²3p⁵',
          '1s²2s²2p⁶3s¹3p⁴'
        ],
        correct: 0,
        explanation: 'Chu kì 3 (3 lớp) và nhóm VA (5e lớp ngoài cùng: 3s²3p³) ⇒ Z = 15 (P).'
      },
      {
        level: 'Thông hiểu',
        q: 'Hai nguyên tố A và B đứng kế tiếp nhau trong cùng một chu kì có tổng số hiệu nguyên tử là 25 (Z_A < Z_B). Vị trí của B là:',
        options: ['Ô 12, chu kì 3, nhóm IIA', 'Ô 13, chu kì 3, nhóm IIIA', 'Ô 14, chu kì 3, nhóm IVA', 'Ô 11, chu kì 3, nhóm IA'],
        correct: 1,
        explanation: 'Z_A + Z_B = 25 và Z_B - Z_A = 1 ⇒ Z_A = 12, Z_B = 13 (Al: chu kì 3, nhóm IIIA).'
      },
      {
        level: 'Thông hiểu',
        q: 'Cation M²⁺ có cấu hình electron lớp ngoài cùng là 2s²2p⁶. Vị trí của nguyên tố M trong bảng tuần hoàn là:',
        options: ['Chu kì 2, nhóm VIIIA', 'Chu kì 3, nhóm IIA', 'Chu kì 2, nhóm VIA', 'Chu kì 3, nhóm IA'],
        correct: 1,
        explanation: 'M²⁺ có 10e ⇒ nguyên tử M có 12e (1s²2s²2p⁶3s²) ⇒ chu kì 3, nhóm IIA.'
      }
    ]
  },
  {
    id: 'c2_n2',
    code: 'H2-02',
    clusterId: 'c2',
    clusterName: 'Cụm 2: Bảng tuần hoàn nguyên tố',
    title: 'Xu hướng biến đổi & Định luật tuần hoàn',
    shortDesc: 'Bán kính nguyên tử, độ âm điện, tính kim loại/phi kim & tính axit-bazơ của oxide/hydroxide',
    x: 1116,
    y: 122,
    prerequisites: ['c2_n1'],
    coreKnowledge: {
      formulas: [
        'Trong 1 CHU KÌ (trái → phải): Bán kính R GIẢM, độ âm điện χ TĂNG, tính kim loại GIẢM, tính phi kim TĂNG',
        'Trong 1 NHÓM A (trên → dưới): Bán kính R TĂNG, độ âm điện χ GIẢM, tính kim loại TĂNG, tính phi kim GIẢM',
        'Oxide cao nhất của nhóm nA (n = 1..7): R₂O_n (từ trái sang phải: tính bazơ giảm, tính axit tăng)',
        'Hợp chất khí với Hydrogen (nhóm IVA → VIIA): RH_(8-n)'
      ],
      tips: 'Mẹo nhớ cực đỉnh: Trong bảng tuần hoàn, Fluorine (F, góc trên phải) là phi kim mạnh nhất (độ âm điện lớn nhất), còn Caesium/Francium (góc dưới trái) là kim loại mạnh nhất!',
      traps: 'Hay nhầm chiều biến đổi bán kính nguyên tử trong chu kì (Z tăng làm lực hút hạt nhân tăng mạnh nên bán kính CO LẠI chứ không tăng!).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Trong một chu kì, theo chiều tăng dần của điện tích hạt nhân (từ trái sang phải), bán kính nguyên tử nhìn chung:',
        options: ['Tăng dần', 'Giảm dần', 'Không đổi', 'Tăng rồi giảm'],
        correct: 1,
        explanation: 'Cùng số lớp e nhưng điện tích hạt nhân tăng hút lớp vỏ mạnh hơn nên bán kính giảm dần.'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên tố có độ âm điện lớn nhất trong bảng tuần hoàn là:',
        options: ['Oxygen (O)', 'Chlorine (Cl)', 'Fluorine (F)', 'Nitrogen (N)'],
        correct: 2,
        explanation: 'Fluorine (F) có độ âm điện lớn nhất (χ = 3,98).'
      },
      {
        level: 'Nhận biết',
        q: 'Trong một nhóm A, đi từ trên xuống dưới, tính kim loại của các nguyên tố biến đổi như thế nào?',
        options: ['Tăng dần', 'Giảm dần', 'Không đổi', 'Giảm rồi tăng'],
        correct: 0,
        explanation: 'Từ trên xuống dưới, số lớp e tăng ⇒ bán kính tăng ⇒ dễ nhường e hơn ⇒ tính kim loại tăng.'
      },
      {
        level: 'Nhận biết',
        q: 'Độ âm điện của một nguyên tử đặc trưng cho khả năng:',
        options: [
          'Nhường electron khi tạo liên kết.',
          'Hút cặp electron chung về phía mình khi tạo liên kết hóa học.',
          'Tạo thành ion dương.',
          'Dẫn điện của đơn chất.'
        ],
        correct: 1,
        explanation: 'Độ âm điện đặc trưng cho khả năng hút electron liên kết của nguyên tử.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong chu kì 3 (từ Na đến Cl), tính axit của các hydroxide tương ứng biến đổi như thế nào?',
        options: ['Giảm dần', 'Tăng dần', 'Không đổi', 'Đều là bazơ mạnh'],
        correct: 1,
        explanation: 'Từ trái sang phải (NaOH → Mg(OH)₂ → Al(OH)₃ → H₂SiO₃ → H₃PO₄ → H₂SO₄ → HClO₄), tính bazơ giảm và tính axit tăng dần.'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức oxide cao nhất của nguyên tố R thuộc nhóm VIA là:',
        options: ['R₂O₃', 'RO₂', 'RO₃', 'R₂O₆'],
        correct: 2,
        explanation: 'Hóa trị cao nhất với O bằng số thứ tự nhóm (6) ⇒ R₂O₆ rút gọn thành RO₃ (như SO₃).'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên nhân của sự biến đổi tuần hoàn tính chất các nguyên tố là do sự biến đổi tuần hoàn của:',
        options: [
          'Số neutron trong hạt nhân.',
          'Cấu hình electron lớp ngoài cùng của nguyên tử.',
          'Khối lượng riêng đơn chất.',
          'Số đồng vị tự nhiên.'
        ],
        correct: 1,
        explanation: 'Cấu hình electron lớp ngoài cùng lặp lại tuần hoàn là nguyên nhân của định luật tuần hoàn.'
      },
      {
        level: 'Thông hiểu',
        q: 'Dãy nguyên tố nào sau đây được sắp xếp theo chiều TĂNG DẦN bán kính nguyên tử?',
        options: ['F < O < N < C', 'C < N < O < F', 'Na < Mg < Al < Si', 'K < Na < Li'],
        correct: 0,
        explanation: 'Trong chu kì 2 (C, N, O, F), bán kính giảm dần từ C đến F ⇒ tăng dần là F < O < N < C.'
      },
      {
        level: 'Thông hiểu',
        q: 'Nguyên tố R có hợp chất khí với hydrogen là RH₃. Công thức oxide cao nhất của R là:',
        options: ['RO₃', 'R₂O₃', 'R₂O₅', 'RO₂'],
        correct: 2,
        explanation: 'Hóa trị với H là 3 ⇒ Hóa trị cao nhất với O là 8 - 3 = 5 ⇒ Oxide cao nhất là R₂O₅.'
      },
      {
        level: 'Thông hiểu',
        q: 'Dãy các chất nào sau đây có tính bazơ giảm dần: NaOH, Mg(OH)₂, Al(OH)₃?',
        options: [
          'Al(OH)₃ > Mg(OH)₂ > NaOH',
          'NaOH > Mg(OH)₂ > Al(OH)₃',
          'Mg(OH)₂ > NaOH > Al(OH)₃',
          'Tính bazơ bằng nhau'
        ],
        correct: 1,
        explanation: 'Na, Mg, Al thuộc cùng chu kì 3 theo chiều Z tăng ⇒ tính kim loại giảm ⇒ tính bazơ giảm: NaOH > Mg(OH)₂ > Al(OH)₃.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 3: LIÊN KẾT HÓA HỌC & OXI HÓA - KHỬ
  // --------------------------------------------------------------------------
  {
    id: 'c3_n1',
    code: 'H3-01',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Liên kết hóa học & Oxi hóa - khử',
    title: 'Quy tắc Octet & Liên kết ion',
    shortDesc: 'Quy tắc bát tử (8e), sự hình thành cation/anion, lực hút tĩnh điện & tinh thể ion',
    x: 72,
    y: 418,
    prerequisites: ['c1_n2'],
    coreKnowledge: {
      formulas: [
        'Quy tắc Octet: Nguyên tử có xu hướng nhường/nhận/góp chung e để đạt cấu hình bền 8e lớp ngoài cùng (hoặc 2e như He)',
        'Liên kết ion = Lực hút tĩnh điện giữa các ion mang điện tích trái dấu (cation & anion)',
        'Thường hình thành giữa KIM LOẠI ĐIỂN HÌNH (nhóm IA, IIA) và PHI KIM ĐIỂN HÌNH (nhóm VIA, VIIA)',
        'Hợp chất ion: thường là chất rắn, nhiệt độ nóng chảy/sôi cao, tan tốt trong nước tạo dung dịch dẫn điện'
      ],
      tips: 'Kim loại NHƯỜNG electron tạo CATION (mang điện +); Phi kim NHẬN electron tạo ANION (mang điện -).',
      traps: 'Hay nhầm hợp chất ion dẫn điện ở trạng thái rắn (Sai! Ở trạng thái rắn các ion bị giữ chặt trong mạng tinh thể nên KHÔNG dẫn điện; chỉ dẫn điện khi nóng chảy hoặc tan trong nước).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Theo quy tắc Octet, khi tham gia liên kết hóa học, các nguyên tử nguyên tố nhóm A có xu hướng đạt lớp vỏ ngoài cùng giống khí hiếm với bao nhiêu electron?',
        options: ['2 (trừ H, Li, Be)', '6', '8 (hoặc 2 như He)', '10'],
        correct: 2,
        explanation: 'Quy tắc Octet (bát tử): xu hướng đạt 8e lớp ngoài cùng bền vững (riêng H, Li, Be hướng tới 2e như He).'
      },
      {
        level: 'Nhận biết',
        q: 'Bản chất của liên kết ion là:',
        options: [
          'Sự góp chung cặp electron.',
          'Lực hút tĩnh điện giữa các ion mang điện tích trái dấu.',
          'Lực hút giữa các nguyên tử trung hòa.',
          'Tương tác van der Waals.'
        ],
        correct: 1,
        explanation: 'Liên kết ion hình thành do lực hút tĩnh điện giữa cation (+) và anion (-).'
      },
      {
        level: 'Nhận biết',
        q: 'Liên kết ion thường được hình thành giữa:',
        options: [
          'Hai phi kim giống nhau.',
          'Kim loại điển hình và phi kim điển hình.',
          'Hai khí hiếm.',
          'Hai kim loại.'
        ],
        correct: 1,
        explanation: 'Kim loại điển hình dễ nhường e, phi kim điển hình dễ nhận e tạo các ion trái dấu hút nhau.'
      },
      {
        level: 'Nhận biết',
        q: 'Chất nào sau đây có chứa liên kết ion?',
        options: ['H₂O', 'CO₂', 'NaCl', 'CH₄'],
        correct: 2,
        explanation: 'NaCl tạo bởi kim loại kiềm Na⁺ và phi kim halogen Cl⁻ ⇒ liên kết ion.'
      },
      {
        level: 'Nhận biết',
        q: 'Để đạt cấu hình electron bền vững của khí hiếm gần nhất (Ne), nguyên tử Mg (Z = 12) có xu hướng:',
        options: ['Nhường 2 electron', 'Nhận 2 electron', 'Nhường 1 electron', 'Nhận 6 electron'],
        correct: 0,
        explanation: 'Mg (1s²2s²2p⁶3s²) nhường 2e tạo cation Mg²⁺ (1s²2s²2p⁶).'
      },
      {
        level: 'Nhận biết',
        q: 'Quá trình nào sau đây biểu diễn sự tạo thành anion O²⁻ từ nguyên tử O?',
        options: ['O → O²⁻ + 2e', 'O + 2e → O²⁻', 'O - 2e → O²⁻', 'O + 6e → O²⁻'],
        correct: 1,
        explanation: 'Nguyên tử O (6e lớp ngoài cùng) nhận thêm 2e để đạt 8e tạo anion O²⁻.'
      },
      {
        level: 'Nhận biết',
        q: 'Ở điều kiện thường, hợp chất ion thường tồn tại ở trạng thái nào?',
        options: ['Chất khí', 'Chất lỏng dễ bay hơi', 'Chất rắn kết tinh (tinh thể ion)', 'Plasma'],
        correct: 2,
        explanation: 'Lực hút tĩnh điện mạnh giữa các ion tạo mạng tinh thể rắn bền vững, nhiệt độ nóng chảy cao.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho các hợp chất: KCl, CaO, HCl, MgF₂, NH₃. Số hợp chất ion trong dãy là:',
        options: ['2', '3', '4', '5'],
        correct: 1,
        explanation: 'Các hợp chất ion gồm KCl, CaO, MgF₂ (3 chất). HCl và NH₃ là hợp chất cộng hóa trị.'
      },
      {
        level: 'Thông hiểu',
        q: 'Vì sao tinh thể muối ăn (NaCl rắn) KHÔNG dẫn điện, nhưng dung dịch NaCl trong nước lại dẫn điện tốt?',
        options: [
          'Vì NaCl rắn không chứa ion.',
          'Vì trong tinh thể rắn các ion bị giữ chặt tại nút mạng, còn trong dung dịch các ion chuyển động tự do.',
          'Vì nước phản ứng tạo ra kim loại Na dẫn điện.',
          'Vì NaCl rắn là hợp chất cộng hóa trị.'
        ],
        correct: 1,
        explanation: 'Dòng điện cần các hạt mang điện chuyển động tự do; ở trạng thái rắn ion chỉ dao động tại chỗ.'
      },
      {
        level: 'Thông hiểu',
        q: 'Nguyên tử X (Z = 11) kết hợp với nguyên tử Y (Z = 8) tạo thành hợp chất ion có công thức là:',
        options: ['XY', 'X₂Y', 'XY₂', 'X₂Y₃'],
        correct: 1,
        explanation: 'X (Na) nhường 1e → X⁺; Y (O) nhận 2e → Y²⁻. Trung hòa điện ⇒ công thức là X₂Y (Na₂O).'
      }
    ]
  },
  {
    id: 'c3_n2',
    code: 'H3-02',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Liên kết hóa học & Oxi hóa - khử',
    title: 'Liên kết cộng hóa trị',
    shortDesc: 'Cặp e chung, công thức Lewis, liên kết đơn/đôi/ba, liên kết cho - nhận & hiệu độ âm điện Δχ',
    x: 420,
    y: 418,
    prerequisites: ['c3_n1'],
    coreKnowledge: {
      formulas: [
        'Liên kết cộng hóa trị hình thành bằng một hay nhiều CẶP ELECTRON DÙNG CHUNG giữa hai nguyên tử',
        'Phân loại theo hiệu độ âm điện Δχ = |χ_A - χ_B|:',
        '  + 0 ≤ Δχ < 0,4: Cộng hóa trị KHÔNG phân cực',
        '  + 0,4 ≤ Δχ < 1,7: Cộng hóa trị CÓ phân cực',
        '  + Δχ ≥ 1,7: Liên kết ion',
        'Liên kết đơn = 1σ | Liên kết đôi = 1σ + 1π | Liên kết ba = 1σ + 2π'
      ],
      tips: 'Trong liên kết cho - nhận (như NH₄⁺), cặp electron dùng chung chỉ do MỘT nguyên tử đóng góp (kí hiệu mũi tên →).',
      traps: 'Hay nhầm phân tử CO₂ là phân tử phân cực! Dù liên kết C=O phân cực nhưng CO₂ có cấu tạo thẳng đối xứng (O=C=O) nên cả phân tử KHÔNG phân cực.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Liên kết cộng hóa trị được hình thành giữa hai nguyên tử bằng:',
        options: [
          'Lực hút tĩnh điện giữa hai ion trái dấu.',
          'Một hay nhiều cặp electron dùng chung.',
          'Sự nhường hẳn electron.',
          'Các electron tự do trong kim loại.'
        ],
        correct: 1,
        explanation: 'Định nghĩa liên kết cộng hóa trị: dùng chung một hay nhiều cặp electron.'
      },
      {
        level: 'Nhận biết',
        q: 'Phân tử nào sau đây chứa liên kết cộng hóa trị KHÔNG phân cực?',
        options: ['HCl', 'H₂O', 'Cl₂', 'NH₃'],
        correct: 2,
        explanation: 'Cl₂ tạo bởi hai nguyên tử giống nhau nên Δχ = 0 ⇒ cộng hóa trị không phân cực.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong phân tử N₂ (N≡N), hai nguyên tử nitrogen liên kết với nhau bằng:',
        options: ['Liên kết đơn', 'Liên kết đôi', 'Liên kết ba', 'Liên kết ion'],
        correct: 2,
        explanation: 'Mỗi nguyên tử N góp 3e tạo 3 cặp electron chung ⇒ liên kết ba (1σ + 2π).'
      },
      {
        level: 'Nhận biết',
        q: 'Theo thang độ âm điện Pauling, liên kết cộng hóa trị có cực thường ứng với hiệu độ âm điện Δχ trong khoảng:',
        options: ['0 ≤ Δχ < 0,4', '0,4 ≤ Δχ < 1,7', 'Δχ ≥ 1,7', 'Δχ = 0'],
        correct: 1,
        explanation: '0,4 ≤ Δχ < 1,7 là vùng liên kết cộng hóa trị phân cực.'
      },
      {
        level: 'Nhận biết',
        q: 'Một liên kết đôi (ví dụ C=C) gồm:',
        options: ['2 liên kết σ', '2 liên kết π', '1 liên kết σ và 1 liên kết π', '1 liên kết ion và 1 liên kết σ'],
        correct: 2,
        explanation: 'Liên kết đôi luôn gồm 1 liên kết σ (xen phủ trục) và 1 liên kết π (xen phủ bên).'
      },
      {
        level: 'Nhận biết',
        q: 'Liên kết cho - nhận là trường hợp đặc biệt của liên kết cộng hóa trị trong đó cặp electron dùng chung:',
        options: [
          'Do mỗi nguyên tử góp 1 electron.',
          'Chỉ do một nguyên tử đóng góp.',
          'Bị mất đi hoàn toàn.',
          'Không thuộc về nguyên tử nào.'
        ],
        correct: 1,
        explanation: 'Nguyên tử cho cung cấp cả cặp electron chưa liên kết vào AO trống của nguyên tử nhận.'
      },
      {
        level: 'Nhận biết',
        q: 'Liên kết σ (sigma) được hình thành do kiểu xen phủ orbital nào?',
        options: ['Xen phủ bên', 'Xen phủ trục', 'Không có sự xen phủ', 'Xen phủ song song'],
        correct: 1,
        explanation: 'Xen phủ trục (dọc theo trục nối hai hạt nhân) tạo liên kết σ bền vững.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho độ âm điện: H (2,20), Cl (3,16), Na (0,93), O (3,44). Liên kết trong phân tử HCl thuộc loại nào?',
        options: [
          'Cộng hóa trị không phân cực',
          'Cộng hóa trị có phân cực',
          'Liên kết ion',
          'Liên kết kim loại'
        ],
        correct: 1,
        explanation: 'Δχ(HCl) = |3,16 - 2,20| = 0,96 nằm trong khoảng [0,4 ; 1,7) ⇒ cộng hóa trị phân cực.'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong phân tử CO₂ (O=C=O), tổng số liên kết σ và liên kết π lần lượt là:',
        options: ['2σ và 2π', '4σ và 0π', '2σ và 1π', '1σ và 3π'],
        correct: 0,
        explanation: 'Có 2 liên kết đôi C=O; mỗi liên kết đôi gồm 1σ + 1π ⇒ tổng cộng có 2σ và 2π.'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong ion ammonium (NH₄⁺) được tạo từ NH₃ và H⁺ có bao nhiêu liên kết cộng hóa trị cho - nhận?',
        options: ['0', '1', '3', '4'],
        correct: 1,
        explanation: 'NH₃ có 3 liên kết CHT thường với H và 1 cặp e chưa liên kết cho vào AO trống của H⁺ ⇒ có 1 liên kết cho - nhận.'
      }
    ]
  },
  {
    id: 'c3_n3',
    code: 'H3-03',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Liên kết hóa học & Oxi hóa - khử',
    title: 'Liên kết Hydrogen & van der Waals',
    shortDesc: 'Điều kiện tạo liên kết Hydrogen (F, O, N), ảnh hưởng nhiệt độ sôi & tương tác van der Waals',
    x: 768,
    y: 418,
    prerequisites: ['c3_n2'],
    coreKnowledge: {
      formulas: [
        'Liên kết Hydrogen: lực hút tĩnh điện yếu giữa nguyên tử H linh động (đã gắn với F, O, N) với nguyên tử F, O, N (còn cặp e riêng) ở phân tử khác',
        'Độ bền liên kết: Liên kết ion / CHT >> Liên kết Hydrogen > Tương tác van der Waals',
        'Liên kết Hydrogen làm TĂNG mạnh nhiệt độ nóng chảy, nhiệt độ sôi và độ tan trong nước',
        'Tương tác van der Waals tăng khi khối lượng phân tử và số electron tăng'
      ],
      tips: 'Mẹo nhớ 3 nguyên tử tạo được liên kết Hydrogen với H: "F - O - N" (đọc là PHÔN — điện thoại!).',
      traps: 'Hay nhầm HCl hay H₂S tạo được liên kết Hydrogen mạnh như HF và H₂O (Cl và S có kích thước lớn, độ âm điện không đủ mạnh nên không tạo liên kết Hydrogen đáng kể).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Liên kết Hydrogen thường hình thành giữa nguyên tử H linh động với những nguyên tố có độ âm điện lớn và kích thước nhỏ nào?',
        options: ['C, S, P', 'F, O, N', 'Cl, Br, I', 'Na, K, Ca'],
        correct: 1,
        explanation: 'Chỉ 3 nguyên tố F, O, N có độ âm điện lớn và bán kính nhỏ mới tạo liên kết Hydrogen điển hình.'
      },
      {
        level: 'Nhận biết',
        q: 'Chất nào sau đây có thể tạo liên kết Hydrogen giữa các phân tử cùng loại?',
        options: ['CH₄', 'H₂O', 'CO₂', 'H₂'],
        correct: 1,
        explanation: 'Phân tử H₂O chứa nguyên tử H gắn với O (độ âm điện lớn, còn cặp e riêng) nên tạo mạng liên kết Hydrogen.'
      },
      {
        level: 'Nhận biết',
        q: 'So với liên kết cộng hóa trị thông thường, liên kết Hydrogen có bản chất là liên kết:',
        options: ['Mạnh hơn rất nhiều', 'Yếu hơn rất nhiều', 'Bền tương đương', 'Bền hơn cả liên kết ion'],
        correct: 1,
        explanation: 'Liên kết Hydrogen yếu hơn liên kết cộng hóa trị hàng chục lần, nhưng mạnh hơn tương tác van der Waals.'
      },
      {
        level: 'Nhận biết',
        q: 'Tương tác van der Waals tồn tại ở:',
        options: [
          'Chỉ các phân tử có liên kết ion.',
          'Giữa tất cả các phân tử (kể cả phân tử không phân cực và nguyên tử khí hiếm).',
          'Chỉ trong phân tử nước.',
          'Chỉ trong kim loại.'
        ],
        correct: 1,
        explanation: 'Tương tác van der Waals xuất hiện do lưỡng cực tạm thời nên tồn tại giữa mọi nguyên tử/phân tử.'
      },
      {
        level: 'Nhận biết',
        q: 'Kí hiệu thường dùng để biểu diễn liên kết Hydrogen giữa hai phân tử là:',
        options: ['Một gạch liền (—)', 'Ba dấu chấm (...)', 'Hai gạch liền (=)', 'Mũi tên (→)'],
        correct: 1,
        explanation: 'Liên kết Hydrogen được biểu diễn bằng dấu ba chấm (...), ví dụ H-O-H···O-H₂.'
      },
      {
        level: 'Nhận biết',
        q: 'Ảnh hưởng nổi bật nhất của liên kết Hydrogen đến tính chất vật lí của chất là:',
        options: [
          'Làm giảm nhiệt độ sôi.',
          'Làm tăng nhiệt độ sôi và nhiệt độ nóng chảy.',
          'Làm chất không tan trong nước.',
          'Làm chất dẫn điện cực tốt.'
        ],
        correct: 1,
        explanation: 'Cần thêm năng lượng để phá vỡ các liên kết Hydrogen giữa các phân tử nên nhiệt độ sôi tăng cao.'
      },
      {
        level: 'Nhận biết',
        q: 'Khi khối lượng phân tử và số electron tăng lên, tương tác van der Waals giữa các phân tử sẽ:',
        options: ['Giảm dần', 'Tăng dần', 'Không đổi', 'Bằng 0'],
        correct: 1,
        explanation: 'Số electron càng nhiều, đám mây e càng dễ bị phân cực tạo lưỡng cực tạm thời ⇒ tương tác van der Waals tăng.'
      },
      {
        level: 'Thông hiểu',
        q: 'Vì sao ở điều kiện thường H₂O (M = 18) là chất lỏng (sôi ở 100°C), còn H₂S (M = 34) lại là chất khí (sôi ở -60°C)?',
        options: [
          'Vì H₂O có khối lượng phân tử lớn hơn.',
          'Vì giữa các phân tử H₂O có liên kết Hydrogen mạnh, còn H₂S hầu như không có.',
          'Vì H₂O là hợp chất ion.',
          'Vì H₂S có liên kết đôi.'
        ],
        correct: 1,
        explanation: 'Liên kết Hydrogen giữa các phân tử H₂O làm nhiệt độ sôi của nước cao bất thường so với H₂S.'
      },
      {
        level: 'Thông hiểu',
        q: 'Chất nào sau đây có nhiệt độ sôi CAO NHẤT trong các chất: HF, HCl, HBr, HI?',
        options: ['HF', 'HCl', 'HBr', 'HI'],
        correct: 0,
        explanation: 'Dù M nhỏ nhất nhưng HF tạo liên kết Hydrogen rất bền giữa các phân tử nên sôi ở 19,5°C (cao nhất dãy).'
      },
      {
        level: 'Thông hiểu',
        q: 'Giải thích vì sao nước đá nổi trên mặt nước lỏng:',
        options: [
          'Do tương tác van der Waals trong nước đá yếu hơn.',
          'Do trong nước đá các phân tử H₂O liên kết Hydrogen tạo cấu trúc tinh thể tứ diện rỗng (thể tích lớn, khối lượng riêng nhỏ hơn nước lỏng).',
          'Do nước đá bị phân hủy sinh ra khí O₂.',
          'Do liên kết O-H bị đứt khi đóng băng.'
        ],
        correct: 1,
        explanation: 'Cấu trúc tinh thể rỗng do liên kết Hydrogen làm nước đá có khối lượng riêng nhỏ hơn nước lỏng nên nổi.'
      }
    ]
  },
  {
    id: 'c3_n4',
    code: 'H3-04',
    clusterId: 'c3',
    clusterName: 'Cụm 3: Liên kết hóa học & Oxi hóa - khử',
    title: 'Phản ứng Oxi hóa - Khử',
    shortDesc: 'Xác định số oxi hóa, chất khử/chất oxi hóa & cân bằng bằng phương pháp thăng bằng electron',
    x: 1116,
    y: 418,
    prerequisites: ['c3_n3'],
    coreKnowledge: {
      formulas: [
        'Quy tắc số oxi hóa: Đơn chất = 0 ; Tổng số oxi hóa trong phân tử = 0 ; H thường +1 ; O thường -2',
        'Chất KHỬ: NHƯỜNG electron ⇒ số oxi hóa TĂNG (bị oxi hóa)',
        'Chất OXI HÓA: NHẬN electron ⇒ số oxi hóa GIẢM (bị khử)',
        'Nguyên tắc thăng bằng electron: Tổng số mol electron NHƯỜNG = Tổng số mol electron NHẬN'
      ],
      tips: 'Câu thần chú bất bại: "Khử cho - O nhận" và "Khử tăng - O giảm"!',
      traps: 'Hay nhầm giữa "Chất khử" với "Quá trình khử"! Chất khử thực hiện QUÁ TRÌNH OXI HÓA; còn Chất oxi hóa thực hiện QUÁ TRÌNH KHỬ.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Số oxi hóa của nguyên tố trong đơn chất (như O₂, Fe, Cl₂) luôn bằng:',
        options: ['+1', '-1', '0', '+2'],
        correct: 2,
        explanation: 'Quy tắc 1: Trong mọi đơn chất, số oxi hóa của nguyên tố bằng 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Chất khử là chất có tính chất nào sau đây trong phản ứng oxi hóa - khử?',
        options: [
          'Nhường electron, số oxi hóa tăng.',
          'Nhận electron, số oxi hóa giảm.',
          'Nhường electron, số oxi hóa giảm.',
          'Không thay đổi số oxi hóa.'
        ],
        correct: 0,
        explanation: '"Khử cho - O nhận, Khử tăng - O giảm": chất khử nhường e và tăng số oxi hóa.'
      },
      {
        level: 'Nhận biết',
        q: 'Dấu hiệu nhận biết một phản ứng oxi hóa - khử là:',
        options: [
          'Có kết tủa tạo thành.',
          'Có sự thay đổi số oxi hóa của ít nhất một nguyên tố.',
          'Có khí thoát ra.',
          'Luôn cần đun nóng.'
        ],
        correct: 1,
        explanation: 'Phản ứng oxi hóa - khử là phản ứng có sự chuyển electron ⇒ có sự thay đổi số oxi hóa.'
      },
      {
        level: 'Nhận biết',
        q: 'Số oxi hóa của lưu huỳnh (S) trong phân tử H₂SO₄ là:',
        options: ['+2', '+4', '+6', '-2'],
        correct: 2,
        explanation: '2(+1) + x + 4(-2) = 0 ⇒ x = +6.'
      },
      {
        level: 'Nhận biết',
        q: 'Số oxi hóa của nitrogen (N) trong phân tử NH₃ là:',
        options: ['+3', '-3', '+5', '0'],
        correct: 1,
        explanation: 'x + 3(+1) = 0 ⇒ x = -3.'
      },
      {
        level: 'Nhận biết',
        q: 'Quá trình Fe²⁺ → Fe³⁺ + 1e được gọi là:',
        options: ['Quá trình khử', 'Quá trình oxi hóa', 'Quá trình trung hòa', 'Quá trình điện li'],
        correct: 1,
        explanation: 'Số oxi hóa tăng (nhường electron) là quá trình oxi hóa.'
      },
      {
        level: 'Nhận biết',
        q: 'Phản ứng nào sau đây KHÔNG phải là phản ứng oxi hóa - khử?',
        options: [
          '2Na + Cl₂ → 2NaCl',
          'Zn + 2HCl → ZnCl₂ + H₂',
          'CaCO₃ → CaO + CO₂',
          '2H₂ + O₂ → 2H₂O'
        ],
        correct: 2,
        explanation: 'Trong CaCO₃ → CaO + CO₂, số oxi hóa của Ca (+2), C (+4), O (-2) đều không thay đổi.'
      },
      {
        level: 'Thông hiểu',
        q: 'Số oxi hóa của Mn trong ion MnO₄⁻ là:',
        options: ['+4', '+6', '+7', '+8'],
        correct: 2,
        explanation: 'x + 4(-2) = -1 ⇒ x = +7.'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong phản ứng: Fe + 2HCl → FeCl₂ + H₂, phát biểu nào sau đây ĐÚNG?',
        options: [
          'Fe là chất oxi hóa.',
          'HCl là chất khử.',
          'Fe là chất khử, HCl là chất oxi hóa.',
          'Không có chất khử.'
        ],
        correct: 2,
        explanation: 'Fe (0 → +2) nhường e là chất khử; H⁺ trong HCl (+1 → 0) nhận e là chất oxi hóa.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho phản ứng: aCu + bHNO₃ → cCu(NO₃)₂ + dNO + eH₂O. Tổng các hệ số nguyên tối giản (a + b) của chất tham gia là:',
        options: ['8', '11', '10', '9'],
        correct: 1,
        explanation: 'Phương trình cân bằng: 3Cu + 8HNO₃ → 3Cu(NO₃)₂ + 2NO + 4H₂O ⇒ a + b = 3 + 8 = 11.'
      }
    ]
  },

  // --------------------------------------------------------------------------
  // CỤM 4: NĂNG LƯỢNG, TỐC ĐỘ & NHÓM HALOGEN
  // --------------------------------------------------------------------------
  {
    id: 'c4_n1',
    code: 'H4-01',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Tốc độ & Nhóm Halogen',
    title: 'Biến thiên Enthalpy của phản ứng',
    shortDesc: 'Phản ứng tỏa nhiệt/thu nhiệt, Δ_rH°_298, tính enthalpy theo Δ_fH° & năng lượng liên kết E_b',
    x: 72,
    y: 714,
    prerequisites: ['c1_n1'],
    coreKnowledge: {
      formulas: [
        'Phản ứng TỎA NHIỆT: Δ_rH°_298 < 0 (giải phóng nhiệt ra môi trường)',
        'Phản ứng THU NHIỆT: Δ_rH°_298 > 0 (hấp thụ nhiệt từ môi trường)',
        'Tính theo enthalpy tạo thành chuẩn: Δ_rH° = ∑Δ_fH°(sản phẩm) - ∑Δ_fH°(chất đầu)',
        'Tính theo năng lượng liên kết: Δ_rH° = ∑E_b(chất đầu) - ∑E_b(sản phẩm)'
      ],
      tips: 'Mẹo cực dễ tránh nhầm dấu: Tạo thành (Δ_fH) lấy SAU trừ TRƯỚC; Năng lượng liên kết (E_b) lấy TRƯỚC trừ SAU!',
      traps: 'Hay nhầm dấu giữa hai công thức tính Δ_rH° (đảo ngược chất đầu và sản phẩm), hoặc quên rằng Δ_fH°_298 của đơn chất bền nhất bằng 0.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Phản ứng tỏa nhiệt là phản ứng có biến thiên enthalpy chuẩn (Δ_rH°_298):',
        options: ['Δ_rH°_298 > 0', 'Δ_rH°_298 < 0', 'Δ_rH°_298 = 0', 'Không xác định dấu'],
        correct: 1,
        explanation: 'Phản ứng tỏa nhiệt giải phóng năng lượng nên enthalpy hệ giảm ⇒ Δ_rH°_298 < 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Điều kiện chuẩn đối với chất khí trong nhiệt hóa học (GDPT 2018) là:',
        options: ['Áp suất 1 bar, nhiệt độ 25°C (298 K)', 'Áp suất 1 atm, 0°C', 'Áp suất 2 bar, 25°C', 'Áp suất 1 bar, 100°C'],
        correct: 0,
        explanation: 'Điều kiện chuẩn quốc tế hiện hành: áp suất 1 bar, nồng độ 1 mol/L (chất tan), nhiệt độ thường chọn 298 K (25°C).'
      },
      {
        level: 'Nhận biết',
        q: 'Enthalpy tạo thành chuẩn (Δ_fH°_298) của mọi đơn chất ở dạng bền nhất (như O₂(g), H₂(g), Fe(s)) bằng:',
        options: ['1 kJ/mol', '0 kJ/mol', '-100 kJ/mol', '+298 kJ/mol'],
        correct: 1,
        explanation: 'Theo quy ước, Δ_fH°_298 của đơn chất ở trạng thái bền nhất bằng 0.'
      },
      {
        level: 'Nhận biết',
        q: 'Quá trình nào sau đây là quá trình TỎA NHIỆT?',
        options: [
          'Nung đá vôi CaCO₃ để sản xuất vôi sống.',
          'Đốt cháy khí methane (CH₄) trong bếp gas.',
          'Nước đá tan chảy.',
          'Quang hợp của cây xanh.'
        ],
        correct: 1,
        explanation: 'Mọi phản ứng đốt cháy nhiên liệu đều tỏa nhiệt mạnh (Δ_rH < 0).'
      },
      {
        level: 'Nhận biết',
        q: 'Đơn vị thường dùng của biến thiên enthalpy phản ứng là:',
        options: ['kJ hoặc kJ/mol', 'mol/L', 'g/mol', 'bar'],
        correct: 0,
        explanation: 'Biến thiên enthalpy đo năng lượng nhiệt nên dùng kJ (hoặc kJ/mol).'
      },
      {
        level: 'Nhận biết',
        q: 'Công thức tính biến thiên enthalpy phản ứng từ enthalpy tạo thành chuẩn là:',
        options: [
          'Δ_rH° = ∑Δ_fH°(chất đầu) - ∑Δ_fH°(sản phẩm)',
          'Δ_rH° = ∑Δ_fH°(sản phẩm) - ∑Δ_fH°(chất đầu)',
          'Δ_rH° = ∑Δ_fH°(sản phẩm) + ∑Δ_fH°(chất đầu)',
          'Δ_rH° = ∑E_b(sản phẩm) - ∑E_b(chất đầu)'
        ],
        correct: 1,
        explanation: 'Theo Δ_fH°: lấy tổng sản phẩm trừ tổng chất đầu (nhân kèm hệ số tỉ lượng).'
      },
      {
        level: 'Nhận biết',
        q: 'Cho phương trình nhiệt hóa học: CaCO₃(s) → CaO(s) + CO₂(g), Δ_rH°_298 = +179,2 kJ. Đây là phản ứng:',
        options: ['Tỏa nhiệt', 'Thu nhiệt', 'Không trao đổi nhiệt', 'Tự xảy ra ở nhiệt độ thường'],
        correct: 1,
        explanation: 'Vì Δ_rH°_298 = +179,2 kJ > 0 nên là phản ứng thu nhiệt.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho phản ứng: 2H₂(g) + O₂(g) → 2H₂O(l). Biết Δ_fH°_298 của H₂O(l) = -285,8 kJ/mol. Biến thiên enthalpy của phản ứng là:',
        options: ['-285,8 kJ', '-571,6 kJ', '+571,6 kJ', '+285,8 kJ'],
        correct: 1,
        explanation: 'Δ_rH° = 2·(-285,8) - [2·0 + 1·0] = -571,6 kJ (chú ý nhân hệ số 2 của H₂O!).'
      },
      {
        level: 'Thông hiểu',
        q: 'Tính Δ_rH° của phản ứng H₂(g) + Cl₂(g) → 2HCl(g), biết năng lượng liên kết: E(H-H) = 436; E(Cl-Cl) = 243; E(H-Cl) = 432 kJ/mol:',
        options: ['-185 kJ', '+185 kJ', '-247 kJ', '+247 kJ'],
        correct: 0,
        explanation: 'Δ_rH° = ∑E_b(đầu) - ∑E_b(sp) = (436 + 243) - 2·432 = 679 - 864 = -185 kJ.'
      },
      {
        level: 'Thông hiểu',
        q: 'Phản ứng tỏa nhiệt thường có xu hướng diễn ra thuận lợi hơn phản ứng thu nhiệt vì:',
        options: [
          'Sản phẩm có mức năng lượng thấp hơn (bền vững hơn) so với chất tham gia.',
          'Sản phẩm có mức năng lượng cao hơn chất tham gia.',
          'Không cần năng lượng hoạt hóa.',
          'Luôn xảy ra tức thời.'
        ],
        correct: 0,
        explanation: 'Hệ luôn có xu hướng chuyển về trạng thái có năng lượng thấp hơn, bền vững hơn.'
      }
    ]
  },
  {
    id: 'c4_n2',
    code: 'H4-02',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Tốc độ & Nhóm Halogen',
    title: 'Tốc độ phản ứng hóa học',
    shortDesc: 'Tốc độ trung bình, định luật tác dụng khối lượng, quy tắc Van\'t Hoff & 5 yếu tố ảnh hưởng',
    x: 420,
    y: 714,
    prerequisites: ['c4_n1'],
    coreKnowledge: {
      formulas: [
        'Tốc độ trung bình (aA + bB → cC + dD): v̄ = -(1/a)(ΔC_A/Δt) = +(1/c)(ΔC_C/Δt)',
        'Định luật tác dụng khối lượng (pư đơn giản): v = k · C_A^a · C_B^b',
        'Quy tắc Van\'t Hoff: v₂ / v₁ = γ^((T₂ - T₁) / 10)',
        '5 yếu tố làm thay đổi tốc độ: Nồng độ, Nhiệt độ, Áp suất (chất khí), Diện tích bề mặt (chất rắn), Chất xúc tác'
      ],
      tips: 'Hằng số tốc độ k CHỈ phụ thuộc vào bản chất phản ứng và nhiệt độ (KHÔNG phụ thuộc vào nồng độ các chất)!',
      traps: 'Hay quên rằng tăng áp suất chỉ làm tăng tốc độ phản ứng có CHẤT KHÍ tham gia; và chất xúc tác KHÔNG bị tiêu hao sau phản ứng.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Tốc độ phản ứng hóa học là độ biến thiên của đại lượng nào trong một đơn vị thời gian?',
        options: ['Khối lượng riêng', 'Nồng độ của chất phản ứng hoặc sản phẩm', 'Nhiệt độ môi trường', 'Số hiệu nguyên tử'],
        correct: 1,
        explanation: 'Tốc độ phản ứng đo độ biến thiên nồng độ chất tham gia hoặc sản phẩm trong 1 đơn vị thời gian.'
      },
      {
        level: 'Nhận biết',
        q: 'Yếu tố nào sau đây KHÔNG làm tăng tốc độ phản ứng hóa học?',
        options: [
          'Tăng nồng độ chất tham gia.',
          'Tăng nhiệt độ.',
          'Thêm chất xúc tác thích hợp.',
          'Giảm diện tích tiếp xúc của chất rắn.'
        ],
        correct: 3,
        explanation: 'Giảm diện tích tiếp xúc làm giảm số va chạm hiệu quả ⇒ tốc độ phản ứng giảm.'
      },
      {
        level: 'Nhận biết',
        q: 'Chất xúc tác là chất làm tăng tốc độ phản ứng nhưng:',
        options: [
          'Bị tiêu hao hoàn toàn sau phản ứng.',
          'Không bị tiêu hao sau phản ứng (còn nguyên về lượng và chất).',
          'Làm tăng khối lượng sản phẩm cực đại.',
          'Chỉ dùng được cho chất khí.'
        ],
        correct: 1,
        explanation: 'Chất xúc tác hạ năng lượng hoạt hóa để tăng tốc độ phản ứng và được hoàn nguyên sau phản ứng.'
      },
      {
        level: 'Nhận biết',
        q: 'Yếu tố áp suất chỉ ảnh hưởng rõ rệt đến tốc độ của phản ứng có sự tham gia của:',
        options: ['Chất rắn', 'Chất lỏng', 'Chất khí', 'Dung dịch muối'],
        correct: 2,
        explanation: 'Tăng áp suất làm tăng nồng độ các chất khí ⇒ tăng tốc độ phản ứng có chất khí.'
      },
      {
        level: 'Nhận biết',
        q: 'Trong biểu thức định luật tác dụng khối lượng v = k·C_A^a·C_B^b, hằng số tốc độ k phụ thuộc vào:',
        options: ['Nồng độ chất A', 'Nồng độ chất B', 'Bản chất phản ứng và nhiệt độ', 'Thể tích bình chứa'],
        correct: 2,
        explanation: 'Hằng số k đặc trưng cho từng phản ứng và chỉ phụ thuộc nhiệt độ (và xúc tác).'
      },
      {
        level: 'Nhận biết',
        q: 'Biện pháp "chẻ nhỏ củi trước khi nhóm bếp" là ứng dụng của yếu tố nào làm tăng tốc độ phản ứng?',
        options: ['Áp suất', 'Diện tích bề mặt tiếp xúc', 'Chất xúc tác', 'Nồng độ'],
        correct: 1,
        explanation: 'Chẻ nhỏ củi làm tăng diện tích tiếp xúc giữa gỗ (rắn) và khí oxygen.'
      },
      {
        level: 'Nhận biết',
        q: 'Việc bảo quản thực phẩm trong tủ lạnh nhằm mục đích:',
        options: [
          'Tăng nồng độ oxygen.',
          'Hạ nhiệt độ để làm chậm tốc độ các phản ứng phân hủy thực phẩm.',
          'Tăng diện tích tiếp xúc.',
          'Bổ sung chất xúc tác.'
        ],
        correct: 1,
        explanation: 'Hạ nhiệt độ làm giảm tốc độ phản ứng oxi hóa và phân hủy thực phẩm.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho phản ứng đơn giản: 2NO(g) + O₂(g) → 2NO₂(g) có v = k·[NO]²·[O₂]. Nếu tăng nồng độ NO lên 2 lần và giữ nguyên [O₂] thì tốc độ phản ứng:',
        options: ['Tăng 2 lần', 'Tăng 4 lần', 'Tăng 8 lần', 'Không đổi'],
        correct: 1,
        explanation: 'Vì bậc theo NO là 2 nên khi [NO] tăng 2 lần ⇒ v tăng 2² = 4 lần.'
      },
      {
        level: 'Thông hiểu',
        q: 'Một phản ứng có hệ số nhiệt độ Van\'t Hoff γ = 2. Khi tăng nhiệt độ từ 20°C lên 50°C thì tốc độ phản ứng tăng bao nhiêu lần?',
        options: ['6 lần', '8 lần', '4 lần', '16 lần'],
        correct: 1,
        explanation: 'v₂/v₁ = γ^((50 - 20)/10) = 2³ = 8 lần.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho phản ứng A → 2B. Trong 20 giây, nồng độ chất A giảm từ 0,5 M xuống 0,3 M. Tốc độ trung bình của phản ứng tính theo A là:',
        options: ['0,01 M/s', '0,02 M/s', '0,005 M/s', '0,2 M/s'],
        correct: 0,
        explanation: 'v̄ = -ΔC_A / Δt = -(0,3 - 0,5) / 20 = 0,2 / 20 = 0,01 M/s.'
      }
    ]
  },
  {
    id: 'c4_n3',
    code: 'H4-03',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Tốc độ & Nhóm Halogen',
    title: 'Đơn chất nhóm Halogen (VIIA)',
    shortDesc: 'F₂, Cl₂, Br₂, I₂; xu hướng tính oxi hóa giảm dần & các phản ứng đặc trưng',
    x: 768,
    y: 714,
    prerequisites: ['c4_n2'],
    coreKnowledge: {
      formulas: [
        'Cấu hình lớp ngoài cùng: ns²np⁵ (7e) ⇒ tính chất đặc trưng là TÍNH OXI HÓA MẠNH',
        'Tính oxi hóa giảm dần: F₂ > Cl₂ > Br₂ > I₂ (Halogen mạnh đẩy được halogen yếu hơn ra khỏi muối, trừ F₂ tác dụng với nước)',
        'Phản ứng với nước: Cl₂ + H₂O ⇌ HCl + HClO (nước chlorine có tính tẩy màu nhờ HClO)',
        'Phản ứng với kiềm: Cl₂ + 2NaOH → NaCl + NaClO + H₂O (nước Javel)'
      ],
      tips: 'Trạng thái ở điều kiện thường: F₂ (khí lục nhạt), Cl₂ (khí vàng lục), Br₂ (lỏng nâu đỏ), I₂ (rắn tím đen, thăng hoa).',
      traps: 'Rất hay mắc bẫy cho rằng F₂ đẩy được Cl₂ ra khỏi dung dịch NaCl! Thực chất F₂ phản ứng mãnh liệt với NƯỚC trước (2F₂ + 2H₂O → 4HF + O₂).'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Cấu hình electron lớp ngoài cùng của các nguyên tử nguyên tố nhóm Halogen (VIIA) là:',
        options: ['ns²np³', 'ns²np⁴', 'ns²np⁵', 'ns²np⁶'],
        correct: 2,
        explanation: 'Các nguyên tố nhóm VIIA đều có 7e lớp ngoài cùng dạng ns²np⁵.'
      },
      {
        level: 'Nhận biết',
        q: 'Ở điều kiện thường, đơn chất halogen nào tồn tại ở thể lỏng, màu nâu đỏ?',
        options: ['F₂', 'Cl₂', 'Br₂', 'I₂'],
        correct: 2,
        explanation: 'Bromine (Br₂) là phi kim duy nhất ở thể lỏng (màu nâu đỏ) ở điều kiện thường.'
      },
      {
        level: 'Nhận biết',
        q: 'Tính chất hóa học đặc trưng nhất của các đơn chất halogen là:',
        options: ['Tính khử mạnh', 'Tính oxi hóa mạnh', 'Tính axit mạnh', 'Tính bazơ mạnh'],
        correct: 1,
        explanation: 'Có 7e lớp ngoài cùng nên rất dễ nhận thêm 1e ⇒ tính oxi hóa mạnh.'
      },
      {
        level: 'Nhận biết',
        q: 'Từ F₂ đến I₂, tính oxi hóa của các đơn chất halogen biến đổi như thế nào?',
        options: ['Tăng dần', 'Giảm dần', 'Không đổi', 'Tăng rồi giảm'],
        correct: 1,
        explanation: 'Bán kính tăng, độ âm điện giảm nên tính oxi hóa giảm dần: F₂ > Cl₂ > Br₂ > I₂.'
      },
      {
        level: 'Nhận biết',
        q: 'Nguyên tố halogen nào chỉ có số oxi hóa -1 trong mọi hợp chất (không có số oxi hóa dương)?',
        options: ['Fluorine (F)', 'Chlorine (Cl)', 'Bromine (Br)', 'Iodine (I)'],
        correct: 0,
        explanation: 'F có độ âm điện lớn nhất bảng tuần hoàn nên trong mọi hợp chất chỉ mang số oxi hóa -1.'
      },
      {
        level: 'Nhận biết',
        q: 'Sục khí Cl₂ vào dung dịch NaOH ở nhiệt độ thường thu được nước Javel có thành phần chính là:',
        options: ['NaCl và NaClO₃', 'NaCl và NaClO', 'NaClO và HCl', 'NaCl và H₂O₂'],
        correct: 1,
        explanation: 'Cl₂ + 2NaOH → NaCl + NaClO + H₂O (dung dịch hỗn hợp NaCl và NaClO là nước Javel).'
      },
      {
        level: 'Nhận biết',
        q: 'Để nhận biết đơn chất iodine (I₂), người ta thường dùng thuốc thử đặc trưng nào?',
        options: ['Quỳ tím', 'Hồ tinh bột (chuyển màu xanh tím)', 'Dung dịch NaCl', 'Nước vôi trong'],
        correct: 1,
        explanation: 'I₂ gặp hồ tinh bột tạo phức màu xanh tím đặc trưng.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho khí Cl₂ tác dụng với kim loại Fe nung nóng thu được muối sắt nào?',
        options: ['FeCl₂', 'FeCl₃', 'Hỗn hợp FeCl₂ và FeCl₃', 'Không phản ứng'],
        correct: 1,
        explanation: 'Cl₂ là chất oxi hóa mạnh nên oxi hóa Fe lên mức oxi hóa cao nhất +3: 2Fe + 3Cl₂ → 2FeCl₃.'
      },
      {
        level: 'Thông hiểu',
        q: 'Trong phản ứng Cl₂ + H₂O ⇌ HCl + HClO, vai trò của Cl₂ là:',
        options: [
          'Chỉ là chất oxi hóa.',
          'Chỉ là chất khử.',
          'Vừa là chất oxi hóa, vừa là chất khử.',
          'Không phải phản ứng oxi hóa - khử.'
        ],
        correct: 2,
        explanation: 'Cl từ 0 giảm xuống -1 (HCl) và tăng lên +1 (HClO) ⇒ tự oxi hóa - khử.'
      },
      {
        level: 'Thông hiểu',
        q: 'Phản ứng nào sau đây KHÔNG xảy ra trong dung dịch nước?',
        options: [
          'Cl₂ + 2NaBr → 2NaCl + Br₂',
          'Br₂ + 2NaI → 2NaBr + I₂',
          'F₂ + 2NaCl → 2NaF + Cl₂',
          'Cl₂ + 2KI → 2KCl + I₂'
        ],
        correct: 2,
        explanation: 'Bẫy kinh điển! F₂ phản ứng ngay với H₂O trong dung dịch giải phóng O₂ chứ không đẩy được Cl₂ ra khỏi dung dịch NaCl.'
      }
    ]
  },
  {
    id: 'c4_n4',
    code: 'H4-04',
    clusterId: 'c4',
    clusterName: 'Cụm 4: Năng lượng, Tốc độ & Nhóm Halogen',
    title: 'Hydrogen halide & Muối Halide',
    shortDesc: 'HF, HCl, HBr, HI; tính axit & tính khử tăng dần; nhận biết ion halide bằng AgNO₃',
    x: 1116,
    y: 714,
    prerequisites: ['c4_n3', 'c4_n1'],
    coreKnowledge: {
      formulas: [
        'Tính AXIT tăng dần: HF (yếu) < HCl < HBr < HI (rất mạnh)',
        'Tính KHỬ của ion halide tăng dần: F⁻ < Cl⁻ < Br⁻ < I⁻',
        'Nhận biết bằng dung dịch AgNO₃: AgF (tan, không kết tủa) | AgCl (trắng) | AgBr (vàng nhạt) | AgI (vàng đậm)',
        'Tính chất riêng của HF: ăn mòn thủy tinh (SiO₂ + 4HF → SiF₄↑ + 2H₂O)'
      ],
      tips: 'Mẹo nhớ màu kết tủa bạc halide tăng độ đậm từ trên xuống: AgF (không tủa) → AgCl (Trắng) → AgBr (Vàng nhạt) → AgI (Vàng đậm)!',
      traps: 'Rất hay nghĩ HF là axit mạnh nhất vì F có độ âm điện lớn nhất! Thực chất liên kết H-F quá bền (và có liên kết H) nên khó phân li H⁺ ⇒ HF là axit YẾU.'
    },
    quiz: [
      {
        level: 'Nhận biết',
        q: 'Trong các dung dịch hydrohalic acid sau, axit nào là AXIT YẾU?',
        options: ['HF', 'HCl', 'HBr', 'HI'],
        correct: 0,
        explanation: 'HF là axit yếu; HCl, HBr, HI đều là các axit mạnh.'
      },
      {
        level: 'Nhận biết',
        q: 'Thuốc thử dùng để phân biệt các dung dịch muối NaF, NaCl, NaBr, NaI là:',
        options: ['Quỳ tím', 'Dung dịch AgNO₃', 'Dung dịch NaOH', 'Dung dịch HCl'],
        correct: 1,
        explanation: 'AgNO₃ cho các hiện tượng khác nhau rõ rệt: không tủa (F⁻), trắng (Cl⁻), vàng nhạt (Br⁻), vàng đậm (I⁻).'
      },
      {
        level: 'Nhận biết',
        q: 'Kết tủa AgCl có màu gì?',
        options: ['Màu trắng', 'Màu vàng nhạt', 'Màu vàng đậm', 'Màu nâu đỏ'],
        correct: 0,
        explanation: 'AgCl là kết tủa màu trắng.'
      },
      {
        level: 'Nhận biết',
        q: 'Dung dịch axit nào sau đây có khả năng ăn mòn thủy tinh nên phải đựng trong chai nhựa?',
        options: ['HCl', 'HBr', 'HF', 'HI'],
        correct: 2,
        explanation: 'HF hòa tan SiO₂ trong thủy tinh: SiO₂ + 4HF → SiF₄ + 2H₂O.'
      },
      {
        level: 'Nhận biết',
        q: 'Chiều TĂNG DẦN tính axit của các dung dịch hydrohalic acid là:',
        options: [
          'HI < HBr < HCl < HF',
          'HF < HCl < HBr < HI',
          'HCl < HBr < HI < HF',
          'HF < HI < HBr < HCl'
        ],
        correct: 1,
        explanation: 'Độ bền liên kết H-X giảm dần từ HF đến HI nên khả năng phân li H⁺ (tính axit) tăng dần: HF < HCl < HBr < HI.'
      },
      {
        level: 'Nhận biết',
        q: 'Kết tủa AgI có màu gì?',
        options: ['Màu trắng', 'Màu vàng nhạt', 'Màu vàng đậm', 'Màu đen'],
        correct: 2,
        explanation: 'AgI là kết tủa màu vàng đậm.'
      },
      {
        level: 'Nhận biết',
        q: 'Khi nhỏ dung dịch AgNO₃ vào dung dịch NaF thì hiện tượng quan sát được là:',
        options: ['Kết tủa trắng', 'Kết tủa vàng nhạt', 'Không có kết tủa', 'Sủi bọt khí'],
        correct: 2,
        explanation: 'AgF là muối tan tốt trong nước nên không tạo kết tủa.'
      },
      {
        level: 'Thông hiểu',
        q: 'Vì sao KHÔNG thể điều chế HBr và HI bằng phản ứng giữa NaBr/NaI rắn với H₂SO₄ đặc (như cách điều chế HCl)?',
        options: [
          'Vì NaBr và NaI không phản ứng với H₂SO₄.',
          'Vì HBr và HI có tính khử mạnh, bị H₂SO₄ đặc oxi hóa tiếp thành Br₂ và I₂.',
          'Vì HBr và HI không tan trong nước.',
          'Vì phản ứng nổ quá mạnh.'
        ],
        correct: 1,
        explanation: 'Tính khử tăng mạnh từ Cl⁻ đến I⁻ nên Br⁻, I⁻ khử H₂SO₄ đặc tạo Br₂/SO₂ hoặc I₂/H₂S.'
      },
      {
        level: 'Thông hiểu',
        q: 'Cho HCl tác dụng với chất nào sau đây để điều chế khí Cl₂ trong phòng thí nghiệm?',
        options: ['Zn', 'CaCO₃', 'MnO₂ (đun nóng)', 'NaOH'],
        correct: 2,
        explanation: 'MnO₂ + 4HCl (đặc) → MnCl₂ + Cl₂↑ + 2H₂O (HCl đóng vai trò chất khử).'
      },
      {
        level: 'Thông hiểu',
        q: 'Dãy ion halide nào sau đây được sắp xếp theo chiều TĂNG DẦN tính khử?',
        options: ['I⁻ < Br⁻ < Cl⁻ < F⁻', 'F⁻ < Cl⁻ < Br⁻ < I⁻', 'Cl⁻ < F⁻ < Br⁻ < I⁻', 'Br⁻ < I⁻ < Cl⁻ < F⁻'],
        correct: 1,
        explanation: 'Tính oxi hóa đơn chất giảm dần (F₂ → I₂) nên tính khử của ion halide tương ứng tăng dần: F⁻ < Cl⁻ < Br⁻ < I⁻.'
      }
    ]
  }
];

// ============================================================================
// 3. CẤU HÌNH ĐA MÔN (SUBJECT REGISTRY), DEMO PROFILE & BACKTRACKING
// ============================================================================
function getInitialNodeStates(nodes) {
  const states = {};
  nodes.forEach((n) => {
    states[n.id] = n.prerequisites.length === 0 ? 'available' : 'fogged';
  });
  return states;
}

const SUBJECTS = {
  math10: {
    id: 'math10',
    shortLabel: 'Toán 10',
    subtitle: 'GDPT 2018 • 12 chuyên đề',
    storageKey: 'fog_of_knowledge_math10_m3_v1',
    clusters: CLUSTERS,
    nodes: MATH10_NODES,
    getDemoGapData: () => ({
      nodeStates: {
        c1_n1: 'mastered',
        c1_n2: 'mastered',
        c2_n1: 'fogged',
        c2_n2: 'fogged',
        c3_n1: 'mastered',
        c3_n2: 'gap',
        c3_n3: 'gap',
        c3_n4: 'fogged',
        c4_n1: 'mastered',
        c4_n2: 'available',
        c4_n3: 'fogged',
        c4_n4: 'fogged'
      },
      backtrackingEdges: [{ from: 'c3_n3', to: 'c3_n2' }],
      quizHistory: {
        c1_n1: { total: 9, nb: 7, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' },
        c1_n2: { total: 8, nb: 6, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' },
        c3_n1: { total: 9, nb: 6, th: 3, passed: true, timestamp: 'Hồ sơ mẫu' },
        c3_n2: { total: 5, nb: 4, th: 1, passed: false, timestamp: 'Hồ sơ mẫu' },
        c3_n3: { total: 4, nb: 3, th: 1, passed: false, timestamp: 'Hồ sơ mẫu' },
        c4_n1: { total: 8, nb: 6, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' }
      }
    }),
    demoFocusNodeId: 'c3_n3',
    demoToast: {
      type: 'danger',
      title: 'Phát hiện đứt gãy kiến thức nền tại [Hàm số bậc hai]!',
      message:
        'Hồ sơ mẫu Toán 10: Làm sai "Dấu của tam thức bậc hai" (4/10) ⇒ Truy ngược cảnh báo về "Hàm số bậc hai".',
      actionNodeId: 'c3_n2'
    }
  },
  physics10: {
    id: 'physics10',
    shortLabel: 'Vật lí 10',
    subtitle: 'GDPT 2018 • 12 chuyên đề',
    storageKey: 'fog_of_knowledge_physics10_m3_v1',
    clusters: PHYSICS10_CLUSTERS,
    nodes: PHYSICS10_NODES,
    getDemoGapData: () => ({
      nodeStates: {
        c1_n1: 'mastered',
        c1_n2: 'gap', // Động học (Gia tốc & Đồ thị) bị truy ngược từ Động lực học
        c2_n1: 'fogged',
        c2_n2: 'fogged',
        c3_n1: 'gap', // Động lực học (Ba định luật Newton) làm sai
        c3_n2: 'fogged',
        c3_n3: 'fogged',
        c3_n4: 'fogged',
        c4_n1: 'mastered',
        c4_n2: 'available',
        c4_n3: 'fogged',
        c4_n4: 'fogged'
      },
      backtrackingEdges: [{ from: 'c3_n1', to: 'c1_n2' }],
      quizHistory: {
        c1_n1: { total: 9, nb: 7, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' },
        c1_n2: { total: 5, nb: 4, th: 1, passed: false, timestamp: 'Hồ sơ mẫu' },
        c3_n1: { total: 4, nb: 3, th: 1, passed: false, timestamp: 'Hồ sơ mẫu' },
        c4_n1: { total: 8, nb: 6, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' }
      }
    }),
    demoFocusNodeId: 'c3_n1',
    demoToast: {
      type: 'danger',
      title: 'Phát hiện đứt gãy kiến thức nền tại [Đồ thị (d - t), (v - t) & Gia tốc]!',
      message:
        'Hồ sơ mẫu Vật lí 10: Làm sai Động lực học "Tổng hợp lực & Ba định luật Newton" (4/10) ⇒ Truy ngược về Động học.',
      actionNodeId: 'c1_n2'
    }
  },
  chemistry10: {
    id: 'chemistry10',
    shortLabel: 'Hóa học 10',
    subtitle: 'GDPT 2018 • 12 chuyên đề',
    storageKey: 'fog_of_knowledge_chemistry10_m3_v1',
    clusters: CHEMISTRY10_CLUSTERS,
    nodes: CHEMISTRY10_NODES,
    getDemoGapData: () => ({
      nodeStates: {
        c1_n1: 'mastered',
        c1_n2: 'gap', // Cấu hình electron bị truy ngược từ Liên kết hóa học
        c2_n1: 'fogged',
        c2_n2: 'fogged',
        c3_n1: 'gap', // Quy tắc Octet & Liên kết ion làm sai
        c3_n2: 'fogged',
        c3_n3: 'fogged',
        c3_n4: 'fogged',
        c4_n1: 'mastered',
        c4_n2: 'available',
        c4_n3: 'fogged',
        c4_n4: 'fogged'
      },
      backtrackingEdges: [{ from: 'c3_n1', to: 'c1_n2' }],
      quizHistory: {
        c1_n1: { total: 9, nb: 7, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' },
        c1_n2: { total: 5, nb: 4, th: 1, passed: false, timestamp: 'Hồ sơ mẫu' },
        c3_n1: { total: 4, nb: 3, th: 1, passed: false, timestamp: 'Hồ sơ mẫu' },
        c4_n1: { total: 8, nb: 6, th: 2, passed: true, timestamp: 'Hồ sơ mẫu' }
      }
    }),
    demoFocusNodeId: 'c3_n1',
    demoToast: {
      type: 'danger',
      title: 'Phát hiện đứt gãy kiến thức nền tại [Orbital nguyên tử & Cấu hình electron]!',
      message:
        'Hồ sơ mẫu Hóa học 10: Làm sai "Quy tắc Octet & Liên kết ion" (4/10) ⇒ Truy ngược về "Cấu hình electron".',
      actionNodeId: 'c1_n2'
    }
  }
};

const SUBJECT_LIST = [SUBJECTS.math10, SUBJECTS.physics10, SUBJECTS.chemistry10];

function getDefaultSubjectProgress(subject) {
  return {
    nodeStates: getInitialNodeStates(subject.nodes),
    backtrackingEdges: [],
    quizHistory: {}
  };
}

function getDefaultAllProgress() {
  return {
    math10: getDefaultSubjectProgress(SUBJECTS.math10),
    physics10: getDefaultSubjectProgress(SUBJECTS.physics10),
    chemistry10: getDefaultSubjectProgress(SUBJECTS.chemistry10)
  };
}

function loadAllProgressFromStorage() {
  const fallback = getDefaultAllProgress();
  if (typeof window === 'undefined') return fallback;
  const result = { ...fallback };
  Object.values(SUBJECTS).forEach((subj) => {
    try {
      const raw = window.localStorage.getItem(subj.storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && parsed.nodeStates) {
        result[subj.id] = {
          nodeStates: { ...getInitialNodeStates(subj.nodes), ...parsed.nodeStates },
          backtrackingEdges: Array.isArray(parsed.backtrackingEdges) ? parsed.backtrackingEdges : [],
          quizHistory: parsed.quizHistory && typeof parsed.quizHistory === 'object' ? parsed.quizHistory : {}
        };
      }
    } catch (err) {
      console.warn(`Không thể đọc dữ liệu cục bộ của ${subj.id}:`, err);
    }
  });
  return result;
}

function saveSubjectProgressToStorage(subjectId, subjectData) {
  if (typeof window === 'undefined' || !SUBJECTS[subjectId]) return;
  try {
    window.localStorage.setItem(SUBJECTS[subjectId].storageKey, JSON.stringify(subjectData));
  } catch (err) {
    console.warn(`Không thể lưu dữ liệu cục bộ của ${subjectId}:`, err);
  }
}

function countMastered(nodeStates) {
  return Object.values(nodeStates || {}).filter((s) => s === 'mastered').length;
}

function countGaps(nodeStates) {
  return Object.values(nodeStates || {}).filter((s) => s === 'gap').length;
}

/**
 * Thuật toán Truy ngược lỗ hổng (Dependency Backtracking) dùng chung cho mọi môn:
 */
function findBacktrackTarget(failedNodeId, currentStates, nodes) {
  const nodeMap = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const failedNode = nodeMap[failedNodeId];
  if (!failedNode || failedNode.prerequisites.length === 0) return null;

  const unmasteredDirect = failedNode.prerequisites.find(
    (pid) => currentStates[pid] !== 'mastered'
  );
  if (unmasteredDirect) {
    return {
      rootGapId: unmasteredDirect,
      edges: [{ from: failedNodeId, to: unmasteredDirect }]
    };
  }

  const firstPrereq = failedNode.prerequisites[0];
  return {
    rootGapId: firstPrereq,
    edges: [{ from: failedNodeId, to: firstPrereq }]
  };
}

function getBezierPath(fromNode, toNode, reverse = false) {
  const sameRow = Math.abs(fromNode.y - toNode.y) < 10;

  // Trường hợp 1: Cùng hàng & nhảy cóc qua các node ở giữa (vd: c4_n1 -> c4_n4)
  if (sameRow && toNode.x - fromNode.x > NODE_WIDTH + 140) {
    const x1 = fromNode.x + NODE_WIDTH / 2;
    const y1 = fromNode.y + NODE_HEIGHT;
    const x2 = toNode.x + NODE_WIDTH / 2;
    const y2 = toNode.y + NODE_HEIGHT;
    const dropY = Math.max(y1, y2) + 64;
    return !reverse
      ? `M ${x1} ${y1} C ${x1} ${dropY}, ${x2} ${dropY}, ${x2} ${y2}`
      : `M ${x2} ${y2} C ${x2} ${dropY}, ${x1} ${dropY}, ${x1} ${y1}`;
  }

  // Trường hợp 2: Cùng hàng & nằm kế tiếp nhau
  if (sameRow) {
    const x1 = fromNode.x + NODE_WIDTH;
    const y1 = fromNode.y + NODE_HEIGHT / 2;
    const x2 = toNode.x;
    const y2 = toNode.y + NODE_HEIGHT / 2;
    const cp = Math.max(36, Math.abs(x2 - x1) * 0.45);
    return !reverse
      ? `M ${x1} ${y1} C ${x1 + cp} ${y1}, ${x2 - cp} ${y2}, ${x2} ${y2}`
      : `M ${x2} ${y2} C ${x2 - cp} ${y2}, ${x1 + cp} ${y1}, ${x1} ${y1}`;
  }

  // Trường hợp 3: Khác hàng & nhảy vượt qua hàng ở giữa (vd: c1_n1 -> c4_n1)
  if (toNode.y - fromNode.y > 400) {
    const x1 = fromNode.x;
    const y1 = fromNode.y + NODE_HEIGHT / 2;
    const x2 = toNode.x;
    const y2 = toNode.y + NODE_HEIGHT / 2;
    const railX = Math.min(x1, x2) - 56;
    return !reverse
      ? `M ${x1} ${y1} C ${railX} ${y1}, ${railX} ${y2}, ${x2} ${y2}`
      : `M ${x2} ${y2} C ${railX} ${y2}, ${railX} ${y1}, ${x1} ${y1}`;
  }

  // Trường hợp 4: Đi từ hàng trên xuống hàng liền dưới (vd: c1_n2 -> c3_n1)
  const x1 = fromNode.x + NODE_WIDTH / 2;
  const y1 = fromNode.y + NODE_HEIGHT;
  const x2 = toNode.x + NODE_WIDTH / 2;
  const y2 = toNode.y;
  const midY = (y1 + y2) / 2;
  return !reverse
    ? `M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`
    : `M ${x2} ${y2} C ${x2} ${midY}, ${x1} ${midY}, ${x1} ${y1}`;
}

// ============================================================================
// 4. COMPONENT CHÍNH: APP (MATERIAL DESIGN 3 TONAL UI — ĐA MÔN LỚP 10 + FIREBASE)
// ============================================================================
export default function App() {
  // --- Theme Mode (Đọc từ localStorage, mặc định Tonal Light Mode) ---
  const [themeMode, setThemeMode] = useState(() => {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' || saved === 'light' ? saved : 'light';
    } catch {
      return 'light';
    }
  });

  // --- Môn học đang chọn ---
  const [activeSubjectId, setActiveSubjectId] = useState('math10');

  const currentSubject = SUBJECTS[activeSubjectId];
  const currentNodes = currentSubject.nodes;
  const currentClusters = currentSubject.clusters;
  const t = M3_PALETTE[themeMode];

  // --- Trạng thái Firebase Auth & Đồng bộ đám mây ---
  const [user, setUser] = useState(null);
  const [syncStatus, setSyncStatus] = useState(db && auth ? 'connecting' : 'offline');
  const [displayName, setDisplayName] = useState(() => {
    try {
      return window.localStorage.getItem(NAME_STORAGE_KEY) || 'Học sinh lớp 10';
    } catch {
      return 'Học sinh lớp 10';
    }
  });
  const [leaderboard, setLeaderboard] = useState([]);
  const [showCommunityModal, setShowCommunityModal] = useState(false);

  // --- Tiến độ độc lập của 3 môn (lưu tự động vào localStorage + đồng bộ Cloud Firestore nếu có) ---
  const [subjectsProgress, setSubjectsProgress] = useState(() => loadAllProgressFromStorage());
  const hasSyncedInitialLeaderboardRef = useRef(false);

  const currentProgress = subjectsProgress[activeSubjectId];
  const nodeStates = currentProgress.nodeStates;
  const backtrackingEdges = currentProgress.backtrackingEdges;
  const quizHistory = currentProgress.quizHistory;

  // 1) Xác thực Firebase trước khi thực hiện mọi truy vấn Firestore (RULE 3)
  useEffect(() => {
    if (!auth) {
      setSyncStatus('offline');
      return;
    }
    let mounted = true;

    const initAuth = async () => {
      try {
        const token = typeof __initial_auth_token !== 'undefined' ? __initial_auth_token : null;
        if (token) {
          await signInWithCustomToken(auth, token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error('Lỗi xác thực Firebase:', err);
        if (mounted) setSyncStatus('offline');
      }
    };

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (!mounted) return;
      if (firebaseUser) {
        setUser(firebaseUser);
        setDisplayName((prev) =>
          prev === 'Học sinh lớp 10'
            ? `Học sinh #${firebaseUser.uid.slice(0, 5).toUpperCase()}`
            : prev
        );
        setSyncStatus('synced');
      }
    });

    initAuth();
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  // 2) Lắng nghe tiến độ cá nhân từ Firestore (/artifacts/{appId}/users/{userId}/progress)
  useEffect(() => {
    if (!db || !user) return;
    const progressCol = collection(db, 'artifacts', appId, 'users', user.uid, 'progress');
    const unsubProgress = onSnapshot(
      progressCol,
      (snapshot) => {
        setSubjectsProgress((prev) => {
          const next = { ...prev };
          snapshot.forEach((docSnap) => {
            const sid = docSnap.id;
            if (SUBJECTS[sid]) {
              const data = docSnap.data();
              next[sid] = {
                nodeStates: data.nodeStates || getInitialNodeStates(SUBJECTS[sid].nodes),
                backtrackingEdges: Array.isArray(data.backtrackingEdges)
                  ? data.backtrackingEdges
                  : [],
                quizHistory: data.quizHistory || {}
              };
              saveSubjectProgressToStorage(sid, next[sid]);
            }
          });

          // Chỉ đăng ký/đồng bộ lên bảng xếp hạng SAU KHI đã tải xong tiến độ thật từ Firestore
          if (!hasSyncedInitialLeaderboardRef.current) {
            hasSyncedInitialLeaderboardRef.current = true;
            syncPublicLeaderboard(next, displayName);
          }

          return next;
        });
        setSyncStatus('synced');
      },
      (err) => {
        console.error('Lỗi đồng bộ tiến độ cá nhân:', err);
        setSyncStatus('offline');
      }
    );

    const settingsDoc = doc(db, 'artifacts', appId, 'users', user.uid, 'settings', 'preferences');
    const unsubSettings = onSnapshot(
      settingsDoc,
      (docSnap) => {
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.displayName) {
            setDisplayName(data.displayName);
            try {
              window.localStorage.setItem(NAME_STORAGE_KEY, data.displayName);
            } catch {}
          }
          if (data.themeMode === 'light' || data.themeMode === 'dark') {
            setThemeMode(data.themeMode);
            try {
              window.localStorage.setItem(THEME_STORAGE_KEY, data.themeMode);
            } catch {}
          }
        }
      },
      (err) => {
        console.error('Lỗi đồng bộ cài đặt:', err);
      }
    );

    return () => {
      unsubProgress();
      unsubSettings();
    };
  }, [user]);

  // 3) Lắng nghe Bảng xếp hạng cộng đồng (/artifacts/{appId}/public/data/leaderboard)
  useEffect(() => {
    if (!db || !user) return;
    const lbCol = collection(db, 'artifacts', appId, 'public', 'data', 'leaderboard');
    const unsubLb = onSnapshot(
      lbCol,
      (snapshot) => {
        const list = [];
        snapshot.forEach((docSnap) => {
          list.push({ id: docSnap.id, ...docSnap.data() });
        });
        // Sắp xếp trong bộ nhớ JS (không dùng orderBy của Firestore - RULE 2)
        list.sort((a, b) => {
          const diff = (b.totalMastered || 0) - (a.totalMastered || 0);
          if (diff !== 0) return diff;
          return (b.updatedAt || 0) - (a.updatedAt || 0);
        });
        setLeaderboard(list);
      },
      (err) => {
        console.error('Lỗi tải bảng xếp hạng cộng đồng:', err);
      }
    );

    return () => unsubLb();
  }, [user]);

  // Hàm ghi hồ sơ công khai lên bảng xếp hạng để mọi người cùng thấy
  const syncPublicLeaderboard = useCallback(
    async (allProgress, nameToSave) => {
      if (!db || !user) return;
      try {
        const mathM = countMastered(allProgress.math10?.nodeStates);
        const physM = countMastered(allProgress.physics10?.nodeStates);
        const chemM = countMastered(allProgress.chemistry10?.nodeStates);
        const totalGaps =
          countGaps(allProgress.math10?.nodeStates) +
          countGaps(allProgress.physics10?.nodeStates) +
          countGaps(allProgress.chemistry10?.nodeStates);

        const lbRef = doc(db, 'artifacts', appId, 'public', 'data', 'leaderboard', user.uid);
        await setDoc(
          lbRef,
          {
            uid: user.uid,
            displayName: nameToSave || displayName,
            math10Mastered: mathM,
            physics10Mastered: physM,
            chemistry10Mastered: chemM,
            totalMastered: mathM + physM + chemM,
            totalGaps,
            updatedAt: Date.now()
          },
          { merge: true }
        );
      } catch (err) {
        console.error('Lỗi cập nhật bảng xếp hạng:', err);
      }
    },
    [user, displayName]
  );

  const updateCurrentProgress = useCallback(
    (updater) => {
      setSubjectsProgress((prev) => {
        const nextSubjectData = updater(prev[activeSubjectId]);
        const nextAll = { ...prev, [activeSubjectId]: nextSubjectData };

        // Luôn lưu tiến độ vào localStorage để hoạt động bền vững kể cả khi offline
        saveSubjectProgressToStorage(activeSubjectId, nextSubjectData);

        if (db && user) {
          const progRef = doc(
            db,
            'artifacts',
            appId,
            'users',
            user.uid,
            'progress',
            activeSubjectId
          );
          setDoc(
            progRef,
            {
              nodeStates: nextSubjectData.nodeStates,
              backtrackingEdges: nextSubjectData.backtrackingEdges,
              quizHistory: nextSubjectData.quizHistory,
              updatedAt: Date.now()
            },
            { merge: true }
          ).catch((err) => console.error('Lỗi lưu tiến độ lên Firestore:', err));

          syncPublicLeaderboard(nextAll, displayName);
        }

        return nextAll;
      });
    },
    [activeSubjectId, user, displayName, syncPublicLeaderboard]
  );

  const handleToggleTheme = () => {
    setThemeMode((prev) => {
      const next = prev === 'light' ? 'dark' : 'light';
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, next);
      } catch {}
      if (db && user) {
        const settingsRef = doc(
          db,
          'artifacts',
          appId,
          'users',
          user.uid,
          'settings',
          'preferences'
        );
        setDoc(settingsRef, { themeMode: next }, { merge: true }).catch(() => {});
      }
      return next;
    });
  };

  const handleSaveDisplayName = async (newName) => {
    const trimmed = newName.trim();
    if (!trimmed) return;
    setDisplayName(trimmed);
    try {
      window.localStorage.setItem(NAME_STORAGE_KEY, trimmed);
    } catch {}
    if (db && user) {
      try {
        const settingsRef = doc(
          db,
          'artifacts',
          appId,
          'users',
          user.uid,
          'settings',
          'preferences'
        );
        await setDoc(settingsRef, { displayName: trimmed }, { merge: true });
        await syncPublicLeaderboard(subjectsProgress, trimmed);
        setToast({
          type: 'success',
          title: 'Đã cập nhật tên hiển thị!',
          message: `Hồ sơ cộng đồng của bạn hiện hiển thị là "${trimmed}".`
        });
      } catch (err) {
        console.error('Lỗi lưu tên hiển thị:', err);
      }
    } else {
      setToast({
        type: 'success',
        title: 'Đã lưu tên hiển thị cục bộ!',
        message: `Tên hồ sơ của bạn hiện là "${trimmed}".`
      });
    }
  };

  // --- UI State ---
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'gap' | 'recommended'
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [activeTab, setActiveTab] = useState('core'); // 'core' | 'quiz' | 'tree'
  const [bypassFogIds, setBypassFogIds] = useState({});
  const [toast, setToast] = useState(null);

  // --- Pan & Zoom State ---
  const containerRef = useRef(null);
  const [transform, setTransform] = useState({ x: 30, y: 76, scale: 0.78 });
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef({ x: 0, y: 0, tx: 0, ty: 0 });

  // Căn giữa toàn bộ bản đồ
  const fitView = useCallback(() => {
    if (!containerRef.current) return;
    const { width, height } = containerRef.current.getBoundingClientRect();
    if (width < 100 || height < 100) return;
    const scaleX = (width - 80) / CANVAS_WIDTH;
    const scaleY = (height - 150) / CANVAS_HEIGHT;
    const scale = Math.min(Math.max(Math.min(scaleX, scaleY), 0.45), 0.94);
    const x = (width - CANVAS_WIDTH * scale) / 2;
    const y = (height - CANVAS_HEIGHT * scale) / 2 + 28;
    setTransform({ x, y, scale });
  }, []);

  useEffect(() => {
    fitView();
    window.addEventListener('resize', fitView);
    return () => window.removeEventListener('resize', fitView);
  }, [fitView]);

  // Chuyển môn học mượt mà
  const handleSwitchSubject = (nextId) => {
    if (nextId === activeSubjectId) return;
    setActiveSubjectId(nextId);
    setSelectedNodeId(null);
    setFilterMode('all');
    setBypassFogIds({});
    setToast(null);
    fitView();
  };

  // Pan mượt tới 1 node
  const focusNode = useCallback(
    (nodeId) => {
      const node = currentNodes.find((n) => n.id === nodeId);
      if (!node || !containerRef.current) return;
      const { width, height } = containerRef.current.getBoundingClientRect();
      const targetScale = Math.max(transform.scale, 0.86);
      const visibleW = width > 1024 ? width - 560 : width;
      const x = visibleW / 2 - (node.x + NODE_WIDTH / 2) * targetScale;
      const y = height / 2 - (node.y + NODE_HEIGHT / 2) * targetScale;
      setTransform({ x, y, scale: targetScale });
    },
    [currentNodes, transform.scale]
  );

  // Pan handlers
  const handlePointerDown = (e) => {
    if (e.target.closest('[data-node-card="true"]')) return;
    setIsDragging(true);
    dragRef.current = { x: e.clientX, y: e.clientY, tx: transform.x, ty: transform.y };
  };

  const handlePointerMove = (e) => {
    if (!isDragging) return;
    setTransform((prev) => ({
      ...prev,
      x: dragRef.current.tx + (e.clientX - dragRef.current.x),
      y: dragRef.current.ty + (e.clientY - dragRef.current.y)
    }));
  };

  const handlePointerUp = () => setIsDragging(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onNativeWheel = (e) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      setTransform((prev) => {
        const nextScale = Math.min(Math.max(prev.scale * factor, 0.45), 1.6);
        const rect = el.getBoundingClientRect();
        const mx = e.clientX - rect.left;
        const my = e.clientY - rect.top;
        const ratio = nextScale / prev.scale;
        return {
          scale: nextScale,
          x: mx - (mx - prev.x) * ratio,
          y: my - (my - prev.y) * ratio
        };
      });
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, []);

  // Thống kê bản đồ
  // Thống kê bản đồ của môn hiện tại
  const stats = useMemo(() => {
    const total = currentNodes.length;
    const mastered = Object.values(nodeStates).filter((s) => s === 'mastered').length;
    const gaps = Object.values(nodeStates).filter((s) => s === 'gap').length;
    return { total, mastered, gaps, percent: Math.round((mastered / total) * 100) };
  }, [currentNodes.length, nodeStates]);

  // Danh sách cạnh phụ thuộc
  const edges = useMemo(() => {
    const map = Object.fromEntries(currentNodes.map((n) => [n.id, n]));
    const list = [];
    currentNodes.forEach((node) => {
      node.prerequisites.forEach((pid) => {
        if (map[pid]) {
          list.push({ id: `${pid}->${node.id}`, from: map[pid], to: node });
        }
      });
    });
    return list;
  }, [currentNodes]);

  // Xử lý khi học sinh nộp bài Test 10 câu
  const handleQuizSubmit = (nodeId, result) => {
    const { total, nb, th, passed } = result;
    const nowStr = new Date().toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit'
    });

    const currentNode = currentNodes.find((n) => n.id === nodeId);

    if (passed) {
      updateCurrentProgress((prev) => {
        const nextStates = { ...prev.nodeStates, [nodeId]: 'mastered' };
        currentNodes.forEach((n) => {
          if (nextStates[n.id] === 'fogged' && n.prerequisites.length > 0) {
            if (n.prerequisites.every((pid) => nextStates[pid] === 'mastered')) {
              nextStates[n.id] = 'available';
            }
          }
        });
        return {
          nodeStates: nextStates,
          backtrackingEdges: prev.backtrackingEdges.filter(
            (e) => e.from !== nodeId && e.to !== nodeId
          ),
          quizHistory: {
            ...prev.quizHistory,
            [nodeId]: { total, nb, th, passed, timestamp: nowStr }
          }
        };
      });

      setToast({
        type: 'success',
        title: 'Xua tan sương mù thành công!',
        message: `Bạn đã làm chủ "${currentNode?.title}" (${total}/10 câu đúng • Nhận biết ${nb}/7 • Thông hiểu ${th}/3).`
      });
    } else {
      const backtrack = findBacktrackTarget(nodeId, nodeStates, currentNodes);

      updateCurrentProgress((prev) => {
        const nextStates = { ...prev.nodeStates, [nodeId]: 'gap' };
        let nextEdges = prev.backtrackingEdges;
        if (backtrack) {
          nextStates[backtrack.rootGapId] = 'gap';
          const keys = new Set(prev.backtrackingEdges.map((e) => `${e.from}->${e.to}`));
          const added = backtrack.edges.filter((e) => !keys.has(`${e.from}->${e.to}`));
          nextEdges = [...prev.backtrackingEdges, ...added];
        }
        return {
          nodeStates: nextStates,
          backtrackingEdges: nextEdges,
          quizHistory: {
            ...prev.quizHistory,
            [nodeId]: { total, nb, th, passed, timestamp: nowStr }
          }
        };
      });

      if (backtrack) {
        const rootNode = currentNodes.find((n) => n.id === backtrack.rootGapId);
        setToast({
          type: 'danger',
          title: `Phát hiện đứt gãy kiến thức nền tại [${rootNode?.title}]!`,
          message:
            'Hãy củng cố phần Nhận biết/Thông hiểu tại đây trước khi tiếp tục chinh phục chuyên đề nâng cao.',
          actionNodeId: backtrack.rootGapId
        });
      } else {
        setToast({
          type: 'warning',
          title: 'Phát hiện lỗ hổng kiến thức!',
          message: `Bạn đạt ${total}/10 (Thông hiểu ${th}/3). Cần đạt ≥ 8/10 và ≥ 2/3 câu Thông hiểu để tan sương mù.`
        });
      }
    }
  };

  // Nút Demo: Reset toàn bộ sương mù của môn hiện tại
  const handleResetAll = () => {
    updateCurrentProgress(() => ({
      nodeStates: getInitialNodeStates(currentNodes),
      backtrackingEdges: [],
      quizHistory: {}
    }));
    setBypassFogIds({});
    setSelectedNodeId(null);
    setFilterMode('all');
    setToast({
      type: 'info',
      title: `Đã đặt lại sương mù môn ${currentSubject.shortLabel}`,
      message: `Bản đồ ${currentSubject.shortLabel} đã trở về trạng thái khám phá ban đầu.`
    });
    fitView();
  };

  // Nút Demo: Nạp hồ sơ mẫu đặc trưng của môn hiện tại
  const handleLoadDemoProfile = () => {
    const demo = currentSubject.getDemoGapData();
    updateCurrentProgress(() => demo);
    setBypassFogIds({});
    setFilterMode('all');
    setSelectedNodeId(currentSubject.demoFocusNodeId);
    setActiveTab('tree');
    setToast(currentSubject.demoToast);
  };

  const isHighlighted = (nodeId) => {
    const st = nodeStates[nodeId];
    if (filterMode === 'all') return true;
    if (filterMode === 'gap') return st === 'gap';
    if (filterMode === 'recommended') return st === 'gap' || st === 'available';
    return true;
  };

  const selectedNode = useMemo(
    () => currentNodes.find((n) => n.id === selectedNodeId) || null,
    [currentNodes, selectedNodeId]
  );

  useEffect(() => {
    if (!toast) return;
    const tmr = setTimeout(() => setToast(null), 8500);
    return () => clearTimeout(tmr);
  }, [toast]);

  return (
    <div
      style={{
        backgroundColor: t.surface,
        color: t.onSurface,
        fontFamily: "'Be Vietnam Pro', 'Plus Jakarta Sans', system-ui, sans-serif"
      }}
      className="relative w-screen h-screen overflow-hidden select-none transition-colors duration-300"
    >
      {/* Nhúng Google Fonts cho tiếng Việt hiện đại */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap');
        .m3-state-layer:not(.absolute):not(.fixed) {
          position: relative;
        }
        .m3-state-layer::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: inherit;
          background: currentColor;
          opacity: 0;
          transition: opacity 220ms cubic-bezier(0.2, 0, 0, 1);
          pointer-events: none;
        }
        .m3-state-layer:hover::after {
          opacity: 0.08;
        }
        .m3-state-layer:active::after {
          opacity: 0.12;
        }
      `}</style>

      {/* NỀN LƯỚI CHẤM TỌA ĐỘ SIÊU MẢNH */}
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage: `radial-gradient(${t.dotColor} 1.25px, transparent 1.25px)`,
          backgroundSize: '26px 26px'
        }}
      />

      {/* ================================================================== */}
      {/* FLOATING HEADER HUD DẠNG VIÊN THUỐC (MATERIAL DESIGN 3)           */}
      {/* ================================================================== */}
      <header className="fixed top-4 left-4 right-4 z-30 flex flex-wrap items-center justify-between gap-2.5 pointer-events-none">
        {/* Cụm Trái: Logo + Tiến độ (Pill) */}
        <div
          style={{
            backgroundColor: t.default,
            borderColor: t.outlineVariant
          }}
          className="pointer-events-auto flex items-center gap-3.5 pl-2.5 pr-4 py-1.5 rounded-full border transition-colors duration-300"
        >
          <div className="flex items-center gap-2.5">
            <div
              style={{
                backgroundColor: t.primary,
                color: t.onPrimary
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            >
              <Radar className="w-5 h-5" />
            </div>
            <div className="leading-tight">
              <h1 className="text-sm font-bold tracking-tight">
                {currentSubject.shortLabel} · FogOfKnowledge
              </h1>
              <p style={{ color: t.onSurfaceVariant }} className="text-[11px] font-medium">
                {currentSubject.subtitle}
              </p>
            </div>
          </div>

          <div
            style={{ backgroundColor: t.outlineVariant }}
            className="hidden xl:block w-px h-6 opacity-60"
          />

          {/* Thanh tiến độ dạng viên thuốc */}
          <div className="hidden xl:flex items-center gap-3 min-w-[175px]">
            <div className="flex-1">
              <div className="flex items-center justify-between text-[11px] mb-1">
                <span style={{ color: t.onSurfaceVariant }} className="font-medium">
                  Đã xua tan sương mù
                </span>
                <span style={{ color: t.masteredAccent }} className="font-bold">
                  {stats.percent}% ({stats.mastered}/{stats.total})
                </span>
              </div>
              <div
                style={{ backgroundColor: t.highest }}
                className="w-full h-2 rounded-full overflow-hidden"
              >
                <motion.div
                  style={{ backgroundColor: t.masteredAccent }}
                  className="h-full rounded-full"
                  initial={{ width: 0 }}
                  animate={{ width: `${stats.percent}%` }}
                  transition={{ duration: 0.45, ease: M3_EASE }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Cụm Giữa: Bộ chuyển đổi môn học (Subject Switcher) + Chip lọc */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {/* Subject Switcher Segmented Pill */}
          <div
            style={{
              backgroundColor: t.default,
              borderColor: t.outlineVariant
            }}
            className="flex items-center gap-1 p-1.5 rounded-full border transition-colors duration-300"
          >
            {SUBJECT_LIST.map((subj) => {
              const active = subj.id === activeSubjectId;
              return (
                <button
                  key={subj.id}
                  onClick={() => handleSwitchSubject(subj.id)}
                  style={{
                    backgroundColor: active ? t.primary : 'transparent',
                    color: active ? t.onPrimary : t.onSurfaceVariant
                  }}
                  className="m3-state-layer px-3.5 py-1.5 rounded-full text-xs font-bold transition-all duration-200 cursor-pointer"
                >
                  {subj.shortLabel}
                </button>
              );
            })}
          </div>

          {/* Chip lọc trạng thái */}
          <div
            style={{
              backgroundColor: t.default,
              borderColor: t.outlineVariant
            }}
            className="flex items-center gap-1 p-1.5 rounded-full border transition-colors duration-300"
          >
            {[
              { id: 'all', label: 'Tất cả' },
              { id: 'gap', label: `Lỗ hổng (${stats.gaps})` },
              { id: 'recommended', label: 'Đề xuất' }
            ].map((item) => {
              const active = filterMode === item.id;
              const isGapChip = item.id === 'gap';
              return (
                <button
                  key={item.id}
                  onClick={() => setFilterMode(item.id)}
                  style={{
                    backgroundColor: active
                      ? isGapChip
                        ? t.gapContainer
                        : t.primaryContainer
                      : 'transparent',
                    color: active
                      ? isGapChip
                        ? t.onGap
                        : t.onPrimaryContainer
                      : t.onSurfaceVariant
                  }}
                  className="m3-state-layer px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer"
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Cụm Phải: Cộng đồng Firebase + Chế độ Demo + Chuyển Sáng/Tối (Pill) */}
        <div
          style={{
            backgroundColor: t.default,
            borderColor: t.outlineVariant
          }}
          className="pointer-events-auto flex items-center gap-1.5 p-1.5 rounded-full border transition-colors duration-300"
        >
          <button
            onClick={() => setShowCommunityModal(true)}
            style={{
              backgroundColor: t.primaryContainer,
              color: t.onPrimaryContainer
            }}
            className="m3-state-layer flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            title="Bảng xếp hạng cộng đồng & Đồng bộ đám mây"
          >
            <Users className="w-3.5 h-3.5" />
            <span>Cộng đồng ({leaderboard.length})</span>
            {syncStatus === 'synced' ? (
              <Cloud className="w-3.5 h-3.5" style={{ color: t.masteredAccent }} />
            ) : (
              <CloudOff className="w-3.5 h-3.5 opacity-60" />
            )}
          </button>

          <button
            onClick={handleResetAll}
            style={{
              backgroundColor: t.high,
              color: t.onSurface
            }}
            className="m3-state-layer flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
            title="Reset toàn bộ sương mù"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Reset</span>
          </button>

          <button
            onClick={handleLoadDemoProfile}
            style={{
              backgroundColor: t.primary,
              color: t.onPrimary
            }}
            className="m3-state-layer flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
          >
            <UserX className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Hồ sơ mẫu</span>
          </button>

          <button
            onClick={handleToggleTheme}
            style={{
              backgroundColor: t.high,
              color: t.onSurface
            }}
            className="m3-state-layer w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            title={themeMode === 'light' ? 'Chuyển sang Tonal Dark Mode' : 'Chuyển sang Tonal Light Mode'}
          >
            {themeMode === 'light' ? (
              <Moon className="w-4 h-4" />
            ) : (
              <Sun className="w-4 h-4" />
            )}
          </button>
        </div>
      </header>

      {/* ================================================================== */}
      {/* FULL-SCREEN INTERACTIVE CANVAS                                    */}
      {/* ================================================================== */}
      <main
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full h-full overflow-hidden ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          style={{
            width: CANVAS_WIDTH,
            height: CANVAS_HEIGHT,
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
            transformOrigin: '0 0',
            transition: isDragging ? 'none' : 'transform 260ms cubic-bezier(0.2, 0, 0, 1)'
          }}
          className="relative"
        >
          {/* 4 VÙNG CỤM CHƯƠNG (SURFACE CONTAINER LOW, BO GÓC 28px) */}
          {currentClusters.map((cl) => (
            <div
              key={`${activeSubjectId}-${cl.id}`}
              style={{
                left: cl.rect.x,
                top: cl.rect.y,
                width: cl.rect.width,
                height: cl.rect.height,
                backgroundColor: t.low,
                borderColor: t.outlineVariant
              }}
              className="absolute rounded-[28px] border pointer-events-none transition-colors duration-300"
            >
              <div className="px-6 py-3.5">
                <h2
                  style={{ color: t.primary }}
                  className="text-sm font-bold tracking-tight"
                >
                  {cl.title}
                </h2>
                <p style={{ color: t.onSurfaceVariant }} className="text-xs mt-0.5">
                  {cl.subtitle}
                </p>
              </div>
            </div>
          ))}

          {/* SVG ĐƯỜNG NỐI BEZIER & ĐƯỜNG TRUY NGƯỢC CẢNH BÁO */}
          <svg
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="absolute inset-0 pointer-events-none overflow-visible"
          >
            <defs>
              <marker
                id="m3-arrow-default"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill={t.edgeDefault} />
              </marker>
              <marker
                id="m3-arrow-mastered"
                markerWidth="8"
                markerHeight="8"
                refX="7"
                refY="4"
                orient="auto"
              >
                <path d="M 0 1 L 7 4 L 0 7 z" fill={t.masteredAccent} />
              </marker>
              <marker
                id="m3-arrow-danger"
                markerWidth="9"
                markerHeight="9"
                refX="7"
                refY="4.5"
                orient="auto"
              >
                <path d="M 0 1 L 8 4.5 L 0 8 z" fill={t.gapAccent} />
              </marker>
            </defs>

            {/* Đường nối cơ bản */}
            {edges.map((edge) => {
              const fromSt = nodeStates[edge.from.id];
              const isMastered = fromSt === 'mastered';
              const isWarning = backtrackingEdges.some(
                (be) => be.from === edge.to.id && be.to === edge.from.id
              );
              const d = getBezierPath(edge.from, edge.to, false);

              return (
                <g key={edge.id}>
                  <path
                    d={d}
                    fill="none"
                    stroke={
                      isWarning
                        ? t.gapContainer
                        : isMastered
                        ? t.masteredAccent
                        : t.edgeDefault
                    }
                    strokeWidth={isMastered || isWarning ? 2.5 : 2}
                    strokeDasharray={!isMastered && !isWarning ? '5 5' : 'none'}
                    markerEnd={
                      isWarning
                        ? undefined
                        : isMastered
                        ? 'url(#m3-arrow-mastered)'
                        : 'url(#m3-arrow-default)'
                    }
                  />
                  {isMastered && !isWarning && (
                    <circle r="3.5" fill={t.masteredAccent}>
                      <animateMotion dur="2.6s" repeatCount="indefinite" path={d} />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* Đường cảnh báo chạy ngược (Backtracking) */}
            {backtrackingEdges.map((be, idx) => {
              const map = Object.fromEntries(currentNodes.map((n) => [n.id, n]));
              const adv = map[be.from];
              const root = map[be.to];
              if (!adv || !root) return null;
              const reverseD = getBezierPath(root, adv, true);

              return (
                <g key={`bt-${activeSubjectId}-${be.from}-${be.to}-${idx}`}>
                  <motion.path
                    d={reverseD}
                    fill="none"
                    stroke={t.gapAccent}
                    strokeWidth="3"
                    strokeDasharray="8 6"
                    strokeLinecap="round"
                    markerEnd="url(#m3-arrow-danger)"
                    initial={{ pathLength: 0, opacity: 0.4 }}
                    animate={{ pathLength: 1, opacity: [0.65, 1, 0.65] }}
                    transition={{
                      pathLength: { duration: 0.65, ease: M3_EASE },
                      opacity: { duration: 1.4, repeat: Infinity }
                    }}
                  />
                  <circle r="4.5" fill={t.gapAccent}>
                    <animateMotion dur="1.35s" repeatCount="indefinite" path={reverseD} />
                  </circle>
                </g>
              );
            })}
          </svg>

          {/* 12 NODE KIẾN THỨC */}
          {currentNodes.map((node) => (
            <SkillNodeCard
              key={`${activeSubjectId}-${node.id}`}
              node={node}
              theme={t}
              status={nodeStates[node.id] || 'fogged'}
              history={quizHistory[node.id]}
              isSelected={selectedNodeId === node.id}
              highlighted={isHighlighted(node.id)}
              onClick={() => {
                setSelectedNodeId(node.id);
                setActiveTab('core');
                focusNode(node.id);
              }}
            />
          ))}
        </div>
      </main>

      {/* CỤM ZOOM / CĂN GIỮA DẠNG VIÊN THUỐC GÓC DƯỚI TRÁI */}
      <div
        style={{
          backgroundColor: t.default,
          borderColor: t.outlineVariant
        }}
        className="fixed bottom-4 left-4 z-20 flex items-center gap-1 p-1.5 rounded-full border transition-colors duration-300"
      >
        <button
          onClick={() => setTransform((p) => ({ ...p, scale: Math.min(p.scale * 1.15, 1.6) }))}
          style={{ color: t.onSurface }}
          className="m3-state-layer p-2 rounded-full cursor-pointer"
          title="Phóng to"
        >
          <ZoomIn className="w-4 h-4" />
        </button>
        <span
          style={{ color: t.onSurfaceVariant }}
          className="text-xs font-semibold w-11 text-center tabular-nums"
        >
          {Math.round(transform.scale * 100)}%
        </span>
        <button
          onClick={() => setTransform((p) => ({ ...p, scale: Math.max(p.scale * 0.87, 0.45) }))}
          style={{ color: t.onSurface }}
          className="m3-state-layer p-2 rounded-full cursor-pointer"
          title="Thu nhỏ"
        >
          <ZoomOut className="w-4 h-4" />
        </button>
        <div
          style={{ backgroundColor: t.outlineVariant }}
          className="w-px h-5 mx-0.5 opacity-60"
        />
        <button
          onClick={fitView}
          style={{
            backgroundColor: t.primaryContainer,
            color: t.onPrimaryContainer
          }}
          className="m3-state-layer flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Căn giữa</span>
        </button>
      </div>

      {/* CHÚ GIẢI TRẠNG THÁI DẠNG VIÊN THUỐC GÓC DƯỚI PHẢI */}
      <div
        style={{
          backgroundColor: t.default,
          borderColor: t.outlineVariant,
          color: t.onSurfaceVariant
        }}
        className="fixed bottom-4 right-4 z-20 hidden md:flex items-center gap-4 px-5 py-2.5 rounded-full border text-xs font-medium transition-colors duration-300"
      >
        <span className="flex items-center gap-2">
          <span style={{ backgroundColor: t.highest }} className="w-3 h-3 rounded-full border border-current opacity-60" />
          Chưa khám phá
        </span>
        <span className="flex items-center gap-2">
          <span style={{ backgroundColor: t.primary }} className="w-3 h-3 rounded-full" />
          Sẵn sàng
        </span>
        <span className="flex items-center gap-2">
          <span style={{ backgroundColor: t.gapAccent }} className="w-3 h-3 rounded-full" />
          Lỗ hổng
        </span>
        <span className="flex items-center gap-2">
          <span style={{ backgroundColor: t.masteredAccent }} className="w-3 h-3 rounded-full" />
          Đã làm chủ
        </span>
      </div>

      {/* TOAST CẢNH BÁO MATERIAL DESIGN 3 */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ duration: 0.28, ease: M3_EASE }}
            style={{
              backgroundColor:
                toast.type === 'danger'
                  ? t.gapContainer
                  : toast.type === 'success'
                  ? t.masteredContainer
                  : t.primaryContainer,
              color:
                toast.type === 'danger'
                  ? t.onGap
                  : toast.type === 'success'
                  ? t.onMastered
                  : t.onPrimaryContainer,
              borderColor:
                toast.type === 'danger'
                  ? t.gapAccent
                  : toast.type === 'success'
                  ? t.masteredAccent
                  : t.primary
            }}
            className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[92vw] max-w-xl p-4 rounded-[24px] border flex items-start gap-3.5"
          >
            <div className="mt-0.5 shrink-0">
              {toast.type === 'danger' ? (
                <Zap className="w-5 h-5" style={{ color: t.gapAccent }} />
              ) : toast.type === 'success' ? (
                <Award className="w-5 h-5" style={{ color: t.masteredAccent }} />
              ) : (
                <Sparkles className="w-5 h-5" style={{ color: t.primary }} />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold leading-snug">{toast.title}</h4>
              <p className="text-xs opacity-90 mt-1 leading-relaxed">{toast.message}</p>
              {toast.actionNodeId && (
                <button
                  onClick={() => {
                    setSelectedNodeId(toast.actionNodeId);
                    setActiveTab('core');
                    focusNode(toast.actionNodeId);
                    setToast(null);
                  }}
                  style={{
                    backgroundColor: t.gapAccent,
                    color: '#FFFFFF'
                  }}
                  className="m3-state-layer mt-3 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold cursor-pointer"
                >
                  <span>Đi tới lỗ hổng gốc</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
            <button
              onClick={() => setToast(null)}
              className="m3-state-layer p-1.5 rounded-full cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NGĂN KÉO TRƯỢT BÊN PHẢI (RỘNG 560px, BO GÓC TRÁI 28px) */}
      <AnimatePresence>
        {selectedNode && (
          <DiagnosticDrawer
            node={selectedNode}
            allNodes={currentNodes}
            subjectLabel={currentSubject.shortLabel}
            theme={t}
            status={nodeStates[selectedNode.id] || 'fogged'}
            allStates={nodeStates}
            history={quizHistory[selectedNode.id]}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
            isFogBypassed={!!bypassFogIds[selectedNode.id]}
            onBypassFog={() => {
              setBypassFogIds((prev) => ({ ...prev, [selectedNode.id]: true }));
              setActiveTab('quiz');
            }}
            onClose={() => setSelectedNodeId(null)}
            onSelectNode={(targetId) => {
              setSelectedNodeId(targetId);
              setActiveTab('core');
              focusNode(targetId);
            }}
            onQuizSubmit={(res) => handleQuizSubmit(selectedNode.id, res)}
          />
        )}
      </AnimatePresence>

      {/* MODAL CỘNG ĐỒNG & BẢNG XẾP HẠNG REAL-TIME (FIREBASE) */}
      <AnimatePresence>
        {showCommunityModal && (
          <CommunityModal
            theme={t}
            user={user}
            syncStatus={syncStatus}
            displayName={displayName}
            leaderboard={leaderboard}
            onSaveDisplayName={handleSaveDisplayName}
            onClose={() => setShowCommunityModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ============================================================================
// 5. COMPONENT NODE KIẾN THỨC (MATERIAL DESIGN 3 TONAL CARD)
// ============================================================================
function SkillNodeCard({ node, theme: t, status, history, isSelected, highlighted, onClick }) {
  const isFogged = status === 'fogged';
  const isAvailable = status === 'available';
  const isGap = status === 'gap';
  const isMastered = status === 'mastered';

  const cardBg = isMastered
    ? t.masteredContainer
    : isGap
    ? t.gapContainer
    : isAvailable
    ? t.primaryContainer
    : t.high;

  const cardText = isMastered
    ? t.onMastered
    : isGap
    ? t.onGap
    : isAvailable
    ? t.onPrimaryContainer
    : t.onSurface;

  const cardBorder = isSelected
    ? t.primary
    : isMastered
    ? t.masteredAccent
    : isGap
    ? t.gapAccent
    : isAvailable
    ? t.primary
    : t.outlineVariant;

  return (
    <motion.div
      data-node-card="true"
      onClick={onClick}
      style={{
        position: 'absolute',
        left: node.x,
        top: node.y,
        width: NODE_WIDTH,
        height: NODE_HEIGHT,
        backgroundColor: cardBg,
        color: cardText,
        borderColor: cardBorder,
        borderWidth: isSelected ? 2 : 1
      }}
      animate={{
        opacity: highlighted ? 1 : 0.25,
        scale: isSelected ? 1.03 : 1,
        x: isGap ? [0, -1.5, 1.5, -1, 1, 0] : 0
      }}
      transition={{
        opacity: { duration: 0.25, ease: M3_EASE },
        scale: { duration: 0.22, ease: M3_EASE },
        x: isGap ? { duration: 0.45, repeat: Infinity, repeatDelay: 3.5 } : { duration: 0.2 }
      }}
      whileHover={{ scale: isSelected ? 1.04 : 1.018 }}
      className="m3-state-layer absolute rounded-[24px] p-4 cursor-pointer transition-colors duration-300"
    >
      {/* Nhịp thở dịu nhẹ cho Node sẵn sàng */}
      {isAvailable && (
        <span
          style={{ borderColor: t.primary }}
          className="pointer-events-none absolute -inset-0.5 rounded-[26px] border opacity-35 animate-pulse"
        />
      )}

      {/* Lớp sương mù mềm mại cho Node chưa khám phá */}
      {isFogged && (
        <div
          style={{ backgroundColor: t.fogOverlay }}
          className="pointer-events-none absolute inset-0 rounded-[24px] backdrop-blur-[1.5px] flex items-center justify-end pr-4"
        >
          <div
            style={{
              backgroundColor: t.highest,
              color: t.onSurfaceVariant
            }}
            className="w-8 h-8 rounded-full flex items-center justify-center"
          >
            <Lock className="w-3.5 h-3.5" />
          </div>
        </div>
      )}

      <div className="relative z-10 flex flex-col justify-between h-full">
        <div className="flex items-center justify-between gap-2">
          <span
            style={{
              backgroundColor: isFogged ? t.highest : 'rgba(255,255,255,0.45)',
              color: isFogged ? t.onSurfaceVariant : cardText
            }}
            className="text-[10px] font-bold px-2.5 py-0.5 rounded-full tracking-wide"
          >
            {node.code}
          </span>

          {isMastered && (
            <div className="flex items-center gap-1 text-[11px] font-bold" style={{ color: t.masteredAccent }}>
              {history && <span>{history.total}/10</span>}
              <CheckCircle2 className="w-4 h-4" />
            </div>
          )}
          {isGap && (
            <div className="flex items-center gap-1 text-[11px] font-bold" style={{ color: t.gapAccent }}>
              <span>Lỗ hổng</span>
              <AlertTriangle className="w-4 h-4" />
            </div>
          )}
          {isAvailable && (
            <span className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: t.primary }}>
              <Compass className="w-3.5 h-3.5" />
              Sẵn sàng
            </span>
          )}
        </div>

        <div className={isFogged ? 'opacity-60 pr-10' : ''}>
          <h3 className="text-[14px] font-bold leading-snug line-clamp-1">
            {node.title}
          </h3>
          <p className="text-[11px] opacity-80 mt-0.5 line-clamp-1">
            {node.shortDesc}
          </p>
        </div>
      </div>
    </motion.div>
  );
}

// ============================================================================
// 6. COMPONENT NGĂN KÉO CHẨN ĐOÁN (MATERIAL DESIGN 3 SLIDE-OVER DRAWER)
// ============================================================================
function DiagnosticDrawer({
  node,
  allNodes,
  subjectLabel,
  theme: t,
  status,
  allStates,
  history,
  activeTab,
  setActiveTab,
  isFogBypassed,
  onBypassFog,
  onClose,
  onSelectNode,
  onQuizSubmit
}) {
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [resultSummary, setResultSummary] = useState(null);
  const [currentQIdx, setCurrentQIdx] = useState(0);
  const [viewAllMode, setViewAllMode] = useState(false);

  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
    setResultSummary(null);
    setCurrentQIdx(0);
    setViewAllMode(false);
  }, [node.id]);

  const isLockedView = status === 'fogged' && !isFogBypassed;

  const prereqNodes = useMemo(
    () => node.prerequisites.map((id) => allNodes.find((n) => n.id === id)).filter(Boolean),
    [node, allNodes]
  );

  const dependentNodes = useMemo(
    () => allNodes.filter((n) => n.prerequisites.includes(node.id)),
    [node, allNodes]
  );

  const answeredCount = Object.keys(answers).length;

  const handleFinishQuiz = () => {
    if (answeredCount < node.quiz.length) return;
    let total = 0;
    let nb = 0;
    let th = 0;

    node.quiz.forEach((item, idx) => {
      if (answers[idx] === item.correct) {
        total++;
        if (item.level === 'Nhận biết') nb++;
        else th++;
      }
    });

    const passed = total >= 8 && th >= 2;
    let reason = '';
    if (passed) {
      reason = 'Đạt chuẩn vượt ải (≥ 8/10 câu đúng và ≥ 2/3 câu Thông hiểu).';
    } else if (total < 8 && th < 2) {
      reason = 'Chưa đạt tổng điểm tối thiểu (cần ≥ 8/10) và chưa đạt tối thiểu 2/3 câu Thông hiểu.';
    } else if (total < 8) {
      reason = 'Chưa đạt tổng điểm tối thiểu (cần ≥ 8/10 câu đúng).';
    } else {
      reason = 'Đủ tổng điểm nhưng chưa đạt tối thiểu 2/3 câu mức Thông hiểu.';
    }

    const summary = { total, nb, th, passed, reason };
    setResultSummary(summary);
    setSubmitted(true);
    setViewAllMode(true);
    onQuizSubmit(summary);
  };

  const handleRetry = () => {
    setAnswers({});
    setSubmitted(false);
    setResultSummary(null);
    setCurrentQIdx(0);
    setViewAllMode(false);
  };

  const statusMeta = {
    fogged: { label: 'Chưa khám phá', bg: t.high, fg: t.onSurfaceVariant },
    available: { label: 'Sẵn sàng khám phá', bg: t.primaryContainer, fg: t.onPrimaryContainer },
    gap: { label: 'Lỗ hổng kiến thức', bg: t.gapContainer, fg: t.onGap },
    mastered: { label: 'Đã làm chủ', bg: t.masteredContainer, fg: t.onMastered }
  }[status];

  return (
    <motion.aside
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.32, ease: M3_EASE }}
      style={{
        backgroundColor: t.low,
        color: t.onSurface,
        borderColor: t.outlineVariant
      }}
      className="fixed top-0 right-0 bottom-0 z-40 w-full sm:w-[560px] flex flex-col sm:rounded-l-[28px] border-l overflow-hidden transition-colors duration-300"
    >
      {/* Header Drawer */}
      <div
        style={{
          backgroundColor: t.default,
          borderColor: t.outlineVariant
        }}
        className="p-6 border-b"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <span
                style={{ backgroundColor: t.high, color: t.onSurfaceVariant }}
                className="text-[11px] font-bold px-2.5 py-0.5 rounded-full"
              >
                {node.code}
              </span>
              <span
                style={{ backgroundColor: statusMeta.bg, color: statusMeta.fg }}
                className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
              >
                {statusMeta.label}
              </span>
              {history && (
                <span style={{ color: t.onSurfaceVariant }} className="text-[11px] flex items-center gap-1">
                  <History className="w-3.5 h-3.5" />
                  Gần nhất: <strong>{history.total}/10</strong>
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold leading-snug">{node.title}</h2>
            <p style={{ color: t.onSurfaceVariant }} className="text-xs mt-1">
              {node.clusterName}
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ backgroundColor: t.high, color: t.onSurface }}
            className="m3-state-layer p-2 rounded-full cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3 Tab dạng Segmented Pill */}
        {!isLockedView && (
          <div
            style={{ backgroundColor: t.high }}
            className="grid grid-cols-3 gap-1 mt-5 p-1 rounded-full"
          >
            {[
              { id: 'core', label: 'Kiến thức cốt lõi', icon: BookOpen },
              { id: 'quiz', label: 'Test (10 câu)', icon: ClipboardCheck },
              { id: 'tree', label: 'Cây phụ thuộc', icon: GitBranch }
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    backgroundColor: active ? t.primaryContainer : 'transparent',
                    color: active ? t.onPrimaryContainer : t.onSurfaceVariant
                  }}
                  className="m3-state-layer flex items-center justify-center gap-1.5 py-2 rounded-full text-xs font-semibold transition-all duration-200 cursor-pointer"
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Body Drawer */}
      <div className="flex-1 overflow-y-auto p-6 space-y-5">
        {isLockedView ? (
          <div className="h-full flex flex-col items-center justify-center text-center py-6">
            <div
              style={{ backgroundColor: t.high, color: t.onSurfaceVariant }}
              className="w-16 h-16 rounded-[24px] flex items-center justify-center mb-4"
            >
              <Lock className="w-7 h-7" />
            </div>
            <h3 className="text-lg font-bold">Vùng kiến thức đang bị phủ sương mù</h3>
            <p style={{ color: t.onSurfaceVariant }} className="text-xs mt-2 max-w-sm leading-relaxed">
              Hãy làm chủ các chuyên đề nền tảng liền trước để mở khóa tự nhiên, hoặc chọn thử thách vượt cấp nếu bạn đã tự tin.
            </p>

            {prereqNodes.length > 0 && (
              <div className="w-full mt-6 space-y-2.5 text-left">
                <p style={{ color: t.onSurfaceVariant }} className="text-xs font-semibold">
                  Cần hoàn thành trước:
                </p>
                {prereqNodes.map((pn) => (
                  <DependencyItem
                    key={pn.id}
                    node={pn}
                    theme={t}
                    status={allStates[pn.id]}
                    onClick={() => onSelectNode(pn.id)}
                  />
                ))}
              </div>
            )}

            <button
              onClick={onBypassFog}
              style={{ backgroundColor: t.primary, color: t.onPrimary }}
              className="m3-state-layer mt-6 w-full flex items-center justify-center gap-2 py-3.5 px-5 rounded-full text-xs font-bold cursor-pointer"
            >
              <Flame className="w-4 h-4" />
              <span>Thử thách vượt cấp (Thi thẳng 10 câu)</span>
            </button>
          </div>
        ) : activeTab === 'core' ? (
          /* TAB 1: KIẾN THỨC CỐT LÕI */
          <div className="space-y-4">
            <div
              style={{ backgroundColor: t.default }}
              className="p-5 rounded-[24px] space-y-3"
            >
              <div style={{ color: t.primary }} className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
                <Layers className="w-4 h-4" />
                <span>Công thức & Định lí trọng tâm</span>
              </div>
              <ul className="space-y-2">
                {node.coreKnowledge.formulas.map((f, i) => (
                  <li
                    key={i}
                    style={{ backgroundColor: t.lowest, color: t.onSurface }}
                    className="text-xs px-4 py-3 rounded-2xl font-medium leading-relaxed"
                  >
                    {f}
                  </li>
                ))}
              </ul>
            </div>

            <div
              style={{ backgroundColor: t.masteredContainer, color: t.onMastered }}
              className="p-5 rounded-[24px]"
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider mb-2">
                <Lightbulb className="w-4 h-4" />
                <span>Mẹo nhớ nhanh</span>
              </div>
              <p className="text-xs leading-relaxed opacity-90">{node.coreKnowledge.tips}</p>
            </div>

            <div
              style={{ backgroundColor: t.gapContainer, color: t.onGap }}
              className="p-5 rounded-[24px]"
            >
              <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider mb-2">
                <ShieldAlert className="w-4 h-4" />
                <span>Bẫy sai thường gặp</span>
              </div>
              <p className="text-xs leading-relaxed opacity-90">{node.coreKnowledge.traps}</p>
            </div>

            <button
              onClick={() => setActiveTab('quiz')}
              style={{ backgroundColor: t.primary, color: t.onPrimary }}
              className="m3-state-layer w-full py-3.5 px-5 rounded-full text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ClipboardCheck className="w-4 h-4" />
              <span>Bắt đầu Test chẩn đoán (10 câu)</span>
            </button>
          </div>
        ) : activeTab === 'quiz' ? (
          /* TAB 2: TEST CHẨN ĐOÁN 10 CÂU */
          <div className="space-y-4">
            {submitted && resultSummary && (
              <div
                style={{
                  backgroundColor: resultSummary.passed ? t.masteredContainer : t.gapContainer,
                  color: resultSummary.passed ? t.onMastered : t.onGap
                }}
                className="p-5 rounded-[24px]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">
                    {resultSummary.passed ? 'Đạt — Sương mù đã tan!' : 'Chưa đạt — Phát hiện lỗ hổng'}
                  </span>
                  <span className="text-xl font-extrabold">{resultSummary.total}/10</span>
                </div>
                <p className="text-xs opacity-90 mt-1">{resultSummary.reason}</p>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div
                    style={{ backgroundColor: t.lowest, color: t.onSurface }}
                    className="p-3 rounded-2xl"
                  >
                    <span style={{ color: t.onNb }} className="text-[11px] font-bold">
                      Nhận biết
                    </span>
                    <p className="text-sm font-bold mt-0.5">
                      {resultSummary.nb}/7{' '}
                      <span style={{ color: t.onSurfaceVariant }} className="text-xs font-normal">
                        ({Math.round((resultSummary.nb / 7) * 100)}%)
                      </span>
                    </p>
                  </div>
                  <div
                    style={{ backgroundColor: t.lowest, color: t.onSurface }}
                    className="p-3 rounded-2xl"
                  >
                    <span style={{ color: t.onTh }} className="text-[11px] font-bold">
                      Thông hiểu
                    </span>
                    <p className="text-sm font-bold mt-0.5">
                      {resultSummary.th}/3{' '}
                      <span style={{ color: t.onSurfaceVariant }} className="text-xs font-normal">
                        ({Math.round((resultSummary.th / 3) * 100)}%)
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Thanh điều hướng số câu 1 -> 10 */}
            <div
              style={{ backgroundColor: t.default }}
              className="p-4 rounded-[24px] space-y-3"
            >
              <div className="flex items-center justify-between text-xs">
                <span style={{ color: t.onSurfaceVariant }}>
                  Đã chọn: <strong style={{ color: t.primary }}>{answeredCount}/10</strong> câu
                </span>
                <button
                  onClick={() => setViewAllMode((v) => !v)}
                  style={{ color: t.primary }}
                  className="flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                >
                  {viewAllMode ? <Square className="w-3.5 h-3.5" /> : <List className="w-3.5 h-3.5" />}
                  <span>{viewAllMode ? 'Xem từng câu' : 'Xem cả 10 câu'}</span>
                </button>
              </div>

              <div className="grid grid-cols-10 gap-1.5">
                {node.quiz.map((qItem, idx) => {
                  const isPicked = answers[idx] !== undefined;
                  const isCurrent = !viewAllMode && currentQIdx === idx;
                  const isRight = submitted && answers[idx] === qItem.correct;
                  const isWrong = submitted && answers[idx] !== qItem.correct;

                  let chipBg = t.lowest;
                  let chipFg = t.onSurfaceVariant;
                  if (isRight) {
                    chipBg = t.masteredContainer;
                    chipFg = t.onMastered;
                  } else if (isWrong) {
                    chipBg = t.gapContainer;
                    chipFg = t.onGap;
                  } else if (isCurrent) {
                    chipBg = t.primary;
                    chipFg = t.onPrimary;
                  } else if (isPicked) {
                    chipBg = t.primaryContainer;
                    chipFg = t.onPrimaryContainer;
                  }

                  return (
                    <button
                      key={idx}
                      onClick={() => {
                        setCurrentQIdx(idx);
                        if (viewAllMode) {
                          const el = document.getElementById(`quiz-q-${idx}`);
                          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }
                      }}
                      style={{ backgroundColor: chipBg, color: chipFg }}
                      className="m3-state-layer h-9 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer"
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Danh sách / Từng câu hỏi */}
            {(viewAllMode ? node.quiz.map((_, i) => i) : [currentQIdx]).map((qIdx) => {
              const qItem = node.quiz[qIdx];
              const chosen = answers[qIdx];
              const isTH = qItem.level === 'Thông hiểu';

              return (
                <div
                  key={qIdx}
                  id={`quiz-q-${qIdx}`}
                  style={{ backgroundColor: t.default }}
                  className="p-5 rounded-[24px] space-y-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span style={{ color: t.primary }} className="text-xs font-bold">
                      Câu {qIdx + 1} / 10
                    </span>
                    <span
                      style={{
                        backgroundColor: isTH ? t.thContainer : t.nbContainer,
                        color: isTH ? t.onTh : t.onNb
                      }}
                      className="text-[11px] font-semibold px-3 py-0.5 rounded-full"
                    >
                      {qItem.level}
                    </span>
                  </div>

                  <p className="text-sm font-semibold leading-relaxed">{qItem.q}</p>

                  <div className="space-y-2">
                    {qItem.options.map((opt, oIdx) => {
                      const letter = ['A', 'B', 'C', 'D'][oIdx];
                      const isPicked = chosen === oIdx;
                      const showRight = submitted && oIdx === qItem.correct;
                      const showWrong = submitted && isPicked && oIdx !== qItem.correct;

                      let optBg = t.lowest;
                      let optFg = t.onSurface;
                      let badgeBg = t.high;
                      let badgeFg = t.onSurfaceVariant;

                      if (showRight) {
                        optBg = t.masteredContainer;
                        optFg = t.onMastered;
                        badgeBg = t.masteredAccent;
                        badgeFg = '#FFFFFF';
                      } else if (showWrong) {
                        optBg = t.gapContainer;
                        optFg = t.onGap;
                        badgeBg = t.gapAccent;
                        badgeFg = '#FFFFFF';
                      } else if (isPicked) {
                        optBg = t.primaryContainer;
                        optFg = t.onPrimaryContainer;
                        badgeBg = t.primary;
                        badgeFg = t.onPrimary;
                      }

                      return (
                        <button
                          key={oIdx}
                          disabled={submitted}
                          onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                          style={{ backgroundColor: optBg, color: optFg }}
                          className="m3-state-layer w-full text-left px-3.5 py-3 rounded-2xl text-xs font-medium transition-all duration-200 flex items-center gap-3 cursor-pointer disabled:cursor-default"
                        >
                          <span
                            style={{ backgroundColor: badgeBg, color: badgeFg }}
                            className="w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                          >
                            {letter}
                          </span>
                          <span className="leading-relaxed">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  {submitted && (
                    <div
                      style={{ backgroundColor: t.lowest, color: t.onSurfaceVariant }}
                      className="p-3.5 rounded-2xl text-xs leading-relaxed"
                    >
                      <span style={{ color: t.primary }} className="font-bold">
                        Giải thích chi tiết:{' '}
                      </span>
                      {qItem.explanation}
                    </div>
                  )}
                </div>
              );
            })}

            {!viewAllMode && (
              <div className="flex items-center justify-between gap-2">
                <button
                  disabled={currentQIdx === 0}
                  onClick={() => setCurrentQIdx((i) => Math.max(0, i - 1))}
                  style={{ backgroundColor: t.high, color: t.onSurface }}
                  className="m3-state-layer flex items-center gap-1 px-4 py-2.5 rounded-full text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" /> Câu trước
                </button>
                <button
                  disabled={currentQIdx === node.quiz.length - 1}
                  onClick={() => setCurrentQIdx((i) => Math.min(node.quiz.length - 1, i + 1))}
                  style={{ backgroundColor: t.high, color: t.onSurface }}
                  className="m3-state-layer flex items-center gap-1 px-4 py-2.5 rounded-full text-xs font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Câu sau <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {!submitted ? (
              <button
                onClick={handleFinishQuiz}
                disabled={answeredCount < node.quiz.length}
                style={{ backgroundColor: t.primary, color: t.onPrimary }}
                className="m3-state-layer w-full py-3.5 rounded-full text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Nộp bài chẩn đoán ({answeredCount}/10 câu)
              </button>
            ) : (
              <button
                onClick={handleRetry}
                style={{ backgroundColor: t.primaryContainer, color: t.onPrimaryContainer }}
                className="m3-state-layer w-full py-3.5 rounded-full text-xs font-bold cursor-pointer"
              >
                Làm lại bài Test chẩn đoán
              </button>
            )}
          </div>
        ) : (
          /* TAB 3: CÂY PHỤ THUỘC */
          <div className="space-y-5">
            <div>
              <h4 style={{ color: t.onSurfaceVariant }} className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                <Zap className="w-3.5 h-3.5" style={{ color: t.gapAccent }} />
                Kiến thức nền tảng (Prerequisites)
              </h4>
              {prereqNodes.length === 0 ? (
                <div style={{ backgroundColor: t.default, color: t.onSurfaceVariant }} className="p-4 rounded-2xl text-xs">
                  Đây là chuyên đề gốc khởi đầu của bản đồ {subjectLabel}.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {prereqNodes.map((pn) => (
                    <DependencyItem
                      key={pn.id}
                      node={pn}
                      theme={t}
                      status={allStates[pn.id]}
                      onClick={() => onSelectNode(pn.id)}
                    />
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 style={{ color: t.onSurfaceVariant }} className="text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2">
                <GitBranch className="w-3.5 h-3.5" style={{ color: t.primary }} />
                Kiến thức mở rộng (Dependent Nodes)
              </h4>
              {dependentNodes.length === 0 ? (
                <div style={{ backgroundColor: t.default, color: t.onSurfaceVariant }} className="p-4 rounded-2xl text-xs">
                  Đây là chuyên đề đỉnh tổng hợp cuối nhánh.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {dependentNodes.map((dn) => (
                    <DependencyItem
                      key={dn.id}
                      node={dn}
                      theme={t}
                      status={allStates[dn.id]}
                      onClick={() => onSelectNode(dn.id)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.aside>
  );
}

function DependencyItem({ node, theme: t, status, onClick }) {
  const badge =
    status === 'mastered'
      ? { bg: t.masteredContainer, fg: t.onMastered, label: 'Đã làm chủ' }
      : status === 'gap'
      ? { bg: t.gapContainer, fg: t.onGap, label: 'Lỗ hổng' }
      : status === 'available'
      ? { bg: t.primaryContainer, fg: t.onPrimaryContainer, label: 'Sẵn sàng' }
      : { bg: t.high, fg: t.onSurfaceVariant, label: 'Sương mù' };

  return (
    <button
      onClick={onClick}
      style={{ backgroundColor: t.default, color: t.onSurface }}
      className="m3-state-layer w-full flex items-center justify-between p-4 rounded-[20px] transition-all duration-200 text-left cursor-pointer"
    >
      <div className="min-w-0 pr-2">
        <div className="flex items-center gap-2">
          <span style={{ color: t.onSurfaceVariant }} className="text-[11px] font-bold">
            {node.code}
          </span>
          <span
            style={{ backgroundColor: badge.bg, color: badge.fg }}
            className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full"
          >
            {badge.label}
          </span>
        </div>
        <p className="text-sm font-bold mt-1 truncate">{node.title}</p>
      </div>
      <ChevronRight className="w-4 h-4 shrink-0" style={{ color: t.onSurfaceVariant }} />
    </button>
  );
}

// ============================================================================
// 7. COMPONENT MODAL CỘNG ĐỒNG & ĐỒNG BỘ ĐÁM MÂY (FIREBASE)
// ============================================================================
function CommunityModal({
  theme: t,
  user,
  syncStatus,
  displayName,
  leaderboard,
  onSaveDisplayName,
  onClose
}) {
  const [nameInput, setNameInput] = useState(displayName);
  const [lbFilter, setLbFilter] = useState('total'); // 'total' | 'math10' | 'physics10' | 'chemistry10'
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setNameInput(displayName);
  }, [displayName]);

  const sortedBoard = useMemo(() => {
    const copy = [...leaderboard];
    copy.sort((a, b) => {
      const key =
        lbFilter === 'total'
          ? 'totalMastered'
          : lbFilter === 'math10'
          ? 'math10Mastered'
          : lbFilter === 'physics10'
          ? 'physics10Mastered'
          : 'chemistry10Mastered';
      const diff = (b[key] || 0) - (a[key] || 0);
      if (diff !== 0) return diff;
      return (b.updatedAt || 0) - (a.updatedAt || 0);
    });
    return copy;
  }, [leaderboard, lbFilter]);

  const handleCopyUid = async () => {
    if (!user?.uid) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(user.uid);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = user.uid;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {}
  };

  const maxTarget = lbFilter === 'total' ? 36 : 12;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 12 }}
        transition={{ duration: 0.28, ease: M3_EASE }}
        onClick={(e) => e.stopPropagation()}
        style={{
          backgroundColor: t.low,
          color: t.onSurface,
          borderColor: t.outlineVariant
        }}
        className="w-full max-w-2xl max-h-[86vh] rounded-[28px] border flex flex-col overflow-hidden"
      >
        {/* Header Modal */}
        <div
          style={{ backgroundColor: t.default, borderColor: t.outlineVariant }}
          className="px-6 py-5 border-b flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <div
              style={{ backgroundColor: t.primaryContainer, color: t.onPrimaryContainer }}
              className="w-10 h-10 rounded-full flex items-center justify-center"
            >
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold leading-snug">
                Cộng đồng FogOfKnowledge Lớp 10
              </h3>
              <p style={{ color: t.onSurfaceVariant }} className="text-xs flex items-center gap-1.5">
                {syncStatus === 'synced' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5" style={{ color: t.masteredAccent }} />
                    <span>Đã đồng bộ đám mây theo thời gian thực</span>
                  </>
                ) : syncStatus === 'connecting' ? (
                  <>
                    <CloudOff className="w-3.5 h-3.5" />
                    <span>Đang kết nối máy chủ đám mây...</span>
                  </>
                ) : (
                  <>
                    <CloudOff className="w-3.5 h-3.5" />
                    <span>Chế độ cục bộ (tự lưu trên trình duyệt • thêm .env để bật Firebase)</span>
                  </>
                )}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{ backgroundColor: t.high, color: t.onSurface }}
            className="m3-state-layer p-2 rounded-full cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Nội dung Modal */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {/* Hồ sơ cá nhân & ID người dùng */}
          <div style={{ backgroundColor: t.default }} className="p-5 rounded-[24px] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                style={{ color: t.primary }}
                className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Hồ sơ của bạn
              </span>
              {user?.uid && (
                <button
                  onClick={handleCopyUid}
                  style={{ backgroundColor: t.high, color: t.onSurfaceVariant }}
                  className="m3-state-layer inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium cursor-pointer"
                  title="Sao chép ID người dùng"
                >
                  <span className="font-mono break-all">ID: {user.uid}</span>
                  {copied ? (
                    <Check className="w-3.5 h-3.5 shrink-0" style={{ color: t.masteredAccent }} />
                  ) : (
                    <Copy className="w-3.5 h-3.5 shrink-0" />
                  )}
                </button>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={32}
                placeholder="Nhập tên hiển thị của bạn..."
                style={{
                  backgroundColor: t.lowest,
                  color: t.onSurface,
                  borderColor: t.outlineVariant
                }}
                className="flex-1 px-4 py-2.5 rounded-2xl border text-xs font-medium outline-none"
              />
              <button
                onClick={() => onSaveDisplayName(nameInput)}
                style={{ backgroundColor: t.primary, color: t.onPrimary }}
                className="m3-state-layer px-5 py-2.5 rounded-full text-xs font-bold cursor-pointer shrink-0"
              >
                Lưu tên
              </button>
            </div>
          </div>

          {/* Bộ lọc Bảng xếp hạng */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="text-sm font-bold">
              Bảng xếp hạng ({sortedBoard.length} học sinh)
            </h4>
            <div
              style={{ backgroundColor: t.default }}
              className="flex items-center gap-1 p-1 rounded-full"
            >
              {[
                { id: 'total', label: 'Tổng (36)' },
                { id: 'math10', label: 'Toán' },
                { id: 'physics10', label: 'Vật lí' },
                { id: 'chemistry10', label: 'Hóa học' }
              ].map((item) => {
                const active = lbFilter === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setLbFilter(item.id)}
                    style={{
                      backgroundColor: active ? t.primaryContainer : 'transparent',
                      color: active ? t.onPrimaryContainer : t.onSurfaceVariant
                    }}
                    className="m3-state-layer px-3 py-1 rounded-full text-xs font-semibold cursor-pointer"
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Danh sách xếp hạng */}
          {sortedBoard.length === 0 ? (
            <div
              style={{ backgroundColor: t.default, color: t.onSurfaceVariant }}
              className="p-8 rounded-[24px] text-center text-xs"
            >
              Chưa có dữ liệu bảng xếp hạng. Hãy hoàn thành chuyên đề đầu tiên để ghi tên mình!
            </div>
          ) : (
            <div className="space-y-2.5">
              {sortedBoard.map((entry, idx) => {
                const isMe = user && entry.uid === user.uid;
                const score =
                  lbFilter === 'total'
                    ? entry.totalMastered || 0
                    : lbFilter === 'math10'
                    ? entry.math10Mastered || 0
                    : lbFilter === 'physics10'
                    ? entry.physics10Mastered || 0
                    : entry.chemistry10Mastered || 0;
                const pct = Math.round((score / maxTarget) * 100);

                return (
                  <div
                    key={entry.uid || entry.id}
                    style={{
                      backgroundColor: isMe ? t.primaryContainer : t.default,
                      color: isMe ? t.onPrimaryContainer : t.onSurface,
                      borderColor: isMe ? t.primary : 'transparent'
                    }}
                    className="p-4 rounded-[20px] border flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        style={{
                          backgroundColor:
                            idx === 0
                              ? t.masteredContainer
                              : idx === 1
                              ? t.nbContainer
                              : idx === 2
                              ? t.thContainer
                              : t.high,
                          color:
                            idx === 0
                              ? t.onMastered
                              : idx === 1
                              ? t.onNb
                              : idx === 2
                              ? t.onTh
                              : t.onSurfaceVariant
                        }}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0"
                      >
                        #{idx + 1}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold truncate">
                            {entry.displayName || 'Học sinh lớp 10'}
                          </span>
                          {isMe && (
                            <span
                              style={{ backgroundColor: t.primary, color: t.onPrimary }}
                              className="text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0"
                            >
                              Bạn
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] opacity-80 mt-0.5">
                          Toán: {entry.math10Mastered || 0}/12 · Lí: {entry.physics10Mastered || 0}/12 · Hóa:{' '}
                          {entry.chemistry10Mastered || 0}/12
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="text-sm font-extrabold">
                        {score}/{maxTarget}
                      </div>
                      <div className="text-[11px] opacity-80">{pct}% tan sương</div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}