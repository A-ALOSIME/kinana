const REPO_API = "https://api.github.com/repos/A-ALOSIME/kinana";
const LATEST_RELEASE_API = "https://api.github.com/repos/A-ALOSIME/kinana/releases/latest";
const FALLBACK_BASE = "https://github.com/A-ALOSIME/kinana/releases/latest/download/";

const FALLBACK_ASSETS = {
  "kinana-windows-x64-setup.exe": {
    url: FALLBACK_BASE + "kinana-windows-x64-setup.exe",
    size: 3438925,
    sha256: "c9f065edccc290017c19cbb149f9b162bd8a32fb4850e5d7fd6eedb8c037f682",
  },
  "kinana-linux-x64.AppImage": {
    url: FALLBACK_BASE + "kinana-linux-x64.AppImage",
    size: 84855288,
    sha256: "1162f8548382fceaacc3c47fbfbc86250298539dffa2a6dc3ae61adab6b970a8",
  },
  "kinana-linux-x64.deb": {
    url: FALLBACK_BASE + "kinana-linux-x64.deb",
    size: 6621464,
    sha256: "f40c7647b282275dcd375671535475fe497e05d58d5bbf103ce423896a0334c3",
  },
  "kinana-macos-arm64.dmg": {
    url: FALLBACK_BASE + "kinana-macos-arm64.dmg",
    size: 4923264,
    sha256: "e7f52e7fb8d72e425ad770ca6c1a4d65d95024f65c08f41ed9e5ea81fcfaa109",
  },
  "kinana-macos-x64.dmg": {
    url: FALLBACK_BASE + "kinana-macos-x64.dmg",
    size: 5155373,
    sha256: "e4619d788005aeac4e08fdce1a14b219fa388c2f05e84bed6bc7fc353de1c4bf",
  },
  "SHA256SUMS.txt": {
    url: FALLBACK_BASE + "SHA256SUMS.txt",
    size: 450,
    sha256: "",
  },
};

const SHOT_DIMS = {
  vault: { w: 1200, h: 610 },
  list: { w: 1200, h: 574 },
  import: { w: 920, h: 780 },
  card: { w: 856, h: 412 },
  recovery: {
    ar: { w: 736, h: 638 },
    en: { w: 736, h: 656 },
  },
  settings: {
    ar: { w: 736, h: 321 },
    en: { w: 736, h: 351 },
  },
};

const SHOT_ALT = {
  ar: {
    vault: "لقطة من واجهة تطبيق كنانة تعرض شبكة الخدمات المحلية والعالمية",
    list: "لقطة من واجهة التطبيق تعرض قائمة الخدمات والبحث الفوري",
    import: "لقطة من واجهة التطبيق لنافذة استيراد الحسابات من ملفات CSV وJSON بدون إنترنت",
    card: "لقطة من واجهة التطبيق لبطاقة الدفع البنكية مع أزرار الإظهار والنسخ",
    recovery: "لقطة من واجهة التطبيق لقسم مفتاح استرداد الخزنة للطوارئ والنسخ الاحتياطي المشفر",
    settings: "لقطة من واجهة التطبيق لإعدادات القفل التلقائي عند الخمول",
  },
  en: {
    vault: "Kinana UI screenshot showing the service vault cover grid",
    list: "Kinana UI screenshot showing the list view and instant search bar",
    import: "Kinana UI screenshot showing the offline CSV and JSON account importer",
    card: "Kinana UI screenshot showing a payment card with separate reveal and copy buttons",
    recovery: "Kinana UI screenshot showing the Vault Emergency Recovery Key and encrypted backup controls",
    settings: "Kinana UI screenshot showing Auto-Lock inactivity timeout presets",
  },
};

const PAGE_META = {
  home: {
    ar: {
      title: "كنانة | خزنة كلمات المرور المحلية | Kinana",
      desc: "احفظ كلمات مرورك وبطاقاتك البنكية مشفرةً على جهازك فقط. تطبيق مكتبي مجاني ومفتوح المصدر يعمل بدون إنترنت وبدون تتبع.",
    },
    en: {
      title: "Kinana | Offline Desktop Password Manager",
      desc: "Keep your passwords and payment cards encrypted strictly on your device. Free, open-source desktop app with zero internet and zero tracking.",
    },
  },
  downloads: {
    ar: {
      title: "التنزيل | كنانة | Kinana",
      desc: "تنزيل كنانة لأنظمة Windows وmacOS وLinux مباشرة من GitHub.",
    },
    en: {
      title: "Downloads | Kinana",
      desc: "Download Kinana desktop builds for Windows, macOS, and Linux directly from GitHub.",
    },
  },
  faq: {
    ar: {
      title: "الأسئلة الشائعة | كنانة | Kinana",
      desc: "إجابات واضحة حول الأمان المحلي، استرداد الخزنة، نقل النسخ الاحتياطية، والتثبيت على أنظمة التشغيل.",
    },
    en: {
      title: "FAQ | Kinana",
      desc: "Clear answers on offline storage, vault recovery, encrypted backups, and desktop installation.",
    },
  },
  security: {
    ar: {
      title: "تفاصيل الأمان ونموذج الحماية | كنانة | Kinana",
      desc: "تفاصيل التشفير المحلي في كنانة: Argon2id وAES-256-GCM وصيغة الخزنة PORTVLT1 وحدود الحماية.",
    },
    en: {
      title: "Security Details & Threat Model | Kinana",
      desc: "Cryptographic design, Argon2id parameters, AES-256-GCM vault format, and threat boundaries in Kinana.",
    },
  },
  benchmarks: {
    ar: {
      title: "قياسات الأداء واستهلاك الموارد | كنانة | Kinana",
      desc: "قياسات الذاكرة المسجلة وتقليص حجم الحزم وسرعة التشفير في تطبيق كنانة.",
    },
    en: {
      title: "Performance Benchmarks | Kinana",
      desc: "Documented memory footprint, bundle optimizations, and cryptographic timings in Kinana.",
    },
  },
  installation: {
    ar: {
      title: "دليل التثبيت والتحقق | كنانة | Kinana",
      desc: "طريقة تثبيت كنانة على Windows وmacOS وLinux، مع التحقق من الملفات ومساعدة التثبيت.",
    },
    en: {
      title: "Installation Guide | Kinana",
      desc: "How to install Kinana on Windows, macOS, and Linux, plus file verification and installation help.",
    },
  },
};

