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

const FAQ_DATA = {
  ar: [
    {
      q: "هل تطبيق كنانة يعمل بدون إنترنت فعلاً؟",
      a: "نعم. التطبيق لا يضم أي شيفرات اتصال شبكية ولا أدوات تتبع أو إحصائيات. لا يفتح أي اتصال بالخارج ولا يتعامل مع خوادم سحابية، وتبقى بياناتك ومفاتيحك على جهازك فقط.",
    },
    {
      q: "ماذا أفعل لو نسيت كلمة المرور الرئيسية؟",
      a: "بما أن كنانة محلي بالكامل ولا يعتمد على خوادم، فلا توجد طريقة لإرسال بريد استعادة. في هذه الحالة تستخدم <strong>مفتاح استرداد الطوارئ</strong> الذي حفظته عند إنشاء الخزنة. ولو فقدت المفتاح أيضاً، يمكنك اختيار <strong>بدء خزنة جديدة</strong> (بعد كتابة <code>RESET</code> للتأكيد) لحذف الخزنة المقفلة والبدء من جديد مع بقاء النسخ الاحتياطية الخارجية (<code>.dat</code>) محفوظة.",
    },
    {
      q: "كيف أنقل خزنتي إلى جهاز كمبيوتر آخر؟",
      a: "من داخل التطبيق ادخل إلى <strong>الإعدادات ← النسخ الاحتياطي والتصدير</strong> وصدّر ملف الخزنة المشفر (<code>.dat</code>)، ثم انقله عبر USB أو الشبكة المحلية للجهاز الآخر واختر <strong>استيراد خزنة</strong> بكلمة المرور الرئيسية نفسها.",
    },
    {
      q: "لماذا يظهر تنبيه Windows SmartScreen عند تشغيل ملف التثبيت؟",
      a: "لأن كنانة مشروع مفتوح المصدر يُوزّع حالياً بدون شهادة توقيع رقمية مدفوعة، فيُظهر ويندوز تنبيهاً احترازياً على الملفات الجديدة غير الموقّعة تجارياً. تأكد أن التحميل من GitHub الرسمي وطابق بصمة <code>SHA256SUMS.txt</code>، ثم اختر <strong>More info ← Run anyway</strong>.",
    },
    {
      q: "لماذا يعرض نظام ماك رسالة تحذير أو أن التطبيق من مطور غير معروف؟",
      a: "نسخة ماك موقّعة محلياً فقط بدون توثيق Apple Developer ID مدفوع. لا تفتح التطبيق من داخل ملف <code>.dmg</code> مباشرة؛ اسحبه إلى مجلد <strong>Applications</strong> ثم أخرج القرص، واضغط بالزر الأيمن ← <strong>Open</strong> (أو عبر إعدادات الخصوصية والأمان ← Open Anyway).",
    },
    {
      q: "ما التشفير المستخدم لحماية البيانات؟",
      a: "يعتمد كنانة على <code>Argon2id</code> (ذاكرة 64 MiB و3 دورات و4 مسارات) لاشتقاق المفتاح من كلمة المرور، مع تشفير <code>AES-256-GCM</code> وحماية الترويسة عبر <code>AAD</code> في صيغة <code>PORTVLT1</code>، ومسح فوري للذاكرة عبر <code>Zeroize</code> في Rust عند القفل.",
    },
    {
      q: "كيف يعمل القفل التلقائي (Auto-Lock)؟",
      a: "يراقب التطبيق النشاط داخل النافذة ويقفل الخزنة تلقائياً ويمسح المفاتيح من الذاكرة بعد المدة التي تحددها (من دقيقة إلى 60 دقيقة). وإذا كنت تكتب داخل أي نموذج فلن يقفل حتى تنتهي.",
    },
    {
      q: "هل كنانة مجاني ومفتوح المصدر؟",
      a: "نعم، التطبيق مجاني بالكامل ومفتوح المصدر برخصة <code>MIT</code>؛ يمكنك الاطلاع على الكود كاملاً أو بناؤه بنفسك عبر مستودع المشروع على GitHub.",
    },
  ],
  en: [
    {
      q: "Is Kinana really 100% offline?",
      a: "Yes. Kinana contains zero networking code, zero analytics SDKs, and zero telemetry. It never opens outbound sockets or contacts remote servers. All credentials and keys stay strictly on your workstation.",
    },
    {
      q: "What happens if I forget my master password?",
      a: "Because Kinana uses no cloud servers, there is no email password reset. You unlock using the <strong>Emergency Recovery Key</strong> generated when creating your vault. If you lose both, use <strong>Start a New Vault</strong> (confirming <code>RESET</code>) to clear the locked local vault while keeping external <code>.dat</code> backups intact.",
    },
    {
      q: "How do I transfer my vault to another computer?",
      a: "Open <strong>Settings → Backup &amp; Export</strong> in Kinana to export an AES-256-GCM encrypted <code>.dat</code> file, copy it via USB or local share to your other device, and select <strong>Import Existing Vault</strong> with your master password.",
    },
    {
      q: "Why might Windows SmartScreen show a warning on the installer?",
      a: "Kinana is an independent open-source project distributed without a commercial code-signing certificate. Always download from the official GitHub repository, verify against <code>SHA256SUMS.txt</code>, and click <strong>More info → Run anyway</strong>.",
    },
    {
      q: "Why does macOS show an unverified developer or 'damaged' dialog?",
      a: "macOS builds use ad-hoc signing without a paid Apple Developer ID certificate. Drag Kinana from the mounted <code>.dmg</code> into <strong>Applications</strong>, eject the disk image, then right-click → <strong>Open</strong> (or allow via System Settings → Privacy &amp; Security → Open Anyway).",
    },
    {
      q: "Which cryptographic algorithms protect my vault?",
      a: "Key derivation uses <code>Argon2id</code> (64 MiB memory, 3 iterations, 4 threads), payload encryption uses <code>AES-256-GCM</code> with <code>AAD</code> protecting the 66-byte <code>PORTVLT1</code> header, and Rust <code>Zeroize</code> wipes sensitive memory on lock.",
    },
    {
      q: "How does the Auto-Lock timer work?",
      a: "Kinana monitors activity inside the desktop window and locks automatically after your chosen timeout (1 to 60 minutes), pausing cleanly whenever you are actively typing inside a form.",
    },
    {
      q: "Is Kinana free and open source?",
      a: "Yes. Kinana is released under the permissive <code>MIT</code> License. You can inspect the source code, build it locally, or contribute on GitHub.",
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
    "hero.title": "خزنة كلمات مرور محلية. آمنة، سريعة، وبدون سحابة.",
    "hero.subtitle": "تطبيق مكتبي مفتوح المصدر مبني بـ Rust وTauri 2 وReact. يحفظ كلمات مرورك وبطاقاتك البنكية مشفرةً على جهازك فقط بتشفير AES-256-GCM وArgon2id، بدون خوادم وبدون تتبع.",
    "hero.downloadBtn": "تنزيل التطبيق",
    "hero.viewGithub": "المشروع على GitHub",
    "proof.aes": "تشفير معتمد يحمي بيانات الخزنة وترويستها من أي عبث",
    "proof.argon": "اشتقاق مفاتيح بذاكرة 64 MiB يصعّب محاولات التخمين",
    "proof.network": "أي اتصال بالشبكة، لا تتبع، لا إعلانات، ولا رفع للسحابة",
    "proof.ram": "حجم الذاكرة في الخلفية بفضل التحرير التلقائي على ويندوز",
    "features.heading": "خصوصية كاملة على جهازك. سرعة ووضوح في كل تفصيل.",
    "features.subheading": "واجهة مصممة للاستخدام اليومي، تدعم العربية من الأساس إلى جانب 21 لغة أخرى.",
    "features.f1Title": "كل حساباتك مرتبة وواضحة أمامك",
    "features.f1Body": "رتّب حساباتك في بطاقات أنيقة تضم 128 خدمة جاهزة محلية وعالمية مثل أبشر ونفاذ وتوكلنا ومصرف الراجحي وGitHub، مع التبديل بين العرض الشبكي والقائمة، والتثبيت، والتكبير، وإعادة الترتيب بالسحب.",
    "features.f1Li1": "استيراد مباشر لحساباتك من ملفات CSV وJSON بدون إنترنت",
    "features.f1Li2": "فرز تلقائي للخدمات واكتشاف الحسابات المكررة قبل حفظها وتشفيرها",
    "features.f1Li3": "بحث فوري واختصارات لوحة مفاتيح موحدة للعربية والإنجليزية",
    "features.f2Title": "بطاقاتك البنكية بتحكم كامل وأمان أعلى",
    "features.f2Body": "بطاقات دفع مخصصة تتعرف تلقائياً على مدى وVisa وMastercard، مع أزرار منفصلة للإظهار والنسخ لرقم البطاقة، ورمز الأمان CVV، والرقم السري PIN.",
    "features.f2Li1": "تفريغ الحافظة تلقائياً بعد 15 ثانية على جميع الأنظمة",
    "features.f2Li2": "منع تسجيل الأسرار المنسوخة في سجل الحافظة (Win+V) والمزامنة السحابية على ويندوز",
    "features.f2Li3": "مسح المفاتيح الحساسة من الذاكرة فور قفل الخزنة أو إغلاقها",
    "features.f3Title": "مفاتيح الاسترداد وحفظ آمن ضد انقطاع الكهرباء",
    "features.f3Body": "يعتمد كنانة على سجل عمليات ذري ونسخ احتياطية محلية تمنع تلف ملف الخزنة لو انقطع الجهاز فجأة، مع خانة واضحة لمفاتيح الاسترداد (2FA) لكل حساب.",
    "features.f3Li1": "صيغة ملف مشفرة (PORTVLT1) تتحقق من سلامة البيانات قبل فك التشفير",
    "features.f3Li2": "تصدير واستيراد نسخ احتياطية مشفرة بصيغة .dat لنقل بياناتك بين الأجهزة بأمان",
    "features.f3Li3": "مفتاح استرداد طوارئ مقنّع لا يظهر على الشاشة إلا بطلبك",
    "features.f4Title": "قفل تلقائي ذكي وخيار الفتح بدون كلمة مرور",
    "features.f4Body": "يقفل التطبيق الخزنة تلقائياً عند ترك الجهاز، ويتوقف المؤقت مؤقتاً أثناء كتابتك حتى لا يضيع عملك، مع إمكانية تفعيل الفتح السريع عبر مخزن النظام الآمن.",
    "features.f4Li1": "دعم أصيل لـ 22 لغة باتجاهين كاملين (من اليمين لليسار ومن اليسار لليمين)",
    "features.f4Li2": "تحديد مدة القفل التلقائي من دقيقة إلى 60 دقيقة أو أي مدة تناسبك",
    "features.f4Li3": "يعمل محلياً بالكامل بنواة Rust خفيفة بدون أي اعتماد على الإنترنت",
    "features.f5Title": "بوابة قفل سريعة بمفتاح طوارئ واستيراد فوري",
    "features.f5Body": "شاشة دخول هادئة تفتح خزنتك خلال أجزاء من الثانية باستخدام Argon2id، وتتيح لك استيراد نسخة .dat أو استعادة الخزنة بمفتاح الطوارئ عند الحاجة.",
    "features.f5Li1": "إخفاء أيقونات المتصفح الافتراضية داخل حقول كلمات المرور",
    "features.f5Li2": "تنبيهات تحقق مخصصة بكل لغة بدون رسائل المتصفح الإنجليزية",
    "features.f5Li3": "خيار بدء خزنة جديدة محمياً بتأكيد كتابي لمنع الحذف بالخطأ",
    "downloads.heading": "التنزيل",
    "downloads.binariesCol": "ملفات التثبيت",
    "downloads.setupCol": "التحقق والتثبيت",
    "downloads.installGuideLink": "دليل التثبيت والتحقق الكامل",
    "faq.heading": "الأسئلة الشائعة",
    "faq.subheading": "إجابات مباشرة حول التشفير المحلي، استرداد الخزنة، نقل البيانات، وتثبيت التطبيق.",
    "footer.desc": "مدير كلمات مرور محلي بالكامل، مفتوح المصدر، يحفظ خصوصية بياناتك على جهازك.",
    "footer.colDocs": "المستندات",
    "footer.colRepo": "المشروع",
    "footer.securityDoc": "بنية الأمان",
    "footer.benchmarksDoc": "اختبارات الأداء",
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
    "hero.title": "Offline-first password vault. Fast, encrypted, zero cloud.",
    "hero.subtitle": "An open-source desktop password manager built with Rust, Tauri 2, and React. Encrypts credentials and payment cards strictly on your device using AES-256-GCM and Argon2id.",
    "hero.downloadBtn": "Download Kinana",
    "hero.viewGithub": "View on GitHub",
    "proof.aes": "Authenticated encryption with AAD header integrity",
    "proof.argon": "64 MiB memory-hard key derivation against brute-force",
    "proof.network": "Outbound network sockets, telemetry, or cloud sync",
    "proof.ram": "Idle background working set with Win32 memory trimming",
    "features.heading": "Engineered for local sovereignty. Refined down to every secret field.",
    "features.subheading": "Every screen in Kinana runs strictly on your workstation, built natively for 22 languages with first-class RTL and LTR layouts.",
    "features.f1Title": "Visual service vault built for instant clarity",
    "features.f1Body": "Organize credentials under 128 studio-styled service covers spanning global platforms and regional essentials like Absher, Nafath, Tawakkalna, Al Rajhi, and GitHub. Switch between grid and list views, pin services, zoom smoothly, and drag to reorder.",
    "features.f1Li1": "Offline CSV & JSON importer for browsers and other password managers",
    "features.f1Li2": "Automatic service grouping and duplicate detection in RAM prior to encryption",
    "features.f1Li3": "Instant search and unified cross-layout keyboard shortcuts",
    "features.f2Title": "Payment cards with independent secret controls",
    "features.f2Body": "Dedicated banking card layout supporting Mada, Visa, and Mastercard detection, featuring independent Copy and Eye reveal buttons for card numbers, CVV codes, and card PINs.",
    "features.f2Li1": "Automatic primary clipboard clearing after ~15 seconds across platforms",
    "features.f2Li2": "Windows Clipboard History (Win+V) and cloud clipboard exclusion flags",
    "features.f2Li3": "Instant Rust Zeroize memory scrubbing upon locking or exit",
    "features.f3Title": "Crash-safe journaling & emergency recovery",
    "features.f3Body": "Write-ahead transaction journaling (.journal) and automatic safety backups guard your vault against sudden power loss, paired with dedicated 2FA recovery key storage per account.",
    "features.f3Li1": "Hardened binary vault format (PORTVLT1) verified via 66-byte AAD headers",
    "features.f3Li2": "Portable AES-256-GCM encrypted .dat backups for offline device transfer",
    "features.f3Li3": "Masked Emergency Recovery Key revealed only on explicit user action",
    "features.f4Title": "Smart Auto-Lock & native OS Auto-Unlock",
    "features.f4Body": "Inactivity monitoring locks your vault automatically while pausing cleanly whenever you are actively typing in forms, plus optional passwordless Auto-Unlock via Windows Credential Manager or Linux Secret Service.",
    "features.f4Li1": "22 native languages with dedicated RTL and LTR support",
    "features.f4Li2": "Flexible Auto-Lock timeout (1 to 60 minutes or custom duration)",
    "features.f4Li3": "Isolated 3.02 MB Rust core with zero network dependencies",
    "features.f5Title": "Fast local unlock with emergency recovery",
    "features.f5Body": "A calm authentication screen powered by background Argon2id key derivation, giving instant access to .dat backup import and Emergency Recovery Key restoration.",
    "features.f5Li1": "Native browser password-reveal icons suppressed for visual consistency",
    "features.f5Li2": "Localized inline validation across all 22 supported languages",
    "features.f5Li3": "Confirmation-guarded Start a New Vault reset flow",
    "downloads.heading": "Downloads",
    "downloads.binariesCol": "BINARIES",
    "downloads.setupCol": "VERIFICATION & SETUP",
    "downloads.installGuideLink": "Installation & verification guide",
    "faq.heading": "Frequently Asked Questions",
    "faq.subheading": "Clear answers on offline guarantees, emergency recovery, local backups, and desktop installation.",
    "footer.desc": "Offline-first, open-source desktop password manager built for local data sovereignty.",
    "footer.colDocs": "Documentation",
    "footer.colRepo": "Project",
    "footer.securityDoc": "Security Architecture",
    "footer.benchmarksDoc": "Performance Benchmarks",
    "footer.installDoc": "Installation Guide",
    "footer.changelog": "Changelog",
    "footer.releases": "Releases",
    "footer.issues": "Report an Issue",
  },
};

const DOWNLOAD_OS_DATA = {
  windows: {
    subtitleAr: "تنزيلات ويندوز",
    subtitleEn: "Windows Downloads",
    binaries: [
      { key: "kinana-windows-x64-setup.exe", titleAr: "مثبت ويندوز (EXE)", titleEn: "EXE (Installer)" },
      { key: "SHA256SUMS.txt", titleAr: "ملف التحقق (SHA256SUMS.txt)", titleEn: "Checksums (SHA256SUMS.txt)" },
    ],
    commands: [
      {
        labelAr: "التحقق عبر PowerShell",
        labelEn: "POWERSHELL VERIFY",
        code: "Get-FileHash -Algorithm SHA256 .\\kinana-windows-x64-setup.exe",
      },
      {
        labelAr: "بصمة SHA-256 للمثبت",
        labelEn: "SHA-256 CHECKSUM",
        assetHashKey: "kinana-windows-x64-setup.exe",
      },
    ],
  },
  macos: {
    subtitleAr: "تنزيلات ماك",
    subtitleEn: "macOS Downloads",
    binaries: [
      { key: "kinana-macos-arm64.dmg", titleAr: "Apple Silicon (DMG)", titleEn: "Apple Silicon (DMG)" },
      { key: "kinana-macos-x64.dmg", titleAr: "Intel x64 (DMG)", titleEn: "Intel x64 (DMG)" },
      { key: "SHA256SUMS.txt", titleAr: "ملف التحقق (SHA256SUMS.txt)", titleEn: "Checksums (SHA256SUMS.txt)" },
    ],
    commands: [
      {
        labelAr: "تخطي الحجر بعد النقل إلى Applications",
        labelEn: "TERMINAL QUARANTINE CLEAR",
        code: "xattr -d com.apple.quarantine /Applications/Kinana.app",
      },
      {
        labelAr: "بصمة SHA-256 (Apple Silicon)",
        labelEn: "SHA-256 (ARM64)",
        assetHashKey: "kinana-macos-arm64.dmg",
      },
      {
        labelAr: "بصمة SHA-256 (Intel x64)",
        labelEn: "SHA-256 (X64)",
        assetHashKey: "kinana-macos-x64.dmg",
      },
    ],
  },
  linux: {
    subtitleAr: "تنزيلات لينكس",
    subtitleEn: "Linux Downloads",
    binaries: [
      { key: "kinana-linux-x64.deb", titleAr: "حزمة Debian / Ubuntu (.deb)", titleEn: "DEB Package (.deb)" },
      { key: "kinana-linux-x64.AppImage", titleAr: "حزمة مستقلة (.AppImage)", titleEn: "AppImage (Universal)" },
      { key: "SHA256SUMS.txt", titleAr: "ملف التحقق (SHA256SUMS.txt)", titleEn: "Checksums (SHA256SUMS.txt)" },
    ],
    commands: [
      {
        labelAr: "التثبيت على Debian / Ubuntu",
        labelEn: "APT INSTALL",
        code: "sudo apt install ./kinana-linux-x64.deb",
      },
      {
        labelAr: "تشغيل AppImage مباشرة",
        labelEn: "APPIMAGE RUN",
        code: "chmod +x kinana-linux-x64.AppImage && ./kinana-linux-x64.AppImage",
      },
      {
        labelAr: "التحقق من البصمة",
        labelEn: "VERIFY CHECKSUM",
        code: "sha256sum -c SHA256SUMS.txt --ignore-missing",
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

function renderI18n() {
  const dict = I18N[state.lang];
  document.documentElement.lang = state.lang;
  document.documentElement.dir = state.lang === "ar" ? "rtl" : "ltr";

  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.textContent = dict[key];
  });

  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    const key = el.getAttribute("data-i18n-html");
    if (dict[key]) el.innerHTML = dict[key];
  });

  // Bilingual blocks on native doc pages
  document.querySelectorAll("[data-lang-block]").forEach((el) => {
    el.hidden = el.getAttribute("data-lang-block") !== state.lang;
  });

  document.querySelectorAll("[data-set-lang]").forEach((btn) => {
    btn.classList.toggle("active", btn.getAttribute("data-set-lang") === state.lang);
  });

  document.querySelectorAll("[data-shot-key]").forEach((img) => {
    const k = img.getAttribute("data-shot-key");
    img.src = `./assets/screenshots/${k}-${state.lang}.png`;
  });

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
  const cmdContainer = document.getElementById("dl-commands-list");
  const subEl = document.getElementById("dl-os-subtitle");
  if (!binContainer || !cmdContainer) return;

  const osSpec = DOWNLOAD_OS_DATA[state.selectedOs] || DOWNLOAD_OS_DATA.windows;

  document.querySelectorAll("[data-dl-os]").forEach((btn) => {
    const active = btn.getAttribute("data-dl-os") === state.selectedOs;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", active ? "true" : "false");
  });

  if (subEl) {
    const label = state.lang === "ar" ? osSpec.subtitleAr : osSpec.subtitleEn;
    subEl.innerHTML =
      state.lang === "ar"
        ? `${label} (<bdi dir="ltr">${state.releaseTag}</bdi>)`
        : `${label} (${state.releaseTag})`;
  }

  // Left Column: Binaries
  binContainer.innerHTML = "";
  osSpec.binaries.forEach((b) => {
    const asset = state.assets[b.key] || FALLBACK_ASSETS[b.key];
    const a = document.createElement("a");
    a.className = "dl-binary-card";
    a.href = asset.url;
    a.setAttribute("download", "");
    a.setAttribute("data-asset-name", b.key);

    const info = document.createElement("div");
    info.className = "dl-binary-info";

    const name = document.createElement("span");
    name.className = "dl-binary-name";
    name.textContent = state.lang === "ar" ? b.titleAr : b.titleEn;

    const meta = document.createElement("span");
    meta.className = "dl-binary-meta";
    meta.setAttribute("dir", "ltr");
    meta.textContent = `${b.key} · ${formatBytes(asset.size)}`;

    info.appendChild(name);
    info.appendChild(meta);

    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("class", "icon-md");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("fill", "none");
    icon.setAttribute("stroke", "currentColor");
    icon.setAttribute("stroke-width", "1.9");
    icon.setAttribute("stroke-linecap", "round");
    icon.setAttribute("stroke-linejoin", "round");
    icon.setAttribute("aria-hidden", "true");
    icon.innerHTML = '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>';

    a.appendChild(info);
    a.appendChild(icon);
    binContainer.appendChild(a);
  });

  // Right Column: Verification & Setup Commands
  cmdContainer.innerHTML = "";
  osSpec.commands.forEach((c) => {
    const card = document.createElement("div");
    card.className = "dl-cmd-card";

    const codeValue = c.assetHashKey ? (state.assets[c.assetHashKey]?.sha256 || "") : c.code;

    const head = document.createElement("div");
    head.className = "dl-cmd-head";

    const lbl = document.createElement("span");
    lbl.className = "dl-cmd-label";
    lbl.textContent = state.lang === "ar" ? c.labelAr : c.labelEn;

    const copyBtn = document.createElement("button");
    copyBtn.type = "button";
    copyBtn.className = "copy-mini-btn";
    copyBtn.setAttribute("aria-label", state.lang === "ar" ? "نسخ" : "Copy");
    copyBtn.innerHTML = '<svg class="icon-xs" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(codeValue);
        showToast(state.lang === "ar" ? "تم النسخ إلى الحافظة" : "Copied to clipboard");
      } catch {}
    });

    head.appendChild(lbl);
    head.appendChild(copyBtn);

    const codeEl = document.createElement("code");
    codeEl.className = "dl-cmd-code";
    codeEl.setAttribute("dir", "ltr");
    codeEl.textContent = codeValue;

    card.appendChild(head);
    card.appendChild(codeEl);
    cmdContainer.appendChild(card);
  });
}