const FAQ_DATA = {
  ar: [
    {
      q: "هل تطبيق كنانة يعمل بدون إنترنت فعلاً؟",
      a: "نعم. التطبيق لا يضم شيفرات اتصال شبكية ولا أدوات تتبع أو تحليلات، ولا يتعامل مع أي خوادم سحابية. تبقى بياناتك ومفاتيحك على جهازك فقط.",
    },
    {
      q: "ما الفرق بين مفتاح استرداد الخزنة ورموز استرداد الحسابات (2FA)؟",
      a: "<strong>مفتاح استرداد الخزنة للطوارئ</strong> يخص خزنة كنانة نفسها ويُستخدم لاستعادتها إذا نسيت كلمة المرور الرئيسية. أما <strong>رموز استرداد الحساب (2FA)</strong> فهي رموز احتياطية خاصة بحساباتك في المواقع مثل GitHub، وتحفظها داخل كل حساب كحقل منفصل.",
    },
    {
      q: "ماذا أفعل لو نسيت كلمة المرور الرئيسية للخزنة؟",
      a: "لأن كنانة يعمل محلياً بدون خوادم، لا يوجد رابط استعادة عبر البريد الإلكتروني. استخدم <strong>مفتاح استرداد الخزنة للطوارئ</strong> الذي حفظته عند الإنشاء. وإذا فقدت الاثنين معاً، يمكنك اختيار <strong>بدء خزنة جديدة</strong> (بعد كتابة <code>RESET</code>) لحذف الخزنة المقفلة فقط مع بقاء نسخ <code>.dat</code> الخارجية سليمة.",
    },
    {
      q: "كيف أنقل خزنتي إلى جهاز كمبيوتر آخر؟",
      a: "من داخل التطبيق افتح <strong>الإعدادات ← النسخ الاحتياطي ونقل الخزنة</strong> وصدّر ملف الخزنة المشفر (<code>.dat</code>)، ثم انقله إلى جهازك الآخر عبر USB أو الشبكة المحلية واستورده بكلمة المرور الرئيسية نفسها.",
    },
    {
      q: "لماذا قد يظهر تنبيه Windows SmartScreen عند تشغيل المثبّت؟",
      a: "لأن كنانة مشروع مفتوح المصدر يُوزّع حالياً بدون شهادة توقيع تجارية مدفوعة، فقد يعرض ويندوز تنبيهاً احترازياً على الملفات غير الموقعة تجارياً. تأكد من تنزيل المثبت من GitHub الرسمي، ثم اختر <strong>More info ← Run anyway</strong>.",
    },
    {
      q: "كيف أثبّت التطبيق على نظام ماك (macOS)؟",
      a: "افتح ملف <code>.dmg</code> واسحب <strong>Kinana</strong> إلى مجلد <strong>Applications</strong> ثم أخرج صورة القرص. لا تشغّل التطبيق من داخل القرص الوهمي مباشرة؛ بعد النقل افتحه من Applications بالضغط بالزر الأيمن ثم <strong>Open</strong>.",
    },
    {
      q: "ما التشفير المستخدم لحماية البيانات؟",
      a: "يعتمد كنانة على <code>Argon2id</code> (ذاكرة 64 MiB و3 دورات و4 مسارات) لاشتقاق المفتاح من كلمة المرور، مع تشفير <code>AES-256-GCM</code> وحماية ترويسة الملف عبر <code>AAD</code> في صيغة <code>PORTVLT1</code>، ومسح الذاكرة عبر <code>Zeroize</code> عند القفل.",
    },
    {
      q: "كيف يعمل القفل التلقائي (Auto-Lock)؟",
      a: "يقفل التطبيق الخزنة تلقائياً ويمسح المفاتيح من الذاكرة بعد المدة التي تحددها من دقيقة إلى 60 دقيقة، ويتوقف المؤقت أثناء كتابتك داخل أي نموذج حتى تنتهي.",
    },
    {
      q: "هل كنانة مجاني ومفتوح المصدر؟",
      a: "نعم، التطبيق مجاني ومفتوح المصدر برخصة <code>MIT</code>؛ يمكنك مراجعة الشيفرة المصدرية أو بناؤها بنفسك عبر مستودع المشروع على GitHub.",
    },
  ],
  en: [
    {
      q: "Is Kinana really 100% offline?",
      a: "Yes. Kinana contains no networking code, analytics SDKs, or telemetry, and never contacts remote servers. All credentials and keys remain on your device.",
    },
    {
      q: "What is the difference between the Vault Emergency Recovery Key and account 2FA recovery codes?",
      a: "The <strong>Vault Emergency Recovery Key</strong> unlocks Kinana itself if you forget your master password. <strong>Account Recovery / 2FA Codes</strong> belong to individual websites like GitHub and are stored inside each account entry as a dedicated field.",
    },
    {
      q: "What happens if I forget my vault master password?",
      a: "Because there are no cloud servers, there is no email reset link. Unlock using the <strong>Vault Emergency Recovery Key</strong> generated when creating your vault. If you lose both, use <strong>Start a New Vault</strong> (confirming <code>RESET</code>) to clear the locked local vault without deleting external <code>.dat</code> backups.",
    },
    {
      q: "How do I move my vault to another computer?",
      a: "Go to <strong>Settings → Vault Backup &amp; Transfer</strong>, export an encrypted <code>.dat</code> backup, copy it to your other device, and choose <strong>Import Vault from File (.dat)</strong> using the same master password.",
    },
    {
      q: "Why might Windows SmartScreen show a warning on the installer?",
      a: "Kinana is distributed as an independent open-source release without a commercial code-signing certificate. Download only from the official GitHub release, verify the SHA-256 hash if desired, and click <strong>More info → Run anyway</strong>.",
    },
    {
      q: "How should I install Kinana on macOS?",
      a: "Open the downloaded <code>.dmg</code>, drag <strong>Kinana</strong> into <strong>Applications</strong>, and eject the disk image before launching. From Applications, right-click → <strong>Open</strong> (or allow in System Settings → Privacy &amp; Security).",
    },
    {
      q: "Which encryption protects my vault?",
      a: "Kinana uses <code>Argon2id</code> (64 MiB memory, 3 iterations, 4 threads) for key derivation, <code>AES-256-GCM</code> authenticated encryption with a 66-byte <code>AAD</code> header, and Rust <code>Zeroize</code> memory wiping on lock.",
    },
    {
      q: "How does Auto-Lock work?",
      a: "Kinana locks the vault automatically after your chosen inactivity timeout (1 to 60 minutes), pausing cleanly whenever you are actively typing inside a form.",
    },
    {
      q: "Is Kinana free and open source?",
      a: "Yes. Kinana is released under the permissive <code>MIT</code> License. You can inspect the code or build it from source on GitHub.",
    },
  ],
};

const I18N = {
  ar: {
    "nav.skip": "تخطي إلى المحتوى",
    "nav.features": "المزايا",
    "nav.security": "الأمان",
    "nav.downloads": "التنزيل",
    "nav.faq": "الأسئلة الشائعة",
    "nav.github": "المستودع على GitHub",
    "hero.title": "خزنة كلمات مرور محلية. آمنة، سريعة، وبدون سحابة.",
    "hero.subtitle": "احفظ كلمات مرورك وبطاقاتك البنكية مشفّرةً على جهازك. تطبيق مكتبي مجاني ومفتوح المصدر، يعمل بدون إنترنت وبدون تتبع.",
    "hero.downloadBtn": "تنزيل كنانة",
    "hero.viewGithub": "المشروع على GitHub",
    "hero.platforms": "متاح لأنظمة <bdi dir=\"ltr\">Windows · macOS · Linux</bdi>",
    "proof.aes": "تشفير مصادق عليه يحمي بيانات الخزنة من التلاعب",
    "proof.argon": "اشتقاق مفاتيح بذاكرة 64 MiB يصعّب التخمين",
    "proof.zeroTitle": "صفر اتصالات خارجية",
    "proof.network": "يعمل بدون خوادم أو تتبع أو مزامنة سحابية",
    "proof.ramVal": "نحو 42 MB",
    "proof.ram": "في الخلفية على ويندوز",
    "proof.securityLink": "تفاصيل الأمان",
    "proof.benchmarksLink": "قياسات الأداء",
    "shot.zoomCue": "تكبير",
    "features.heading": "سهولة في الاستخدام اليومي، وحماية لبياناتك على جهازك.",
    "features.subheading": "أدوات واضحة لإدارة الحسابات والبطاقات البنكية، تدعم العربية والإنجليزية و20 لغة أخرى محلياً.",
    "features.f1Title": "ترتيب الحسابات والبحث السريع",
    "features.f1Body": "بدّل بين الشبكة وعرض القائمة المضغوط للوصول إلى حساباتك خلال لحظات، مع 128 خدمة جاهزة مثل أبشر ونفاذ وتوكلنا ومصرف الراجحي وGitHub.",
    "features.f1Li1": "تثبيت الخدمات المهمة وإعادة ترتيبها مع بحث فوري",
    "features.f1Li2": "اختصارات لوحة مفاتيح موحدة تعمل بالعربية والإنجليزية",
    "features.f2Title": "استيراد حساباتك بدون اتصال بالإنترنت",
    "features.f2Body": "انقل حساباتك من ملفات <bdi dir=\"ltr\">CSV</bdi> و<bdi dir=\"ltr\">JSON</bdi> المصدّرة من المتصفحات أو مديري كلمات المرور مع معاينة كاملة قبل حفظها.",
    "features.f2Li1": "تجميع تلقائي للحسابات تحت خدماتها المطابقة",
    "features.f2Li2": "اكتشاف الحسابات المكررة لتفادي التكرار داخل الخزنة",
    "features.f3Title": "بطاقاتك البنكية ورموز استرداد الحسابات",
    "features.f3Body": "بطاقات مخصصة تتعرف على مدى وVisa وMastercard، وحقل مستقل لرموز استرداد كل حساب (<bdi dir=\"ltr\">2FA</bdi>)، مع أزرار منفصلة للإظهار والنسخ.",
    "features.f3Li1": "تفريغ الحافظة تلقائياً بعد 15 ثانية على كل الأنظمة",
    "features.f3Li2": "استبعاد الأسرار المنسوخة من سجل حافظة ويندوز (<bdi dir=\"ltr\">Win+V</bdi>)",
    "features.f4Title": "النسخ الاحتياطي ونقل الخزنة واستردادها",
    "features.f4Body": "صدّر نسخة مشفرة (<bdi dir=\"ltr\">.dat</bdi>) لنقل خزنتك بين أجهزتك بدون سحابة، واحفظ مفتاح استرداد الخزنة للطوارئ تحسباً لنسيان كلمة المرور الرئيسية.",
    "features.f4Li1": "مفتاح استرداد خاص بفتح الخزنة منفصل عن رموز حسابات <bdi dir=\"ltr\">2FA</bdi>",
    "features.f4Li2": "حفظ ذري يمنع تلف ملف الخزنة عند انقطاع الطاقة المفاجئ",
    "features.f5Title": "القفل التلقائي وحماية الذاكرة",
    "features.f5Body": "تقفل الخزنة تلقائياً عند الخمول من دقيقة إلى 60 دقيقة وتفرغ المفاتيح الحساسة من الذاكرة، مع خيار الفتح السريع عبر مخزن النظام الآمن.",
    "features.f5Li1": "يتوقف مؤقت القفل التلقائي أثناء كتابتك حتى لا يضيع عملك",
    "features.f5Li2": "مسح فوري للمفاتيح من الذاكرة مع خيار فتح اختياري عبر مخزن النظام",
    "start.heading": "ابدأ بثلاث خطوات",
    "start.subheading": "إعداد مباشر على جهازك بدون إنشاء حساب سحابي أو ربط بريد إلكتروني.",
    "start.s1Title": "نزّل التطبيق لنظامك",
    "start.s1Body": "اختر نسخة <bdi dir=\"ltr\">Windows</bdi> أو <bdi dir=\"ltr\">macOS</bdi> أو <bdi dir=\"ltr\">Linux</bdi> من صفحة التنزيل.",
    "start.s2Title": "أنشئ خزنتك الرئيسية",
    "start.s2Body": "اختر كلمة مرور رئيسية قوية واحفظ مفتاح استرداد الخزنة في مكان آمن.",
    "start.s3Title": "أضف أو استورد حساباتك",
    "start.s3Body": "أضف حساباتك وبطاقاتك، أو استورد ملف <bdi dir=\"ltr\">CSV/JSON</bdi> محلياً بدون إنترنت.",
    "cta.title": "جاهز لتجربة خزنة محلية على جهازك؟",
    "cta.sub": "نزّل أحدث إصدار مجاناً أو اطلع على تفاصيل التشفير الكاملة قبل البدء.",
    "cta.download": "تنزيل كنانة",
    "cta.security": "تفاصيل الأمان",
    "downloads.heading": "التنزيل",
    "downloads.setupCol": "طريقة التثبيت",
    "downloads.verifySummary": "التحقق من الملفات",
    "downloads.verifyIntro": "للتحقق من سلامة الملفات ومطابقتها للنسخة الرسمية على GitHub قبل التشغيل.",
    "downloads.helpSummary": "مساعدة التثبيت",
    "downloads.installGuideLink": "دليل التثبيت الكامل",
    "faq.heading": "الأسئلة الشائعة",
    "faq.subheading": "إجابات مباشرة حول التشفير المحلي، استرداد الخزنة، نقل البيانات، وتثبيت التطبيق.",
    "footer.desc": "مدير كلمات مرور محلي بالكامل، مفتوح المصدر، يحفظ خصوصية بياناتك على جهازك.",
    "footer.colDocs": "المستندات",
    "footer.colRepo": "المشروع",
    "footer.securityDoc": "تفاصيل الأمان",
    "footer.benchmarksDoc": "قياسات الأداء",
    "footer.installDoc": "دليل التثبيت",
    "footer.changelog": "سجل التغييرات",
    "footer.releases": "جميع الإصدارات",
    "footer.issues": "الإبلاغ عن مشكلة",
  },
  en: {
    "nav.skip": "Skip to content",
    "nav.features": "Features",
    "nav.security": "Security",
    "nav.downloads": "Downloads",
    "nav.faq": "FAQ",
    "nav.github": "GitHub Repo",
    "hero.title": "Offline password vault. Fast, encrypted, zero cloud.",
    "hero.subtitle": "Keep your passwords and payment cards encrypted on your device. A free, open-source desktop app with zero internet and zero tracking.",
    "hero.downloadBtn": "Download Kinana",
    "hero.viewGithub": "View on GitHub",
    "hero.platforms": "Available for Windows, macOS, and Linux",
    "proof.aes": "Authenticated encryption protecting vault integrity",
    "proof.argon": "64 MiB memory-hard key derivation against brute-force",
    "proof.zeroTitle": "Zero outbound connections",
    "proof.network": "Runs without servers, telemetry, or cloud sync",
    "proof.ramVal": "About 42 MB",
    "proof.ram": "Idle in background on Windows",
    "proof.securityLink": "Security details",
    "proof.benchmarksLink": "Performance benchmarks",
    "shot.zoomCue": "Enlarge",
    "features.heading": "Easy for everyday use, built to protect your data on your device.",
    "features.subheading": "Clear tools for organizing logins and bank cards across 22 languages natively on your machine.",
    "features.f1Title": "Organized services and instant search",
    "features.f1Body": "Switch cleanly between cover grid and compact list views across 128 service covers, with instant filtering and pinned essentials.",
    "features.f1Li1": "Pin priority services and reorder cleanly with live search",
    "features.f1Li2": "Unified keyboard shortcuts for both Arabic and English layouts",
    "features.f2Title": "Offline CSV and JSON import",
    "features.f2Body": "Bring accounts from browser or password manager exports offline and review every entry before encryption.",
    "features.f2Li1": "Automatic matching and grouping under matching services",
    "features.f2Li2": "Duplicate detection to avoid redundant records",
    "features.f3Title": "Payment cards and account recovery codes",
    "features.f3Body": "Dedicated payment cards for Mada, Visa, and Mastercard plus per-account 2FA recovery code fields with separate Copy and Reveal buttons.",
    "features.f3Li1": "Automatic clipboard clearing after 15 seconds across platforms",
    "features.f3Li2": "Windows Clipboard History (Win+V) exclusion flags",
    "features.f4Title": "Encrypted backups and vault recovery",
    "features.f4Body": "Export encrypted (.dat) backups to transfer offline between computers, and save your Vault Emergency Recovery Key in case you forget your master password.",
    "features.f4Li1": "Dedicated Vault Recovery Key distinct from per-account 2FA codes",
    "features.f4Li2": "Atomic writes protect against vault corruption during power loss",
    "features.f5Title": "Auto-Lock and memory protection",
    "features.f5Body": "Lock your vault automatically after 1 to 60 minutes of inactivity and clear keys from RAM on lock, with optional OS Auto-Unlock.",
    "features.f5Li1": "Auto-Lock pauses cleanly while you are actively typing",
    "features.f5Li2": "Immediate key memory wipe on lock, plus optional OS credential store unlock",
    "start.heading": "Start in three steps",
    "start.subheading": "Straightforward local setup with zero cloud accounts.",
    "start.s1Title": "Download for your system",
    "start.s1Body": "Get the Windows, macOS, or Linux package from the Downloads page.",
    "start.s2Title": "Create your vault",
    "start.s2Body": "Choose a strong master password and save your Vault Emergency Recovery Key offline.",
    "start.s3Title": "Add or import accounts",
    "start.s3Body": "Add logins and cards directly or import a browser CSV/JSON export offline.",
    "cta.title": "Ready to keep your passwords strictly on your device?",
    "cta.sub": "Download the latest release or review the security details before starting.",
    "cta.download": "Download Kinana",
    "cta.security": "Security details",
    "downloads.heading": "Downloads",
    "downloads.setupCol": "How to install",
    "downloads.verifySummary": "Verify Downloads",
    "downloads.verifyIntro": "Compare checksums to confirm your installer matches the official GitHub release.",
    "downloads.helpSummary": "Installation Help",
    "downloads.installGuideLink": "Full installation guide",
    "faq.heading": "Frequently Asked Questions",
    "faq.subheading": "Clear answers on offline privacy, vault recovery, encrypted backups, and installation.",
    "footer.desc": "Offline-first, open-source desktop password manager keeping your data on your device.",
    "footer.colDocs": "Documentation",
    "footer.colRepo": "Project",
    "footer.securityDoc": "Security details",
    "footer.benchmarksDoc": "Performance benchmarks",
    "footer.installDoc": "Installation guide",
    "footer.changelog": "Changelog",
    "footer.releases": "Releases",
    "footer.issues": "Report an Issue",
  },
};