function renderReleaseMetadata() {
  const heroMeta = document.getElementById("hero-meta-text");
  if (heroMeta) {
    if (state.lang === "ar") {
      heroMeta.innerHTML = `الإصدار <bdi dir="ltr">${state.releaseTag}</bdi> • مجاني ومفتوح المصدر برخصة MIT`;
    } else {
      heroMeta.textContent = `Release ${state.releaseTag} • Free & Open Source (MIT)`;
    }
  }

  const starsEl = document.getElementById("gh-stars-count");
  if (starsEl) starsEl.textContent = String(state.stars);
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

function openLightbox(src, alt) {
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  if (!lb || !lbImg) return;
  lbImg.src = src;
  lbImg.alt = alt || "";
  lb.hidden = false;
}

function closeLightbox() {
  const lb = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  if (lb) lb.hidden = true;
  if (lbImg) lbImg.removeAttribute("src");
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

  document.getElementById("hero-frame-zoom")?.addEventListener("click", () => {
    const img = document.getElementById("hero-screenshot-img");
    if (img) openLightbox(img.src, img.alt);
  });
  document.querySelectorAll("[data-shot-zoom]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const img = btn.querySelector("img");
      if (img) openLightbox(img.src, img.alt);
    });
  });
  document.getElementById("lightbox-close")?.addEventListener("click", closeLightbox);
  document.getElementById("lightbox")?.addEventListener("click", (e) => {
    if (e.target.id === "lightbox") closeLightbox();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeLightbox();
  });
}

renderI18n();
initEvents();
hydrateFromGitHub();