const DOWNLOAD_OS_DATA = {
  windows: {
    subtitleAr: "تنزيلات <bdi dir=\"ltr\">Windows</bdi>",
    subtitleEn: "Windows Downloads",
    binariesColAr: "تنزيل كنانة لـ <bdi dir=\"ltr\">Windows</bdi>",
    binariesColEn: "Download Kinana for Windows",
    requirementsAr: "<strong>المتطلبات:</strong> <bdi dir=\"ltr\">Windows 10</bdi> أو <bdi dir=\"ltr\">Windows 11</bdi> (64 بت). يُثبّت <bdi dir=\"ltr\">WebView2</bdi> تلقائياً عند الحاجة.",
    requirementsEn: "<strong>Requirements:</strong> Windows 10 or Windows 11 (64-bit). Edge WebView2 Runtime is installed automatically if missing.",
    binaries: [
      {
        key: "kinana-windows-x64-setup.exe",
        titleAr: "مثبت <bdi dir=\"ltr\">Windows</bdi> (<bdi dir=\"ltr\">64-bit</bdi>)",
        titleEn: "Windows Installer (64-bit .exe)",
        noteAr: "ملف التثبيت القياسي لأنظمة Windows",
        noteEn: "Standard installer for Windows 10 and 11",
      },
    ],
    stepsAr: [
      "<strong>شغّل المثبّت</strong>افتح ملف <bdi dir=\"ltr\">.exe</bdi> واتبع خطوات الإعداد حتى يظهر التطبيق في قائمة ابدأ.",
      "<strong>تجاوز SmartScreen إن ظهر</strong>إذا ظهر تنبيه على النسخة غير الموقّعة تجارياً، اختر <bdi dir=\"ltr\">More info</bdi> ثم <bdi dir=\"ltr\">Run anyway</bdi>.",
    ],
    stepsEn: [
      "<strong>Run the installer</strong>Open the <bdi dir=\"ltr\">.exe</bdi> file and follow the setup wizard.",
      "<strong>If SmartScreen appears</strong>Click <em>More info</em> and then <em>Run anyway</em> after confirming the file came from GitHub.",
    ],
    helpAr: [
      "<div class=\"dl-help-callout\"><strong>تنبيه Windows SmartScreen:</strong> مشروع كنانة مفتوح المصدر ولا يحمل شهادة توقيع تجارية مدفوعة حالياً، لذلك قد يعرض النظام تنبيهاً على الملفات الجديدة غير الموقعة. تأكد من تنزيل الملف من GitHub والتحقق من بصمته عند الحاجة، ولا تعطّل حماية Windows Defender.</div>",
    ],
    helpEn: [
      "<div class=\"dl-help-callout\"><strong>Windows SmartScreen notice:</strong> Kinana is currently distributed without a paid commercial code-signing certificate, so Windows may flag new unsigned installers. Only accept if downloaded from official GitHub releases and never disable Windows Defender.</div>",
    ],
    commands: [
      {
        labelAr: "أمر التحقق في <bdi dir=\"ltr\">PowerShell</bdi>",
        labelEn: "PowerShell SHA-256 verify",
        code: "Get-FileHash -Algorithm SHA256 .\\kinana-windows-x64-setup.exe",
      },
      {
        labelAr: "البصمة المتوقعة (<bdi dir=\"ltr\">SHA-256</bdi>)",
        labelEn: "Expected SHA-256 checksum",
        assetHashKey: "kinana-windows-x64-setup.exe",
      },
    ],
  },
  macos: {
    subtitleAr: "تنزيلات <bdi dir=\"ltr\">macOS</bdi>",
    subtitleEn: "macOS Downloads",
    binariesColAr: "اختر نسخة جهازك",
    binariesColEn: "Choose your build",
    requirementsAr: "<strong>المتطلبات:</strong> <bdi dir=\"ltr\">macOS 10.15 (Catalina)</bdi> أو أحدث. النسخة موزّعة بتوقيع محلي (<bdi dir=\"ltr\">ad-hoc</bdi>) دون توثيق Apple المدفوع.",
    requirementsEn: "<strong>Requirements:</strong> macOS 10.15 (Catalina) or later. Distributed with ad-hoc bundle signing without commercial Apple notarization.",
    macHelperAr: "<details class=\"dl-mac-help\"><summary>كيف أعرف نوع معالج جهازي؟</summary><div class=\"dl-mac-help-body\">افتح قائمة <strong>Apple</strong> أعلى الشاشة واختر <strong>About This Mac</strong>: إذا ظهر بند <strong>Chip</strong> بمعالج <bdi dir=\"ltr\">Apple</bdi> (مثل <bdi dir=\"ltr\">M1 / M2 / M3...</bdi>) فاختر <bdi dir=\"ltr\">Apple Silicon</bdi>، وإذا ظهر بند <strong>Processor</strong> بمعالج <bdi dir=\"ltr\">Intel</bdi> فاختر <bdi dir=\"ltr\">Intel (x86_64)</bdi>.</div></details>",
    macHelperEn: "<details class=\"dl-mac-help\"><summary>How do I check my Mac's processor?</summary><div class=\"dl-mac-help-body\">Open the <strong>Apple menu</strong> and click <strong>About This Mac</strong>: if it lists a <strong>Chip</strong> (such as Apple M1/M2/M3...), choose <strong>Apple Silicon</strong>; if it lists an <strong>Intel Processor</strong>, choose <strong>Intel (x86_64)</strong>.</div></details>",
    binaries: [
      {
        key: "kinana-macos-arm64.dmg",
        titleAr: "<bdi dir=\"ltr\">Apple Silicon</bdi>",
        titleEn: "Apple Silicon (.dmg)",
        noteAr: "لأجهزة Mac بمعالجات Apple Silicon",
        noteEn: "For Macs with Apple Silicon chips",
      },
      {
        key: "kinana-macos-x64.dmg",
        titleAr: "<bdi dir=\"ltr\">Intel (x86_64)</bdi>",
        titleEn: "Intel x86_64 (.dmg)",
        noteAr: "لأجهزة Mac بمعالجات Intel",
        noteEn: "For Macs with Intel processors",
      },
    ],
    stepsAr: [
      "<strong>افتح ملف <bdi dir=\"ltr\">.dmg</bdi> واسحب التطبيق</strong>انقل أيقونة <bdi dir=\"ltr\">Kinana</bdi> إلى مجلد <bdi dir=\"ltr\">Applications</bdi>، ثم أخرج صورة القرص.",
      "<strong>شغّله من مجلد <bdi dir=\"ltr\">Applications</bdi></strong>لا تفتحه من داخل نافذة <bdi dir=\"ltr\">.dmg</bdi>؛ افتح مجلد التطبيقات ثم اضغط بالزر الأيمن على التطبيق واختر <bdi dir=\"ltr\">Open</bdi> في أول تشغيل.",
    ],
    stepsEn: [
      "<strong>Copy to Applications</strong>Open the <bdi dir=\"ltr\">.dmg</bdi>, drag Kinana to Applications, then eject the disk image.",
      "<strong>Open from Applications</strong>Do not launch from inside the mounted disk image. In Applications, right-click Kinana and select Open on first launch.",
    ],
    helpAr: [
      "<div class=\"dl-help-callout\"><strong>ملاحظة مهمة:</strong> تشغيل التطبيق مباشرة من داخل نافذة <bdi dir=\"ltr\">.dmg</bdi> يؤدي لرسالة خطأ مضللة تفيد بتلف الملف بسبب نظام القراءة فقط في macOS. انقله إلى Applications أولاً دائماً.</div>",
      "<p>إذا استمر حظر <strong>Gatekeeper</strong> لأن الحزمة غير موثقة لدى Apple، افتح <em>System Settings → Privacy &amp; Security → Open Anyway</em>. أما إذا تعذر الفتح تماماً عبر الواجهة، يمكن للمستخدمين المتقدمين إزالة سمة الحجر عن <strong>Kinana.app فقط</strong> عبر الطرفية (لا تعطل Gatekeeper للنظام):</p>",
    ],
    helpEn: [
      "<div class=\"dl-help-callout\"><strong>Important:</strong> Launching directly from inside the mounted read-only <bdi dir=\"ltr\">.dmg</bdi> image triggers App Translocation and a misleading \"damaged\" dialog. Always move Kinana to Applications first.</div>",
      "<p>If Gatekeeper still blocks first launch because the build is not Apple-notarized, use <em>System Settings → Privacy &amp; Security → Open Anyway</em>. Only if needed, advanced users can clear the quarantine attribute strictly on <strong>Kinana.app</strong> in Terminal (never disable Gatekeeper globally):</p>",
    ],
    helpCommand: {
      labelAr: "عند تعذر الفتح: إزالة الحجر عن <bdi dir=\"ltr\">Kinana.app</bdi> فقط",
      labelEn: "Troubleshooting only: clear quarantine on Kinana.app",
      code: "xattr -d com.apple.quarantine /Applications/Kinana.app",
    },
    commands: [
      {
        labelAr: "التحقق عبر <bdi dir=\"ltr\">shasum</bdi>",
        labelEn: "Verify with shasum",
        code: "shasum -a 256 kinana-macos-arm64.dmg",
      },
      {
        labelAr: "بصمة <bdi dir=\"ltr\">Apple Silicon (SHA-256)</bdi>",
        labelEn: "Apple Silicon SHA-256",
        assetHashKey: "kinana-macos-arm64.dmg",
      },
      {
        labelAr: "بصمة <bdi dir=\"ltr\">Intel x86_64 (SHA-256)</bdi>",
        labelEn: "Intel x86_64 SHA-256",
        assetHashKey: "kinana-macos-x64.dmg",
      },
    ],
  },
  linux: {
    subtitleAr: "تنزيلات <bdi dir=\"ltr\">Linux</bdi>",
    subtitleEn: "Linux Downloads",
    binariesColAr: "اختر نسخة جهازك",
    binariesColEn: "Choose your build",
    requirementsAr: "<strong>المتطلبات:</strong> تتطلب حزمة <bdi dir=\"ltr\">.deb</bdi> مكتبات <bdi dir=\"ltr\">libwebkit2gtk-4.1-0</bdi> و<bdi dir=\"ltr\">libayatana-appindicator3-1</bdi>. وتحتاج نسخة <bdi dir=\"ltr\">.AppImage</bdi> مكتبة <bdi dir=\"ltr\">libfuse2</bdi> على <bdi dir=\"ltr\">Ubuntu 22.04+</bdi>.",
    requirementsEn: "<strong>Requirements:</strong> The <bdi dir=\"ltr\">.deb</bdi> package requires <bdi dir=\"ltr\">libwebkit2gtk-4.1-0</bdi> and <bdi dir=\"ltr\">libayatana-appindicator3-1</bdi>. The <bdi dir=\"ltr\">.AppImage</bdi> needs <bdi dir=\"ltr\">libfuse2</bdi> on Ubuntu 22.04+.",
    binaries: [
      {
        key: "kinana-linux-x64.deb",
        titleAr: "حزمة <bdi dir=\"ltr\">Debian / Ubuntu (.deb)</bdi>",
        titleEn: "Debian / Ubuntu (.deb)",
        noteAr: "لتوزيعات Debian وUbuntu وLinux Mint",
        noteEn: "For Debian, Ubuntu, and Linux Mint",
      },
      {
        key: "kinana-linux-x64.AppImage",
        titleAr: "نسخة مستقلة (<bdi dir=\"ltr\">.AppImage</bdi>)",
        titleEn: "Portable (.AppImage)",
        noteAr: "تعمل مباشرة على أغلب توزيعات 64 بت دون تثبيت",
        noteEn: "Runs directly on most 64-bit distributions without installation",
      },
    ],
    stepsAr: [
      {
        text: "<strong>لتثبيت حزمة <bdi dir=\"ltr\">.deb</bdi></strong>نفّذ أمر <bdi dir=\"ltr\">apt</bdi> لجلب الاعتماديات تلقائياً:",
        code: "sudo apt install ./kinana-linux-x64.deb",
      },
      {
        text: "<strong>لتشغيل <bdi dir=\"ltr\">.AppImage</bdi></strong>امنح الملف صلاحية التنفيذ ثم شغّله:",
        code: "chmod +x kinana-linux-x64.AppImage && ./kinana-linux-x64.AppImage",
      },
    ],
    stepsEn: [
      {
        text: "<strong>To install the .deb package</strong>Run via apt to resolve libraries automatically:",
        code: "sudo apt install ./kinana-linux-x64.deb",
      },
      {
        text: "<strong>To run .AppImage</strong>Mark as executable and run directly:",
        code: "chmod +x kinana-linux-x64.AppImage && ./kinana-linux-x64.AppImage",
      },
    ],
    helpAr: [
      "<div class=\"dl-help-callout\"><strong>ملاحظة لنظام Linux Mint:</strong> قد تتوقف نافذة المثبّت الرسومي <bdi dir=\"ltr\">gdebi-gtk</bdi> عن الاستجابة بسبب خلل في واجهة النظام نفسها. التثبيت عبر الطرفية (<bdi dir=\"ltr\">sudo apt install</bdi>) يتجنب هذه المشكلة تماماً.</div>",
    ],
    helpEn: [
      "<div class=\"dl-help-callout\"><strong>Linux Mint note:</strong> The graphical <bdi dir=\"ltr\">gdebi-gtk</bdi> installer can hang after install due to an upstream Mint issue. Installing via terminal (<bdi dir=\"ltr\">sudo apt install</bdi>) avoids this cleanly.</div>",
    ],
    commands: [
      {
        labelAr: "التحقق من البصمة عبر <bdi dir=\"ltr\">sha256sum</bdi>",
        labelEn: "Verify with sha256sum",
        code: "sha256sum -c SHA256SUMS.txt --ignore-missing",
      },
      {
        labelAr: "بصمة حزمة <bdi dir=\"ltr\">.deb (SHA-256)</bdi>",
        labelEn: "DEB SHA-256",
        assetHashKey: "kinana-linux-x64.deb",
      },
      {
        labelAr: "بصمة <bdi dir=\"ltr\">.AppImage (SHA-256)</bdi>",
        labelEn: "AppImage SHA-256",
        assetHashKey: "kinana-linux-x64.AppImage",
      },
    ],
  },
};

const state = {
  lang: document.documentElement.lang === "en" ? "en" : "ar",
  theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
  releaseTag: "v0.1.20",
  stars: 3,
  assets: JSON.parse(JSON.stringify(FALLBACK_ASSETS)),
  selectedOs: detectOsTab(),
};

let lastFocusedBeforeLightbox = null;

function detectOsTab() {
  const ua = (navigator.userAgent || "").toLowerCase();
  const platform = (navigator.platform || "").toLowerCase();
  if (ua.includes("mac") || platform.includes("mac")) return "macos";
  if (ua.includes("linux") && !ua.includes("android")) return "linux";
  return "windows";
}

function formatBytes(bytes) {
  if (!bytes || typeof bytes !== "number") return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function showToast(msg) {
  const toast = document.getElementById("toast");
  const msgEl = document.getElementById("toast-msg");
  if (!toast || !msgEl) return;
  msgEl.textContent = msg;
  toast.hidden = false;
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => {
    toast.hidden = true;
  }, 3800);
}

function copyTextWithFeedback(text, btn) {
  if (!navigator.clipboard || !text) return;
  navigator.clipboard.writeText(text).then(() => {
    showToast(state.lang === "ar" ? "تم النسخ إلى الحافظة" : "Copied to clipboard");
    if (!btn) return;
    const origHtml = btn.getAttribute("data-orig-html") || btn.innerHTML;
    if (!btn.getAttribute("data-orig-html")) btn.setAttribute("data-orig-html", origHtml);
    btn.classList.add("copied");
    btn.innerHTML = `<svg class="icon-xs copy-check-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span>${state.lang === "ar" ? "نُسخ" : "Copied"}</span>`;
    clearTimeout(btn._copyTimer);
    btn._copyTimer = setTimeout(() => {
      btn.classList.remove("copied");
      btn.innerHTML = origHtml;
    }, 1800);
  }).catch(() => {});
}

function makeCopyIconBtn(textToCopy) {
  const copyBtn = document.createElement("button");
  copyBtn.type = "button";
  copyBtn.className = "copy-mini-btn";
  copyBtn.setAttribute("aria-label", state.lang === "ar" ? "نسخ الأمر" : "Copy command");
  copyBtn.innerHTML = '<svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
  copyBtn.addEventListener("click", () => copyTextWithFeedback(textToCopy, copyBtn));
  return copyBtn;
}

function renderCommandCard(c) {
  const card = document.createElement("div");
  card.className = "dl-cmd-card";
  const isAr = state.lang === "ar";
  const codeValue = c.assetHashKey ? (state.assets[c.assetHashKey]?.sha256 || "") : c.code;

  const head = document.createElement("div");
  head.className = "dl-cmd-head";

  const lbl = document.createElement("span");
  lbl.className = "dl-cmd-label";
  lbl.innerHTML = isAr ? c.labelAr : c.labelEn;

  head.appendChild(lbl);
  head.appendChild(makeCopyIconBtn(codeValue));

  const codeEl = document.createElement("code");
  codeEl.className = "dl-cmd-code";
  codeEl.setAttribute("dir", "ltr");
  codeEl.textContent = codeValue;

  card.appendChild(head);
  card.appendChild(codeEl);
  return card;
}

function renderI18n() {
  const dict = I18N[state.lang];
  const isAr = state.lang === "ar";
  document.documentElement.lang = state.lang;
  document.documentElement.dir = isAr ? "rtl" : "ltr";

  const pageKey = document.body.getAttribute("data-page") || "home";
  if (PAGE_META[pageKey] && PAGE_META[pageKey][state.lang]) {
    const meta = PAGE_META[pageKey][state.lang];
    document.title = meta.title;
    const descEl = document.querySelector('meta[name="description"]');
    if (descEl) descEl.setAttribute("content", meta.desc);
  }

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const key = el.getAttribute("data-i18n-html");
    if (dict[key]) el.innerHTML = dict[key];
  });

  document.querySelectorAll("[data-lang-block]").forEach((el) => {
    el.hidden = el.getAttribute("data-lang-block") !== state.lang;
  });

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    const active = btn.getAttribute("data-set-lang") === state.lang;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-pressed", active ? "true" : "false");
  });

  const navEl = document.querySelector(".nav-inner");
  if (navEl) navEl.setAttribute("aria-label", isAr ? "التنقل الرئيسي" : "Main navigation");
  const brandEl = document.querySelector(".nav-start .brand");
  if (brandEl) brandEl.setAttribute("aria-label", isAr ? "كنانة الرئيسية" : "Kinana Home");
  const ghPill = document.querySelector(".gh-pill");
  if (ghPill) ghPill.setAttribute("aria-label", isAr ? "مستودع كنانة على GitHub" : "Kinana repository on GitHub");
  const langGroup = document.querySelector(".lang-switch");
  if (langGroup) langGroup.setAttribute("aria-label", isAr ? "اختيار اللغة" : "Language selector");
  const themeBtn = document.getElementById("theme-toggle");
  if (themeBtn) themeBtn.setAttribute("aria-label", isAr ? "تبديل المظهر الداكن والفاتح" : "Toggle dark or light theme");
  const menuBtn = document.getElementById("mobile-menu-toggle");
  if (menuBtn) menuBtn.setAttribute("aria-label", isAr ? "القائمة" : "Menu");
  const dlTabsEl = document.querySelector(".dl-tabs");
  if (dlTabsEl) dlTabsEl.setAttribute("aria-label", isAr ? "اختيار نظام التشغيل" : "Operating system");
  const lb = document.getElementById("lightbox");
  if (lb) lb.setAttribute("aria-label", isAr ? "عارض لقطات الشاشة" : "Screenshot viewer");
  const lbClose = document.getElementById("lightbox-close");
  if (lbClose) lbClose.setAttribute("aria-label", isAr ? "إغلاق عارض الصور" : "Close screenshot viewer");

  document.querySelectorAll(".frame-zoom-trigger").forEach((btn) => {
    btn.setAttribute("aria-label", isAr ? "تكبير لقطة الشاشة" : "Enlarge screenshot");
  });

  document.querySelectorAll("[data-shot-key]").forEach((img) => {
    const k = img.getAttribute("data-shot-key");
    if (!k) return;
    img.src = `./assets/screenshots/${k}-${state.lang}.png`;
    if (SHOT_ALT[state.lang] && SHOT_ALT[state.lang][k]) {
      img.alt = SHOT_ALT[state.lang][k];
    }
    const dimEntry = SHOT_DIMS[k];
    if (dimEntry) {
      const d = dimEntry[state.lang] || dimEntry;
      if (d && d.w && d.h) {
        img.width = d.w;
        img.height = d.h;
      }
    }
  });

  const toastEl = document.getElementById("toast");
  if (toastEl) toastEl.hidden = true;

  renderFooterBottom();
  renderReleaseMetadata();
  renderDownloadsPage();
  renderFaq();
}

function renderFooterBottom() {
  const el = document.getElementById("footer-bottom-text");
  if (!el) return;
  const link = `<a href="https://github.com/A-ALOSIME" target="_blank" rel="noopener noreferrer" class="footer-author-link">${state.lang === "ar" ? "أحمد" : "Ahmad"}</a>`;
  el.innerHTML =
    state.lang === "ar"
      ? `مفتوح المصدر برخصة MIT. تطوير ${link}`
      : `Open source under the MIT License. By ${link}`;
}

function renderDownloadsPage() {
  const binContainer = document.getElementById("dl-binaries-list");
  const binTitleEl = document.getElementById("dl-binaries-title");
  const stepsContainer = document.getElementById("dl-steps-list");
  const reqEl = document.getElementById("dl-requirements");
  const macHelperEl = document.getElementById("dl-mac-helper");
  const verifyCommandsEl = document.getElementById("dl-verify-commands");
  const helpContentEl = document.getElementById("dl-help-content");
  const checksumLinkEl = document.getElementById("dl-checksums-file");
  const subEl = document.getElementById("dl-os-subtitle");
  if (!binContainer || !stepsContainer) return;

  const isAr = state.lang === "ar";
  const osSpec = DOWNLOAD_OS_DATA[state.selectedOs] || DOWNLOAD_OS_DATA.windows;

  document.querySelectorAll("[data-dl-os]").forEach((btn) => {
    const active = btn.getAttribute("data-dl-os") === state.selectedOs;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });

  if (subEl) {
    const label = isAr ? osSpec.subtitleAr : osSpec.subtitleEn;
    subEl.innerHTML = isAr
      ? `${label} (<bdi dir="ltr">${state.releaseTag}</bdi>)`
      : `${label} (${state.releaseTag})`;
  }

  if (binTitleEl) {
    binTitleEl.innerHTML = isAr ? osSpec.binariesColAr : osSpec.binariesColEn;
  }

  // Installers Column: non-nested div cards with discrete Download button
  binContainer.innerHTML = "";
  osSpec.binaries.forEach((b) => {
    const asset = state.assets[b.key] || FALLBACK_ASSETS[b.key];

    const card = document.createElement("div");
    card.className = "dl-binary-card";

    const info = document.createElement("div");
    info.className = "dl-binary-info";

    const name = document.createElement("span");
    name.className = "dl-binary-name";
    name.innerHTML = isAr ? b.titleAr : b.titleEn;

    const note = document.createElement("span");
    note.className = "dl-binary-note";
    note.textContent = isAr ? b.noteAr : b.noteEn;

    const meta = document.createElement("span");
    meta.className = "dl-binary-meta";
    meta.setAttribute("dir", "ltr");
    meta.textContent = `${b.key} · ${formatBytes(asset.size)}`;

    info.appendChild(name);
    info.appendChild(note);
    info.appendChild(meta);

    const dlBtn = document.createElement("a");
    dlBtn.className = "btn btn-primary btn-sm dl-card-btn";
    dlBtn.href = asset.url;
    dlBtn.setAttribute("download", "");
    dlBtn.setAttribute("data-asset-name", b.key);
    dlBtn.innerHTML = `<svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg><span>${isAr ? "تنزيل" : "Download"}</span>`;

    card.appendChild(info);
    card.appendChild(dlBtn);
    binContainer.appendChild(card);
  });

  if (reqEl) {
    reqEl.innerHTML = isAr ? osSpec.requirementsAr : osSpec.requirementsEn;
  }

  if (macHelperEl) {
    const macHtml = isAr ? osSpec.macHelperAr : osSpec.macHelperEn;
    macHelperEl.hidden = !macHtml;
    macHelperEl.innerHTML = macHtml || "";
  }

  // How to Install Column: Single clean panel with concise numbered <ol>
  stepsContainer.innerHTML = "";
  const panel = document.createElement("div");
  panel.className = "dl-steps-panel";
  const ol = document.createElement("ol");
  ol.className = "dl-steps-ol";

  const stepsArr = isAr ? osSpec.stepsAr : osSpec.stepsEn;
  stepsArr.forEach((step) => {
    const li = document.createElement("li");
    if (typeof step === "string") {
      li.innerHTML = step;
    } else {
      const span = document.createElement("div");
      span.innerHTML = step.text;
      li.appendChild(span);

      const codeRow = document.createElement("div");
      codeRow.className = "dl-step-code-row";
      const codeEl = document.createElement("code");
      codeEl.className = "dl-cmd-code";
      codeEl.setAttribute("dir", "ltr");
      codeEl.textContent = step.code;
      codeRow.appendChild(codeEl);
      codeRow.appendChild(makeCopyIconBtn(step.code));
      li.appendChild(codeRow);
    }
    ol.appendChild(li);
  });
  panel.appendChild(ol);
  stepsContainer.appendChild(panel);

  // Separate Expandable 1: Verify Downloads
  if (checksumLinkEl) {
    const sumAsset = state.assets["SHA256SUMS.txt"] || FALLBACK_ASSETS["SHA256SUMS.txt"];
    checksumLinkEl.href = sumAsset.url;
    checksumLinkEl.setAttribute("data-asset-name", "SHA256SUMS.txt");
    checksumLinkEl.innerHTML = isAr
      ? 'تنزيل ملف <bdi dir="ltr">SHA256SUMS.txt</bdi>'
      : 'Download SHA256SUMS.txt';
  }

  if (verifyCommandsEl) {
    verifyCommandsEl.innerHTML = "";
    osSpec.commands.forEach((c) => verifyCommandsEl.appendChild(renderCommandCard(c)));
  }

  // Separate Expandable 2: Installation Help
  if (helpContentEl) {
    helpContentEl.innerHTML = "";
    const parts = isAr ? osSpec.helpAr : osSpec.helpEn;
    if (parts && parts.length) {
      parts.forEach((htmlStr) => {
        const div = document.createElement("div");
        div.innerHTML = htmlStr;
        helpContentEl.appendChild(div);
      });
    }
    if (osSpec.helpCommand) {
      helpContentEl.appendChild(renderCommandCard(osSpec.helpCommand));
    }
  }
}

function renderReleaseMetadata() {
  const heroMeta = document.getElementById("hero-meta-text");
  if (heroMeta) {
    if (state.lang === "ar") {
      heroMeta.innerHTML = `الإصدار <bdi dir="ltr">${state.releaseTag}</bdi> · مجاني ومفتوح المصدر برخصة MIT`;
    } else {
      heroMeta.textContent = `Release ${state.releaseTag} · Free & Open Source (MIT)`;
    }
  }

  const starsEl = document.getElementById("gh-stars-count");
  if (starsEl) starsEl.textContent = String(state.stars);
  const drawerStarsEl = document.getElementById("drawer-stars-count");
  if (drawerStarsEl) drawerStarsEl.textContent = `★ ${state.stars}`;
  const inlineStarsEl = document.getElementById("hero-star-inline");
  if (inlineStarsEl) inlineStarsEl.textContent = `★ ${state.stars}`;
}

function renderFaq() {
  const container = document.getElementById("faq-list");
  if (!container) return;
  container.innerHTML = "";
  const items = FAQ_DATA[state.lang];
  items.forEach((item, idx) => {
    const details = document.createElement("details");
    details.className = "faq-item";
    if (idx === 0) details.open = true;

    const summary = document.createElement("summary");
    summary.className = "faq-question";

    const qSpan = document.createElement("span");
    qSpan.textContent = item.q;

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "icon-sm faq-chevron");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "2");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");
    const poly = document.createElementNS("http://www.w3.org/2000/svg", "polyline");
    poly.setAttribute("points", "6 9 12 15 18 9");
    icon.appendChild(poly);

    summary.appendChild(qSpan);
    summary.appendChild(icon);

    const ans = document.createElement("div");
    ans.className = "faq-answer";
    ans.innerHTML = item.a;

    details.appendChild(summary);
    details.appendChild(ans);
    container.appendChild(details);
  });
}

async function hydrateFromGitHub() {
  try {
    const [repoRes, relRes] = await Promise.all([
      fetch(REPO_API, { headers: { Accept: "application/vnd.github+json" } }),
      fetch(LATEST_RELEASE_API, { headers: { Accept: "application/vnd.github+json" } }),
    ]);

    if (repoRes.ok) {
      const repoJson = await repoRes.json();
      if (typeof repoJson.stargazers_count === "number") {
        state.stars = repoJson.stargazers_count;
      }
    }

    if (relRes.ok) {
      const relJson = await relRes.json();
      if (relJson.tag_name) {
        state.releaseTag = relJson.tag_name;
      }
      if (Array.isArray(relJson.assets)) {
        relJson.assets.forEach((ghAsset) => {
          if (state.assets[ghAsset.name]) {
            state.assets[ghAsset.name].url = ghAsset.browser_download_url;
            state.assets[ghAsset.name].size = ghAsset.size;
            if (ghAsset.digest && typeof ghAsset.digest === "string") {
              state.assets[ghAsset.name].sha256 = ghAsset.digest.replace(/^sha256:/, "");
            }
          }
        });
      }
    }

    renderReleaseMetadata();
    renderDownloadsPage();
  } catch {
    // Fallback URLs and static release metadata remain intact
  }
}

function setBackgroundInert(isInert) {
  ["navbar", "main-content"].forEach((id) => {
    const el = document.getElementById(id);
    if (!el) return;
    if (isInert) {
      el.setAttribute("aria-hidden", "true");
      el.inert = true;
    } else {
      el.removeAttribute("aria-hidden");
      el.inert = false;
    }
  });
  const footer = document.querySelector("footer.footer");
  if (footer) {
    if (isInert) {
      footer.setAttribute("aria-hidden", "true");
      footer.inert = true;
    } else {
      footer.removeAttribute("aria-hidden");
      footer.inert = false;
    }
  }
}

function openLightbox(src, alt, triggerEl) {
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCap = document.getElementById("lightbox-caption");
  const closeBtn = document.getElementById("lightbox-close");
  if (!lb || !lbImg) return;

  lastFocusedBeforeLightbox = triggerEl || document.activeElement;
  lbImg.src = src;
  lbImg.alt = alt || "";
  if (lbCap) lbCap.textContent = alt || "";

  lb.hidden = false;
  document.body.style.overflow = "hidden";
  setBackgroundInert(true);

  requestAnimationFrame(() => {
    closeBtn?.focus();
  });
}

function closeLightbox() {
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  if (!lb || lb.hidden) return;
  lb.hidden = true;
  document.body.style.overflow = "";
  setBackgroundInert(false);
  if (lbImg) lbImg.removeAttribute("src");

  const toRestore = lastFocusedBeforeLightbox;
  lastFocusedBeforeLightbox = null;
  if (toRestore && typeof toRestore.focus === "function") {
    toRestore.focus();
  }
}

function initEvents() {
  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const next = btn.getAttribute("data-set-lang");
      if (next !== "ar" && next !== "en") return;
      state.lang = next;
      try { localStorage.setItem("kinana_site_lang", state.lang); } catch {}
      renderI18n();
    });
  });

  document.getElementById("theme-toggle")?.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    document.documentElement.classList.toggle("dark", state.theme === "dark");
    try { localStorage.setItem("kinana_site_theme", state.theme); } catch {}
  });

  document.querySelectorAll("[data-dl-os]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedOs = btn.getAttribute("data-dl-os") || "windows";
      renderDownloadsPage();
    });
  });

  const mobileBtn = document.getElementById("mobile-menu-toggle");
  const mobileDrawer = document.getElementById("mobile-drawer");
  mobileBtn?.addEventListener("click", () => {
    const next = mobileDrawer.hidden;
    mobileDrawer.hidden = !next;
    mobileBtn.setAttribute("aria-expanded", next ? "true" : "false");
  });
  mobileDrawer?.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      mobileDrawer.hidden = true;
      mobileBtn?.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", (e) => {
    const dlLink = e.target.closest("[data-asset-name]");
    if (!dlLink) return;
    const file = dlLink.getAttribute("data-asset-name");
    const msg =
      state.lang === "ar"
        ? `بدأ تنزيل ${file} (${state.releaseTag}) مباشرة من GitHub...`
        : `Starting direct download of ${file} (${state.releaseTag}) from GitHub...`;
    showToast(msg);
  });

  document.getElementById("hero-frame-zoom")?.addEventListener("click", (e) => {
    const btn = e.currentTarget;
    const img = document.getElementById("hero-screenshot-img");
    if (img) openLightbox(img.src, img.alt, btn);
  });
  document.querySelectorAll("[data-shot-zoom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const img = btn.querySelector("img");
      if (img) openLightbox(img.src, img.alt, btn);
    });
  });
  document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
  document.getElementById("lightbox")?.addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeLightbox();
  });

  document.addEventListener("keydown", (e) => {
    const lb = document.getElementById("lightbox");
    if (!lb || lb.hidden) return;

    if (e.key === "Escape") {
      e.preventDefault();
      closeLightbox();
      return;
    }

    if (e.key === "Tab") {
      const focusables = Array.from(
        lb.querySelectorAll('button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => !el.hidden && el.getClientRects().length > 0);
      if (focusables.length === 0) return;

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first || !lb.contains(document.activeElement)) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last || !lb.contains(document.activeElement)) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  });
}

renderI18n();
initEvents();
hydrateFromGitHub();
