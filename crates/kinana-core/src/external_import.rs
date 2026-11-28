use std::collections::{BTreeMap, HashMap, HashSet};

use serde::{Deserialize, Serialize};
use zeroize::Zeroizing;

use crate::account_ops::{pack_account_notes, unpack_account_notes};
use crate::models::{Account, AccountKind, SecretString, Service, VaultData};

/// Upper bound on imported plaintext CSV/JSON file size (10 MiB) to guard memory usage.
pub const MAX_EXTERNAL_IMPORT_BYTES: usize = 10 * 1024 * 1024;

/// Upper bound on imported rows inside a single batch.
pub const MAX_EXTERNAL_IMPORT_ENTRIES: usize = 20_000;

/// Maximum serialized length accepted for a preset service cover SVG/data URI.
pub const MAX_IMPORT_ICON_BYTES: usize = 500_000;

/// Sanitized preview metadata for a single imported login entry.
/// Crucially omits the plaintext password so passwords stay exclusively inside Rust RAM.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ExternalImportPreviewAccount {
    pub entry_id: String,
    pub label: String,
    pub raw_username: String,
    pub raw_email: String,
    pub url: Option<String>,
    pub has_password: bool,
    pub has_notes: bool,
    pub looks_like_email: bool,
    pub is_duplicate: bool,
    pub duplicate_reason: Option<String>,
}

/// A service-level group in the preview step, collecting all accounts destined for one service.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ExternalImportPreviewGroup {
    pub group_key: String,
    pub service_name: String,
    pub preset_id: Option<String>,
    pub existing_service_id: Option<String>,
    pub existing_service_name: Option<String>,
    pub accounts: Vec<ExternalImportPreviewAccount>,
}

/// Complete sanitized preview payload sent to the frontend over Tauri IPC.
#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct ExternalImportPreview {
    pub import_id: String,
    pub detected_format: String,
    pub source_file_name: String,
    pub total_parsed: usize,
    pub skipped_unsupported: usize,
    pub groups: Vec<ExternalImportPreviewGroup>,
}

/// Pending external import entry retained solely inside Rust memory until commit or wipe.
/// Does NOT implement Clone or Copy to avoid duplicating secrets in RAM.
#[derive(Debug)]
pub struct PendingExternalEntry {
    pub entry_id: String,
    pub group_key: String,
    pub service_name: String,
    pub preset_id: Option<String>,
    pub existing_service_id: Option<String>,
    pub label: String,
    pub raw_username: String,
    pub raw_email: String,
    pub password: SecretString,
    pub notes: String,
    pub url: Option<String>,
    pub looks_like_email: bool,
    pub is_duplicate: bool,
}

/// Complete pending import state held in `AppState`. Dropped (zeroizing all `SecretString`s) on lock, reset, cancel, or commit.
#[derive(Debug)]
pub struct PendingExternalImport {
    pub import_id: String,
    pub detected_format: String,
    pub entries: Vec<PendingExternalEntry>,
}

#[derive(Serialize, Deserialize, Debug, Clone)]
pub struct CommitExternalImportOptions {
    pub selected_entry_ids: Vec<String>,
    pub auto_classify_emails: bool,
    pub skip_duplicates: bool,
    #[serde(default)]
    pub service_name_overrides: HashMap<String, String>,
    #[serde(default)]
    pub preset_icons: HashMap<String, String>,
}

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct CommitExternalImportStats {
    pub added_accounts: usize,
    pub added_services: usize,
    pub merged_services: usize,
    pub skipped_duplicates: usize,
}

#[derive(Debug)]
struct ParsedCredential {
    name: String,
    url: String,
    username: String,
    email: String,
    password: SecretString,
    notes: String,
    totp: String,
}

struct PresetMapping {
    id: &'static str,
    canonical_name: &'static str,
    aliases: &'static [&'static str],
    domains: &'static [&'static str],
    exact_hosts: &'static [&'static str],
}

/// Canonical preset mappings aligned with `ui/src/data/popularServices.ts`.
/// Specific `exact_hosts` overrides are checked before generic `domains`.
const PRESET_MAPPINGS: &[PresetMapping] = &[
    PresetMapping {
        id: "firebase",
        canonical_name: "Firebase",
        aliases: &["firebase", "فايربيز"],
        domains: &[],
        exact_hosts: &["firebase.google.com", "console.firebase.google.com"],
    },
    PresetMapping {
        id: "aws",
        canonical_name: "AWS",
        aliases: &["aws", "amazon web services", "أمازون ويب سيرفسز"],
        domains: &["amazonaws.com"],
        exact_hosts: &[
            "aws.amazon.com",
            "console.aws.amazon.com",
            "signin.aws.amazon.com",
        ],
    },
    PresetMapping {
        id: "copilot",
        canonical_name: "Copilot",
        aliases: &["copilot", "كوبايلوت"],
        domains: &["githubcopilot.com"],
        exact_hosts: &["copilot.microsoft.com"],
    },
    PresetMapping {
        id: "primevideo",
        canonical_name: "Prime Video",
        aliases: &["prime video", "برايم فيديو"],
        domains: &["primevideo.com"],
        exact_hosts: &["www.primevideo.com"],
    },
    PresetMapping {
        id: "absher",
        canonical_name: "Absher",
        aliases: &["absher", "أبشر"],
        domains: &["absher.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "nafath",
        canonical_name: "Nafath",
        aliases: &["nafath", "نفاذ"],
        domains: &["nafath.gov.sa", "iam.gov.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "tawakkalna",
        canonical_name: "Tawakkalna",
        aliases: &["tawakkalna", "توكلنا"],
        domains: &["sdaia.gov.sa"],
        exact_hosts: &["tawakkalna.sdaia.gov.sa"],
    },
    PresetMapping {
        id: "sehhaty",
        canonical_name: "Sehhaty",
        aliases: &["sehhaty", "صحتي"],
        domains: &["sehhaty.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "citizenaccount",
        canonical_name: "Citizen Account",
        aliases: &["citizen account", "حساب المواطن"],
        domains: &["ca.gov.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "qiwa",
        canonical_name: "Qiwa",
        aliases: &["qiwa", "منصة قوى", "قوى"],
        domains: &["qiwa.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "alrajhibank",
        canonical_name: "Al Rajhi Bank",
        aliases: &["al rajhi bank", "alrajhi", "مصرف الراجحي", "الراجحي"],
        domains: &["alrajhibank.com.sa", "almubasher.com.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "snb",
        canonical_name: "SNB",
        aliases: &["snb", "alahli", "البنك الأهلي السعودي", "البنك الأهلي"],
        domains: &["alahli.com", "alahlionline.com", "snb.com.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "alinmabank",
        canonical_name: "Alinma Bank",
        aliases: &["alinma bank", "alinma", "مصرف الإنماء", "الإنماء"],
        domains: &["alinma.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "stcpay",
        canonical_name: "stc pay",
        aliases: &["stc pay", "stcpay", "إس تي سي باي"],
        domains: &["stcpay.com.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "urpay",
        canonical_name: "Urpay",
        aliases: &["urpay", "يورباي"],
        domains: &["urpay.com.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "amazon",
        canonical_name: "Amazon",
        aliases: &["amazon", "أمازون"],
        domains: &[
            "amazon.sa",
            "amazon.com",
            "amazon.ae",
            "amazon.eg",
            "amazon.co.uk",
            "amazon.de",
            "amazon.fr",
            "amzn.to",
        ],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "noon",
        canonical_name: "Noon",
        aliases: &["noon", "نون"],
        domains: &["noon.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "jarir",
        canonical_name: "Jarir Bookstore",
        aliases: &["jarir bookstore", "jarir", "مكتبة جرير", "جرير"],
        domains: &["jarir.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "haraj",
        canonical_name: "Haraj",
        aliases: &["haraj", "حراج"],
        domains: &["haraj.com.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "stc",
        canonical_name: "stc",
        aliases: &["stc", "إس تي سي"],
        domains: &["stc.com.sa", "mystc.com.sa"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "youtube",
        canonical_name: "YouTube",
        aliases: &["youtube", "يوتيوب"],
        domains: &["youtube.com", "youtu.be"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "netflix",
        canonical_name: "Netflix",
        aliases: &["netflix", "نتفلكس"],
        domains: &["netflix.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "spotify",
        canonical_name: "Spotify",
        aliases: &["spotify", "سبوتيفاي"],
        domains: &["spotify.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "disneyplus",
        canonical_name: "Disney+",
        aliases: &["disney+", "disneyplus", "ديزني بلس"],
        domains: &["disneyplus.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "crunchyroll",
        canonical_name: "Crunchyroll",
        aliases: &["crunchyroll", "كرانشي رول"],
        domains: &["crunchyroll.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "soundcloud",
        canonical_name: "SoundCloud",
        aliases: &["soundcloud", "ساوند كلاود"],
        domains: &["soundcloud.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "tidal",
        canonical_name: "Tidal",
        aliases: &["tidal", "تايدل"],
        domains: &["tidal.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "anghami",
        canonical_name: "Anghami",
        aliases: &["anghami", "أنغامي"],
        domains: &["anghami.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "deezer",
        canonical_name: "Deezer",
        aliases: &["deezer", "ديزر"],
        domains: &["deezer.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "bandcamp",
        canonical_name: "Bandcamp",
        aliases: &["bandcamp", "باند كامب"],
        domains: &["bandcamp.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "hulu",
        canonical_name: "Hulu",
        aliases: &["hulu", "هولو"],
        domains: &["hulu.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "hbomax",
        canonical_name: "HBO Max",
        aliases: &["hbo max", "max", "hbomax", "ماكس"],
        domains: &["max.com", "hbomax.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "imdb",
        canonical_name: "IMDb",
        aliases: &["imdb", "آي إم دي بي"],
        domains: &["imdb.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "vimeo",
        canonical_name: "Vimeo",
        aliases: &["vimeo", "فيميو"],
        domains: &["vimeo.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "dailymotion",
        canonical_name: "Dailymotion",
        aliases: &["dailymotion", "ديلي موشن"],
        domains: &["dailymotion.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "steam",
        canonical_name: "Steam",
        aliases: &["steam", "ستيم"],
        domains: &["steampowered.com", "steamcommunity.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "playstation",
        canonical_name: "PlayStation",
        aliases: &["playstation", "sony entertainment", "بلايستيشن"],
        domains: &["playstation.com", "sonyentertainmentnetwork.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "xbox",
        canonical_name: "Xbox",
        aliases: &["xbox", "إكس بوكس"],
        domains: &["xbox.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "epicgames",
        canonical_name: "Epic Games",
        aliases: &["epic games", "epicgames", "إيبك غيمز"],
        domains: &["epicgames.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "roblox",
        canonical_name: "Roblox",
        aliases: &["roblox", "روبلوكس"],
        domains: &["roblox.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "battlenet",
        canonical_name: "Battle.net",
        aliases: &["battle.net", "battlenet", "blizzard", "باتل نت"],
        domains: &["battle.net", "blizzard.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "ea",
        canonical_name: "EA (Origin)",
        aliases: &["ea (origin)", "ea", "origin", "إلكترونيك آرتس"],
        domains: &["ea.com", "origin.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "ubisoft",
        canonical_name: "Ubisoft",
        aliases: &["ubisoft", "يوبي سوفت"],
        domains: &["ubisoft.com", "ubi.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "riotgames",
        canonical_name: "Riot Games",
        aliases: &["riot games", "riotgames", "رايوت غيمز"],
        domains: &["riotgames.com", "leagueoflegends.com", "playvalorant.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "nintendo",
        canonical_name: "Nintendo",
        aliases: &["nintendo", "نينتندو"],
        domains: &["nintendo.com", "nintendo.co.uk", "nintendo.jp"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "rockstar",
        canonical_name: "Rockstar Games",
        aliases: &["rockstar games", "rockstar", "روكستار غيمز"],
        domains: &["rockstargames.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "minecraft",
        canonical_name: "Minecraft",
        aliases: &["minecraft", "ماينكرافت"],
        domains: &["minecraft.net", "mojang.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "gog",
        canonical_name: "GOG Galaxy",
        aliases: &["gog galaxy", "gog", "جوج جلاكسي"],
        domains: &["gog.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "unity",
        canonical_name: "Unity",
        aliases: &["unity", "يونيتي"],
        domains: &["unity.com", "unity3d.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "unreal",
        canonical_name: "Unreal Engine",
        aliases: &["unreal engine", "أنريل إنجن"],
        domains: &["unrealengine.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "discord",
        canonical_name: "Discord",
        aliases: &["discord", "ديسكورد"],
        domains: &["discord.com", "discordapp.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "whatsapp",
        canonical_name: "WhatsApp",
        aliases: &["whatsapp", "واتساب"],
        domains: &["whatsapp.com", "wa.me"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "telegram",
        canonical_name: "Telegram",
        aliases: &["telegram", "تيليجرام"],
        domains: &["telegram.org", "t.me"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "snapchat",
        canonical_name: "Snapchat",
        aliases: &["snapchat", "سناب شات"],
        domains: &["snapchat.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "instagram",
        canonical_name: "Instagram",
        aliases: &["instagram", "إنستغرام", "انستقرام"],
        domains: &["instagram.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "x",
        canonical_name: "X (Twitter)",
        aliases: &["x (twitter)", "twitter", "x", "إكس (تويتر)", "تويتر"],
        domains: &["x.com", "twitter.com", "t.co"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "tiktok",
        canonical_name: "TikTok",
        aliases: &["tiktok", "تيك توك"],
        domains: &["tiktok.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "facebook",
        canonical_name: "Facebook",
        aliases: &["facebook", "فيسبوك"],
        domains: &["facebook.com", "fb.com", "messenger.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "reddit",
        canonical_name: "Reddit",
        aliases: &["reddit", "ريديت"],
        domains: &["reddit.com", "redd.it"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "signal",
        canonical_name: "Signal",
        aliases: &["signal", "سيجنال"],
        domains: &["signal.org"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "twitch",
        canonical_name: "Twitch",
        aliases: &["twitch", "تويتش"],
        domains: &["twitch.tv"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "pinterest",
        canonical_name: "Pinterest",
        aliases: &["pinterest", "بنتريست"],
        domains: &["pinterest.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "medium",
        canonical_name: "Medium",
        aliases: &["medium", "ميديام"],
        domains: &["medium.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "quora",
        canonical_name: "Quora",
        aliases: &["quora", "كورا"],
        domains: &["quora.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "tumblr",
        canonical_name: "Tumblr",
        aliases: &["tumblr", "تمبلر"],
        domains: &["tumblr.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "viber",
        canonical_name: "Viber",
        aliases: &["viber", "فايبر"],
        domains: &["viber.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "line",
        canonical_name: "LINE",
        aliases: &["line", "لاين"],
        domains: &["line.me"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "google",
        canonical_name: "Google / Gmail",
        aliases: &["google / gmail", "google", "gmail", "جوجل / جيميل", "جوجل", "غوغل", "قووقل"],
        domains: &[
            "google.com",
            "gmail.com",
            "googlemail.com",
            "google.com.sa",
            "google.co.uk",
        ],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "apple",
        canonical_name: "Apple / iCloud",
        aliases: &["apple / icloud", "apple", "icloud", "apple id", "آبل / آيكلاود", "آبل"],
        domains: &["apple.com", "icloud.com", "me.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "microsoft",
        canonical_name: "Microsoft / Outlook",
        aliases: &[
            "microsoft / outlook",
            "microsoft",
            "outlook",
            "hotmail",
            "live",
            "مايكروسوفت / أوتلوك",
            "مايكروسوفت",
        ],
        domains: &[
            "microsoft.com",
            "live.com",
            "outlook.com",
            "hotmail.com",
            "office.com",
            "microsoftonline.com",
        ],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "github",
        canonical_name: "GitHub",
        aliases: &["github", "جيت هب"],
        domains: &["github.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "gitlab",
        canonical_name: "GitLab",
        aliases: &["gitlab", "جيت لاب"],
        domains: &["gitlab.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "bitbucket",
        canonical_name: "Bitbucket",
        aliases: &["bitbucket", "بت باكت"],
        domains: &["bitbucket.org"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "docker",
        canonical_name: "Docker",
        aliases: &["docker", "دوكر"],
        domains: &["docker.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "cloudflare",
        canonical_name: "Cloudflare",
        aliases: &["cloudflare", "كلاود فلير"],
        domains: &["cloudflare.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "supabase",
        canonical_name: "Supabase",
        aliases: &["supabase", "سوبابيز"],
        domains: &["supabase.com", "supabase.co"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "vercel",
        canonical_name: "Vercel",
        aliases: &["vercel", "فيرسل"],
        domains: &["vercel.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "netlify",
        canonical_name: "Netlify",
        aliases: &["netlify", "نيتليفاي"],
        domains: &["netlify.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "heroku",
        canonical_name: "Heroku",
        aliases: &["heroku", "هيروكو"],
        domains: &["heroku.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "oracle",
        canonical_name: "Oracle",
        aliases: &["oracle", "أوراكل"],
        domains: &["oracle.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "jetbrains",
        canonical_name: "JetBrains",
        aliases: &["jetbrains", "جيت برينز"],
        domains: &["jetbrains.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "postman",
        canonical_name: "Postman",
        aliases: &["postman", "بوست مان"],
        domains: &["postman.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "stackoverflow",
        canonical_name: "Stack Overflow",
        aliases: &["stack overflow", "stackoverflow", "ستاك أوفر فلو"],
        domains: &["stackoverflow.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "firefox",
        canonical_name: "Firefox",
        aliases: &["firefox", "mozilla", "فايرفوكس"],
        domains: &["mozilla.org", "firefox.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "brave",
        canonical_name: "Brave",
        aliases: &["brave", "بريف"],
        domains: &["brave.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "opera",
        canonical_name: "Opera",
        aliases: &["opera", "أوبرا"],
        domains: &["opera.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "tor",
        canonical_name: "Tor Browser",
        aliases: &["tor browser", "تور"],
        domains: &["torproject.org"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "figma",
        canonical_name: "Figma",
        aliases: &["figma", "فيجما"],
        domains: &["figma.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "canva",
        canonical_name: "Canva",
        aliases: &["canva", "كانفا"],
        domains: &["canva.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "notion",
        canonical_name: "Notion",
        aliases: &["notion", "نوشن"],
        domains: &["notion.so", "notion.site"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "trello",
        canonical_name: "Trello",
        aliases: &["trello", "تريلو"],
        domains: &["trello.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "jira",
        canonical_name: "Jira",
        aliases: &["jira", "atlassian", "جيرا"],
        domains: &["atlassian.com", "atlassian.net"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "asana",
        canonical_name: "Asana",
        aliases: &["asana", "أسانا"],
        domains: &["asana.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "clickup",
        canonical_name: "ClickUp",
        aliases: &["clickup", "كليك أب"],
        domains: &["clickup.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "todoist",
        canonical_name: "Todoist",
        aliases: &["todoist", "تودويست"],
        domains: &["todoist.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "airtable",
        canonical_name: "Airtable",
        aliases: &["airtable", "إير تيبل"],
        domains: &["airtable.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "evernote",
        canonical_name: "Evernote",
        aliases: &["evernote", "إيفرنوت"],
        domains: &["evernote.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "dropbox",
        canonical_name: "Dropbox",
        aliases: &["dropbox", "دروب بوكس"],
        domains: &["dropbox.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "adobe",
        canonical_name: "Adobe",
        aliases: &["adobe", "أدوبي"],
        domains: &["adobe.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "slack",
        canonical_name: "Slack",
        aliases: &["slack", "سلاك"],
        domains: &["slack.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "zoom",
        canonical_name: "Zoom",
        aliases: &["zoom", "زووم"],
        domains: &["zoom.us", "zoom.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "linkedin",
        canonical_name: "LinkedIn",
        aliases: &["linkedin", "لينكد إن"],
        domains: &["linkedin.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "bitwarden",
        canonical_name: "Bitwarden",
        aliases: &["bitwarden", "بت واردن"],
        domains: &["bitwarden.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "onepassword",
        canonical_name: "1Password",
        aliases: &["1password", "ون باسوورد"],
        domains: &["1password.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "lastpass",
        canonical_name: "LastPass",
        aliases: &["lastpass", "لاست باس"],
        domains: &["lastpass.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "paypal",
        canonical_name: "PayPal",
        aliases: &["paypal", "باي بال"],
        domains: &["paypal.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "stripe",
        canonical_name: "Stripe",
        aliases: &["stripe", "سترايب"],
        domains: &["stripe.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "shopify",
        canonical_name: "Shopify",
        aliases: &["shopify", "شوبيفاي"],
        domains: &["shopify.com", "myshopify.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "ebay",
        canonical_name: "eBay",
        aliases: &["ebay", "إيباي"],
        domains: &["ebay.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "etsy",
        canonical_name: "Etsy",
        aliases: &["etsy", "إتسي"],
        domains: &["etsy.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "aliexpress",
        canonical_name: "AliExpress",
        aliases: &["aliexpress", "علي إكسبريس"],
        domains: &["aliexpress.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "booking",
        canonical_name: "Booking.com",
        aliases: &["booking.com", "booking", "بوكينج"],
        domains: &["booking.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "airbnb",
        canonical_name: "Airbnb",
        aliases: &["airbnb", "إير بي إن بي"],
        domains: &["airbnb.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "uber",
        canonical_name: "Uber",
        aliases: &["uber", "أوبر"],
        domains: &["uber.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "revolut",
        canonical_name: "Revolut",
        aliases: &["revolut", "ريفولوت"],
        domains: &["revolut.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "cashapp",
        canonical_name: "Cash App",
        aliases: &["cash app", "كاش آب"],
        domains: &["cash.app"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "venmo",
        canonical_name: "Venmo",
        aliases: &["venmo", "فينمو"],
        domains: &["venmo.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "coinbase",
        canonical_name: "Coinbase",
        aliases: &["coinbase", "كوين بيز"],
        domains: &["coinbase.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "metamask",
        canonical_name: "MetaMask",
        aliases: &["metamask", "ميتا ماسك"],
        domains: &["metamask.io"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "openai",
        canonical_name: "ChatGPT",
        aliases: &["chatgpt", "openai", "شات جي بي تي"],
        domains: &["chatgpt.com", "openai.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "claude",
        canonical_name: "Claude AI",
        aliases: &["claude ai", "claude", "anthropic", "كلود"],
        domains: &["claude.ai", "anthropic.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "perplexity",
        canonical_name: "Perplexity AI",
        aliases: &["perplexity ai", "perplexity", "بيربليكسيتي"],
        domains: &["perplexity.ai"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "midjourney",
        canonical_name: "Midjourney",
        aliases: &["midjourney", "ميدجورني"],
        domains: &["midjourney.com"],
        exact_hosts: &[],
    },
    PresetMapping {
        id: "yahoo",
        canonical_name: "Yahoo",
        aliases: &["yahoo", "ياهو"],
        domains: &["yahoo.com", "ymail.com"],
        exact_hosts: &[],
    },
];

const MULTI_PART_TLDS: &[&str] = &[
    "com.sa", "net.sa", "org.sa", "gov.sa", "edu.sa", "med.sa", "pub.sa", "sch.sa", "co.uk",
    "org.uk", "gov.uk", "ac.uk", "me.uk", "co.jp", "ne.jp", "or.jp", "com.au", "net.au", "org.au",
    "com.br", "com.eg", "com.ae", "net.ae", "gov.ae", "com.kw", "com.qa", "com.bh", "com.om",
    "co.in", "com.tr", "com.sg", "co.kr", "com.cn", "co.nz", "com.mx", "co.za",
];

fn new_uuid_v4() -> String {
    use rand::RngCore;
    let mut b = [0u8; 16];
    rand::rngs::OsRng.fill_bytes(&mut b);
    b[6] = (b[6] & 0x0f) | 0x40;
    b[8] = (b[8] & 0x3f) | 0x80;
    format!(
        "{:02x}{:02x}{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}-{:02x}{:02x}{:02x}{:02x}{:02x}{:02x}",
        b[0], b[1], b[2], b[3], b[4], b[5], b[6], b[7], b[8], b[9], b[10], b[11], b[12], b[13], b[14], b[15]
    )
}

/// Checks whether a candidate credential string looks like an email address.
pub fn looks_like_email(raw: &str) -> bool {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 254 || trimmed.contains(char::is_whitespace) {
        return false;
    }
    let Some((local, domain)) = trimmed.split_once('@') else {
        return false;
    };
    if local.is_empty() || domain.is_empty() || domain.contains('@') {
        return false;
    }
    if domain.starts_with('.') || domain.ends_with('.') || !domain.contains('.') {
        return false;
    }
    domain
        .split('.')
        .all(|label| !label.is_empty() && label.bytes().all(|b| b.is_ascii_alphanumeric() || b == b'-'))
}

/// Extracts a normalized host from a URL, domain, or `android://` URI.
pub fn extract_host(raw_url: &str) -> Option<String> {
    let trimmed = raw_url.trim();
    if trimmed.is_empty() {
        return None;
    }

    // Handle Android app URIs saved by Chrome/Bitwarden (`android://sig@com.whatsapp/` or `androidapp://com.twitter.android`).
    let lower = trimmed.to_ascii_lowercase();
    if lower.starts_with("android://") || lower.starts_with("androidapp://") {
        let after_scheme = lower.split_once("://")?.1;
        let pkg = after_scheme
            .rsplit_once('@')
            .map(|(_, right)| right)
            .unwrap_or(after_scheme);
        let host = pkg.split(&['/', '?', '#'][..]).next()?.trim();
        return if host.is_empty() {
            None
        } else {
            Some(host.to_string())
        };
    }

    let without_scheme = if let Some((_scheme, rest)) = lower.split_once("://") {
        rest
    } else {
        lower.as_str()
    };

    let authority = without_scheme
        .split(&['/', '?', '#'][..])
        .next()?
        .trim();

    if authority.is_empty() {
        return None;
    }

    // Strip optional userinfo (`user@host`) and port (`host:port`).
    let host_port = authority
        .rsplit_once('@')
        .map(|(_, h)| h)
        .unwrap_or(authority);

    let host = if let Some(stripped) = host_port.strip_prefix('[') {
        stripped.split(']').next().unwrap_or("").trim()
    } else if let Some((h, _port)) = host_port.rsplit_once(':') {
        h.trim()
    } else {
        host_port.trim()
    };

    let cleaned = host.trim_end_matches('.');
    if cleaned.is_empty() {
        None
    } else {
        Some(cleaned.to_string())
    }
}

/// Maps an extracted host to its root registrable domain (e.g. `accounts.google.com` -> `google.com`).
pub fn extract_root_domain(host: &str) -> String {
    let h = host.trim().trim_start_matches("www.");
    if h.is_empty() || h == "localhost" || is_ip_literal(h) {
        return h.to_string();
    }

    let parts: Vec<&str> = h.split('.').filter(|p| !p.is_empty()).collect();
    if parts.len() <= 2 {
        return parts.join(".");
    }

    let last_two = format!("{}.{}", parts[parts.len() - 2], parts[parts.len() - 1]);
    if MULTI_PART_TLDS.contains(&last_two.as_str()) && parts.len() >= 3 {
        return format!(
            "{}.{}.{}",
            parts[parts.len() - 3],
            parts[parts.len() - 2],
            parts[parts.len() - 1]
        );
    }

    last_two
}

fn is_ip_literal(host: &str) -> bool {
    if host.contains(':') {
        return true;
    }
    let octets: Vec<&str> = host.split('.').collect();
    octets.len() == 4 && octets.iter().all(|o| !o.is_empty() && o.bytes().all(|b| b.is_ascii_digit()))
}

fn match_android_package(pkg: &str) -> Option<&'static PresetMapping> {
    let p = pkg.to_ascii_lowercase();
    if p.contains("twitter") || p == "com.x.android" {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "x");
    }
    if p.contains("whatsapp") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "whatsapp");
    }
    if p.contains("instagram") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "instagram");
    }
    if p.contains("google.android") || p.contains("android.gm") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "google");
    }
    if p.contains("discord") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "discord");
    }
    if p.contains("snapchat") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "snapchat");
    }
    if p.contains("alrajhi") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "alrajhibank");
    }
    if p.contains("absher") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "absher");
    }
    if p.contains("stcpay") {
        return PRESET_MAPPINGS.iter().find(|m| m.id == "stcpay");
    }
    None
}

fn resolve_preset_by_url(raw_url: &str) -> Option<&'static PresetMapping> {
    let host = extract_host(raw_url)?;
    let lower = raw_url.trim().to_ascii_lowercase();
    if lower.starts_with("android://") || lower.starts_with("androidapp://") {
        if let Some(m) = match_android_package(&host) {
            return Some(m);
        }
    }

    // 1. Check exact subdomain overrides first (`firebase.google.com`, `aws.amazon.com`, etc.)
    if let Some(m) = PRESET_MAPPINGS
        .iter()
        .find(|m| m.exact_hosts.iter().any(|eh| *eh == host))
    {
        return Some(m);
    }

    // 2. Check root domain
    let root = extract_root_domain(&host);
    PRESET_MAPPINGS
        .iter()
        .find(|m| m.domains.iter().any(|d| *d == root || *d == host))
}

fn resolve_preset_by_name(service_name: &str) -> Option<&'static PresetMapping> {
    let norm = service_name.trim().to_lowercase();
    if norm.is_empty() {
        return None;
    }
    PRESET_MAPPINGS.iter().find(|m| {
        m.canonical_name.eq_ignore_ascii_case(&norm)
            || m.aliases.iter().any(|alias| *alias == norm)
    })
}

fn prettify_domain_name(root_domain: &str) -> String {
    if root_domain.is_empty() {
        return "Imported Service".to_string();
    }
    if root_domain == "localhost" || is_ip_literal(root_domain) {
        return root_domain.to_string();
    }

    let primary = root_domain
        .split('.')
        .next()
        .unwrap_or(root_domain)
        .trim();
    if primary.is_empty() {
        return root_domain.to_string();
    }

    let lower_primary = primary.to_ascii_lowercase();
    match lower_primary.as_str() {
        "firefoxaccounts" => return "Firefox Accounts".to_string(),
        "appleid" => return "Apple ID".to_string(),
        "icloud" => return "iCloud".to_string(),
        "onedrive" => return "OneDrive".to_string(),
        "paypal" => return "PayPal".to_string(),
        "github" => return "GitHub".to_string(),
        "gitlab" => return "GitLab".to_string(),
        "youtube" => return "YouTube".to_string(),
        "linkedin" => return "LinkedIn".to_string(),
        _ => {}
    }

    const UPPERCASE_ACRONYMS: &[&str] = &[
        "ksu", "kfupm", "pnu", "kau", "kfu", "iau", "uqu", "imamu", "gosi", "hrsd", "zatca",
        "sdaia", "mcit", "moi", "moh", "moe", "mofa", "mci", "spl", "pif", "sama", "cma",
        "cst", "ibm", "hp", "amd", "lg", "ge", "bbc", "cnn", "dhl", "ups", "mit", "nhs",
        "vpn", "ssh",
    ];
    if UPPERCASE_ACRONYMS.contains(&lower_primary.as_str()) {
        return lower_primary.to_ascii_uppercase();
    }

    // Split hyphenated or underscored domain words into clean Title Case (`my-service` -> `My Service`)
    let segments: Vec<String> = primary
        .split(&['-', '_'][..])
        .filter(|s| !s.is_empty())
        .map(|seg| {
            let seg_lower = seg.to_ascii_lowercase();
            if UPPERCASE_ACRONYMS.contains(&seg_lower.as_str()) {
                return seg_lower.to_ascii_uppercase();
            }
            let mut chars = seg.chars();
            match chars.next() {
                None => String::new(),
                Some(first) => first.to_uppercase().collect::<String>() + chars.as_str(),
            }
        })
        .collect();

    if segments.is_empty() {
        root_domain.to_string()
    } else {
        segments.join(" ")
    }
}

fn format_display_url_or_title(name: &str, host: Option<&str>, root_domain: Option<&str>) -> String {
    let trimmed = name.trim();
    if let (Some(h), Some(root)) = (host, root_domain) {
        // Prefer clean domain title when entry name is blank or echoes raw domain / technical URI scheme.
        let lower_name = trimmed.to_ascii_lowercase();
        let echoes_url = trimmed.is_empty()
            || lower_name == h
            || lower_name == root
            || lower_name.starts_with("http://")
            || lower_name.starts_with("https://")
            || lower_name.starts_with("android://")
            || lower_name.starts_with("androidapp://")
            || lower_name.starts_with("chrome://")
            || lower_name.starts_with("edge://")
            || lower_name.starts_with("about:")
            || lower_name.starts_with("moz-extension://")
            || lower_name.starts_with("chrome-extension://")
            || lower_name.starts_with("www.");
        if echoes_url {
            return prettify_domain_name(root);
        }
    }
    if trimmed.is_empty() {
        "Imported Service".to_string()
    } else {
        trimmed.to_string()
    }
}

/// Checks whether a CSV header line uses `,` or `;` as separator.
fn detect_csv_delimiter(content: &str) -> char {
    if let Some(first_line) = content.lines().find(|l| !l.trim().is_empty()) {
        let commas = first_line.chars().filter(|&c| c == ',').count();
        let semis = first_line.chars().filter(|&c| c == ';').count();
        if commas == 0 && semis >= 2 {
            return ';';
        }
    }
    ','
}

/// Streaming RFC 4180 CSV parser handling quoted fields, embedded newlines, `""` escapes, and BOM.
fn parse_csv_records(content: &str) -> Result<Vec<Vec<Zeroizing<String>>>, String> {
    let clean = content.strip_prefix('\u{FEFF}').unwrap_or(content);
    let delimiter = detect_csv_delimiter(clean);

    let mut records: Vec<Vec<Zeroizing<String>>> = Vec::new();
    let mut current_row: Vec<Zeroizing<String>> = Vec::new();
    let mut current_field = Zeroizing::new(String::new());
    let mut in_quotes = false;

    let mut chars = clean.chars().peekable();
    while let Some(ch) = chars.next() {
        if in_quotes {
            if ch == '"' {
                if chars.peek() == Some(&'"') {
                    chars.next();
                    current_field.push('"');
                } else {
                    in_quotes = false;
                }
            } else {
                current_field.push(ch);
            }
            continue;
        }

        if ch == '"' && current_field.is_empty() {
            in_quotes = true;
        } else if ch == delimiter {
            current_row.push(std::mem::replace(&mut current_field, Zeroizing::new(String::new())));
        } else if ch == '\r' {
            if chars.peek() == Some(&'\n') {
                chars.next();
            }
            current_row.push(std::mem::replace(&mut current_field, Zeroizing::new(String::new())));
            if !current_row.iter().all(|c| c.is_empty()) {
                records.push(std::mem::take(&mut current_row));
            } else {
                current_row.clear();
            }
            if records.len() > MAX_EXTERNAL_IMPORT_ENTRIES + 1 {
                return Err(format!(
                    "External import exceeds maximum allowed entry count ({})",
                    MAX_EXTERNAL_IMPORT_ENTRIES
                ));
            }
        } else if ch == '\n' {
            current_row.push(std::mem::replace(&mut current_field, Zeroizing::new(String::new())));
            if !current_row.iter().all(|c| c.is_empty()) {
                records.push(std::mem::take(&mut current_row));
            } else {
                current_row.clear();
            }
            if records.len() > MAX_EXTERNAL_IMPORT_ENTRIES + 1 {
                return Err(format!(
                    "External import exceeds maximum allowed entry count ({})",
                    MAX_EXTERNAL_IMPORT_ENTRIES
                ));
            }
        } else {
            current_field.push(ch);
        }
    }

    if in_quotes {
        return Err("Unrecognized CSV or JSON credential format".to_string());
    }

    if !current_field.is_empty() || !current_row.is_empty() {
        current_row.push(current_field);
        if !current_row.iter().all(|c| c.is_empty()) {
            records.push(current_row);
        }
    }

    Ok(records)
}

fn normalize_header_key(raw: &str) -> String {
    raw.trim()
        .strip_prefix('\u{FEFF}')
        .unwrap_or(raw.trim())
        .to_ascii_lowercase()
        .replace([' ', '-', '.'], "_")
}

#[derive(Deserialize)]
struct BitwardenJsonExport {
    #[serde(default)]
    encrypted: Option<bool>,
    #[serde(default)]
    folders: Vec<BitwardenFolder>,
    #[serde(default)]
    items: Vec<BitwardenItem>,
}

#[derive(Deserialize)]
struct BitwardenFolder {
    id: Option<String>,
    name: Option<String>,
}

#[derive(Deserialize)]
struct BitwardenItem {
    #[serde(rename = "type", default)]
    item_type: u8,
    #[serde(default)]
    name: Option<String>,
    #[serde(default)]
    notes: Option<String>,
    #[serde(rename = "folderId", default)]
    folder_id: Option<String>,
    #[serde(default)]
    login: Option<BitwardenLogin>,
}

#[derive(Deserialize)]
struct BitwardenLogin {
    #[serde(default)]
    username: Option<String>,
    #[serde(default)]
    password: Option<String>,
    #[serde(default)]
    uris: Vec<BitwardenUri>,
    #[serde(default)]
    totp: Option<String>,
}

#[derive(Deserialize)]
struct BitwardenUri {
    #[serde(default)]
    uri: Option<String>,
}

fn parse_bitwarden_or_json(content: &str) -> Result<(String, Vec<ParsedCredential>, usize), String> {
    let clean = content.strip_prefix('\u{FEFF}').unwrap_or(content).trim();
    if clean.starts_with('{') {
        let parsed: BitwardenJsonExport = serde_json::from_str(clean)
            .map_err(|_| "Unrecognized CSV or JSON credential format".to_string())?;

        if parsed.encrypted == Some(true) {
            return Err("Encrypted Bitwarden JSON exports cannot be imported directly. Export an unencrypted .json or .csv file instead.".to_string());
        }

        if parsed.items.is_empty() {
            return Err("No valid credential entries found in the selected file".to_string());
        }

        if parsed.items.len() > MAX_EXTERNAL_IMPORT_ENTRIES {
            return Err(format!(
                "External import exceeds maximum allowed entry count ({})",
                MAX_EXTERNAL_IMPORT_ENTRIES
            ));
        }

        let folders: HashMap<String, String> = parsed
            .folders
            .into_iter()
            .filter_map(|f| Some((f.id?, f.name?)))
            .collect();

        let mut credentials = Vec::new();
        let mut skipped_unsupported = 0usize;

        for item in parsed.items {
            if item.item_type != 1 {
                skipped_unsupported += 1;
                continue;
            }
            let Some(login) = item.login else {
                skipped_unsupported += 1;
                continue;
            };

            let primary_uri = login
                .uris
                .into_iter()
                .filter_map(|u| u.uri)
                .find(|u| !u.trim().is_empty())
                .unwrap_or_default();

            let mut notes = item.notes.unwrap_or_default().trim().to_string();
            if let Some(fid) = item.folder_id.as_deref() {
                if let Some(folder_name) = folders.get(fid) {
                    let trimmed_folder = folder_name.trim();
                    if !trimmed_folder.is_empty() && notes.is_empty() {
                        notes = format!("Folder: {}", trimmed_folder);
                    }
                }
            }

            let name = item.name.unwrap_or_default().trim().to_string();
            let username = login.username.unwrap_or_default().trim().to_string();
            let password = login.password.unwrap_or_default();
            let totp = login.totp.unwrap_or_default().trim().to_string();

            if name.is_empty() && primary_uri.is_empty() && username.is_empty() && password.is_empty() {
                continue;
            }

            credentials.push(ParsedCredential {
                name,
                url: primary_uri.trim().to_string(),
                username,
                email: String::new(),
                password: SecretString::new(password),
                notes,
                totp,
            });
        }

        if credentials.is_empty() {
            return Err("No valid credential entries found in the selected file".to_string());
        }

        return Ok(("Bitwarden JSON".to_string(), credentials, skipped_unsupported));
    }

    Err("Unrecognized CSV or JSON credential format".to_string())
}

fn find_col(headers: &[String], candidates: &[&str]) -> Option<usize> {
    for candidate in candidates {
        if let Some(idx) = headers.iter().position(|h| h == candidate) {
            return Some(idx);
        }
    }
    None
}

fn detect_csv_format_label(headers: &[String], source_hint: Option<&str>) -> String {
    let has = |col: &str| headers.iter().any(|h| h == col);

    if has("login_uri") && has("login_username") && has("login_password") {
        return "Bitwarden CSV".to_string();
    }
    if has("email") && has("username") && has("vault") {
        return "Proton Pass CSV".to_string();
    }
    if has("httprealm") && has("formactionorigin") && has("guid") {
        return "Firefox CSV".to_string();
    }
    if has("otpauth") && has("title") && !has("group") && !has("favorite") && !has("archived") {
        return "Safari CSV".to_string();
    }
    if has("archived") && has("tags") && has("title") {
        return "1Password CSV".to_string();
    }
    if has("extra") && has("grouping") && has("fav") {
        return "LastPass CSV".to_string();
    }
    if (has("group") && has("title") && has("url")) || (has("account") && has("login_name") && has("web_site")) {
        return "KeePassXC CSV".to_string();
    }
    if has("username2") && has("otpsecret") {
        return "Dashlane CSV".to_string();
    }

    if let Some(hint) = source_hint {
        match hint {
            "chromium" => return "Chrome / Edge CSV".to_string(),
            "firefox" => return "Firefox CSV".to_string(),
            "safari" => return "Safari CSV".to_string(),
            "bitwarden" => return "Bitwarden CSV".to_string(),
            "managers" => return "Password Manager CSV".to_string(),
            _ => {}
        }
    }

    if has("name") && has("url") && has("username") && has("password") {
        return "Chrome / Edge CSV".to_string();
    }

    "Standard CSV".to_string()
}

fn parse_csv_credentials(
    content: &str,
    source_hint: Option<&str>,
) -> Result<(String, Vec<ParsedCredential>, usize), String> {
    let mut rows = parse_csv_records(content)?;
    if rows.is_empty() {
        return Err("External import file is empty".to_string());
    }

    let raw_headers = rows.remove(0);
    let headers: Vec<String> = raw_headers.iter().map(|h| normalize_header_key(h)).collect();

    let name_col = find_col(&headers, &["name", "title", "account", "service"]);
    let url_col = find_col(
        &headers,
        &[
            "url",
            "login_uri",
            "uri",
            "website",
            "web_site",
            "origin",
            "formactionorigin",
            "hostname",
        ],
    );
    let user_col = find_col(&headers, &["username", "login_username", "login_name", "user", "login"]);
    let email_col = find_col(&headers, &["email", "e_mail"]);
    let pass_col = find_col(&headers, &["password", "login_password", "pass"]);
    let notes_col = find_col(&headers, &["notes", "note", "extra", "comments", "comment"]);
    let totp_col = find_col(&headers, &["login_totp", "totp", "otpauth", "otpsecret"]);
    let type_col = find_col(&headers, &["type"]);

    // Verify this CSV actually contains credential columns before accepting rows.
    if pass_col.is_none() || (url_col.is_none() && user_col.is_none() && email_col.is_none() && name_col.is_none()) {
        return Err("Unrecognized CSV or JSON credential format".to_string());
    }

    let detected_format = detect_csv_format_label(&headers, source_hint);
    let get_cell = |row: &[Zeroizing<String>], idx: Option<usize>| -> String {
        idx.and_then(|i| row.get(i))
            .map(|v| v.trim().to_string())
            .unwrap_or_default()
    };

    let mut credentials = Vec::new();
    let mut skipped_unsupported = 0usize;

    for row in rows {
        if let Some(t_idx) = type_col {
            if let Some(val) = row.get(t_idx) {
                let kind_norm = val.trim().to_ascii_lowercase();
                if !kind_norm.is_empty()
                    && kind_norm != "login"
                    && kind_norm != "password"
                    && kind_norm != "account"
                {
                    skipped_unsupported += 1;
                    continue;
                }
            }
        }

        let name = get_cell(&row, name_col);
        let url = get_cell(&row, url_col);
        let username = get_cell(&row, user_col);
        let email = get_cell(&row, email_col);
        let password = pass_col
            .and_then(|i| row.get(i))
            .map(|v| v.as_str().to_string())
            .unwrap_or_default();
        let notes = get_cell(&row, notes_col);
        let totp = get_cell(&row, totp_col);

        if name.is_empty()
            && url.is_empty()
            && username.is_empty()
            && email.is_empty()
            && password.is_empty()
        {
            continue;
        }

        credentials.push(ParsedCredential {
            name,
            url,
            username,
            email,
            password: SecretString::new(password),
            notes,
            totp,
        });
    }

    if credentials.is_empty() {
        return Err("No valid credential entries found in the selected file".to_string());
    }

    Ok((detected_format, credentials, skipped_unsupported))
}

struct ExistingVaultMatcher<'a> {
    services: &'a [Service],
    exclusive_preset_to_service: HashMap<&'static str, usize>,
    exclusive_domain_to_service: HashMap<String, usize>,
    existing_keys_by_service: Vec<HashSet<String>>,
}

impl<'a> ExistingVaultMatcher<'a> {
    fn build(services: &'a [Service]) -> Self {
        let mut preset_candidates: HashMap<&'static str, Vec<usize>> = HashMap::new();
        let mut domain_candidates: HashMap<String, Vec<usize>> = HashMap::new();
        let mut existing_keys_by_service = Vec::with_capacity(services.len());

        for (idx, svc) in services.iter().enumerate() {
            let mut svc_presets: HashSet<&'static str> = HashSet::new();
            let mut svc_domains: HashSet<String> = HashSet::new();
            let mut account_keys: HashSet<String> = HashSet::new();

            if let Some(p) = resolve_preset_by_name(&svc.name) {
                svc_presets.insert(p.id);
            }

            for acc in &svc.accounts {
                let (packed_email, _, _) = unpack_account_notes(acc.notes.as_deref());
                let acc_domain = acc
                    .url
                    .as_deref()
                    .and_then(extract_host)
                    .map(|h| extract_root_domain(&h));

                if let Some(ref url_raw) = acc.url {
                    if let Some(p) = resolve_preset_by_url(url_raw) {
                        svc_presets.insert(p.id);
                    }
                }
                if let Some(ref d) = acc_domain {
                    if !d.is_empty() {
                        svc_domains.insert(d.clone());
                    }
                }

                for key in account_dedup_keys(&acc.username, &packed_email) {
                    account_keys.insert(key);
                }
            }

            // Only associate an existing service via domain when all URL-bearing accounts in that
            // service belong coherently to a single domain or preset, avoiding merges into mixed catch-all folders.
            if svc_presets.len() == 1 {
                let pid = *svc_presets.iter().next().unwrap();
                preset_candidates.entry(pid).or_default().push(idx);
            }
            if svc_domains.len() == 1 {
                let dom = svc_domains.iter().next().unwrap().clone();
                domain_candidates.entry(dom).or_default().push(idx);
            }

            existing_keys_by_service.push(account_keys);
        }

        let exclusive_preset_to_service = preset_candidates
            .into_iter()
            .filter_map(|(k, v)| if v.len() == 1 { Some((k, v[0])) } else { None })
            .collect();

        let exclusive_domain_to_service = domain_candidates
            .into_iter()
            .filter_map(|(k, v)| if v.len() == 1 { Some((k, v[0])) } else { None })
            .collect();

        Self {
            services,
            exclusive_preset_to_service,
            exclusive_domain_to_service,
            existing_keys_by_service,
        }
    }

    fn match_existing_service(
        &self,
        service_name: &str,
        preset: Option<&'static PresetMapping>,
        root_domain: Option<&str>,
    ) -> Option<usize> {
        let norm_name = service_name.trim().to_lowercase();
        if let Some(idx) = self
            .services
            .iter()
            .position(|s| s.name.trim().to_lowercase() == norm_name)
        {
            return Some(idx);
        }

        if let Some(p) = preset {
            if let Some(idx) = self.services.iter().position(|s| {
                let sn = s.name.trim().to_lowercase();
                sn == p.canonical_name.to_ascii_lowercase()
                    || p.aliases.iter().any(|alias| *alias == sn)
            }) {
                return Some(idx);
            }
            if let Some(&idx) = self.exclusive_preset_to_service.get(p.id) {
                return Some(idx);
            }
        }

        if let Some(dom) = root_domain {
            if let Some(&idx) = self.exclusive_domain_to_service.get(dom) {
                return Some(idx);
            }
        }

        None
    }

    fn has_duplicate_account(&self, service_idx: usize, username: &str, email: &str) -> bool {
        let Some(keys) = self.existing_keys_by_service.get(service_idx) else {
            return false;
        };
        account_dedup_keys(username, email)
            .into_iter()
            .any(|k| keys.contains(&k))
    }
}

fn account_dedup_keys(username: &str, email: &str) -> Vec<String> {
    let mut keys = Vec::new();
    let u = username.trim().to_ascii_lowercase();
    let e = email.trim().to_ascii_lowercase();
    if !e.is_empty() {
        keys.push(format!("id:{}", e));
    }
    if !u.is_empty() && u != e {
        keys.push(format!("id:{}", u));
    }
    if keys.is_empty() {
        keys.push("empty".to_string());
    }
    keys
}

/// Parses raw CSV or JSON bytes against the current vault snapshot and produces both a sanitized UI preview
/// and an internal secret-bearing pending import buffer stored only inside Rust RAM.
pub fn parse_and_preview_external_import(
    raw_bytes: &[u8],
    file_name: &str,
    source_hint: Option<&str>,
    current_vault: &VaultData,
) -> Result<(ExternalImportPreview, PendingExternalImport), String> {
    if raw_bytes.len() > MAX_EXTERNAL_IMPORT_BYTES {
        return Err("External import file exceeds maximum size limit (10 MB)".to_string());
    }
    if raw_bytes.is_empty() {
        return Err("External import file is empty".to_string());
    }

    let text = Zeroizing::new(
        String::from_utf8(raw_bytes.to_vec())
            .map_err(|_| "External import file is not valid UTF-8 text".to_string())?,
    );

    let trimmed_start = text.strip_prefix('\u{FEFF}').unwrap_or(&text).trim_start();
    if trimmed_start.is_empty() {
        return Err("External import file is empty".to_string());
    }

    let (detected_format, parsed_entries, skipped_unsupported) = if trimmed_start.starts_with('{') || trimmed_start.starts_with('[') {
        parse_bitwarden_or_json(&text)?
    } else {
        parse_csv_credentials(&text, source_hint)?
    };

    let matcher = ExistingVaultMatcher::build(&current_vault.services);
    let mut pending_entries = Vec::with_capacity(parsed_entries.len());
    let mut seen_in_batch: HashMap<String, HashSet<String>> = HashMap::new();
    let mut grouped_map: BTreeMap<String, ExternalImportPreviewGroup> = BTreeMap::new();
    let mut group_order: Vec<String> = Vec::new();

    for cred in parsed_entries {
        let host = extract_host(&cred.url);
        let root_domain = host.as_deref().map(extract_root_domain);

        let preset = resolve_preset_by_url(&cred.url).or_else(|| resolve_preset_by_name(&cred.name));

        let provisional_service_name = if let Some(p) = preset {
            p.canonical_name.to_string()
        } else {
            format_display_url_or_title(&cred.name, host.as_deref(), root_domain.as_deref())
        };

        let existing_svc_idx = matcher.match_existing_service(
            &provisional_service_name,
            preset,
            root_domain.as_deref(),
        );

        let (group_key, service_name, existing_service_id, existing_service_name, resolved_preset_id) =
            if let Some(idx) = existing_svc_idx {
                let svc = &matcher.services[idx];
                (
                    format!("existing:{}", svc.id),
                    svc.name.clone(),
                    Some(svc.id.clone()),
                    Some(svc.name.clone()),
                    preset.map(|p| p.id.to_string()),
                )
            } else if let Some(p) = preset {
                (
                    format!("preset:{}", p.id),
                    p.canonical_name.to_string(),
                    None,
                    None,
                    Some(p.id.to_string()),
                )
            } else if let Some(ref root) = root_domain {
                (
                    format!("domain:{}", root),
                    provisional_service_name.clone(),
                    None,
                    None,
                    None,
                )
            } else {
                (
                    format!("title:{}", provisional_service_name.to_lowercase()),
                    provisional_service_name.clone(),
                    None,
                    None,
                    None,
                )
            };

        let primary_identifier = if !cred.email.is_empty() {
            cred.email.clone()
        } else {
            cred.username.clone()
        };
        let is_email_like = !cred.email.is_empty() || looks_like_email(&cred.username);

        // Compute readable account label distinct from parent service name / raw hostname.
        let clean_name = cred.name.trim();
        let norm_clean_name = clean_name.to_lowercase();
        let name_equals_service = clean_name.is_empty()
            || clean_name.eq_ignore_ascii_case(&service_name)
            || preset.map_or(false, |p| p.aliases.iter().any(|a| *a == norm_clean_name))
            || host.as_deref().map_or(false, |h| clean_name.eq_ignore_ascii_case(h))
            || root_domain.as_deref().map_or(false, |r| clean_name.eq_ignore_ascii_case(r));

        let label = if !name_equals_service {
            clean_name.to_string()
        } else if !primary_identifier.is_empty() {
            primary_identifier.clone()
        } else {
            String::new()
        };

        // Check duplicate against existing vault first, then within the imported file.
        let mut is_duplicate = false;
        let mut duplicate_reason: Option<String> = None;

        if let Some(idx) = existing_svc_idx {
            if matcher.has_duplicate_account(idx, &cred.username, &cred.email) {
                is_duplicate = true;
                duplicate_reason = Some("existing_account".to_string());
            }
        }

        let batch_keys = seen_in_batch.entry(group_key.clone()).or_default();
        let dedup_keys = account_dedup_keys(&cred.username, &cred.email);
        if !is_duplicate && dedup_keys.iter().any(|k| batch_keys.contains(k)) {
            is_duplicate = true;
            duplicate_reason = Some("same_file".to_string());
        }
        for k in dedup_keys {
            batch_keys.insert(k);
        }

        let mut combined_notes = cred.notes;
        if !cred.totp.is_empty() {
            if combined_notes.is_empty() {
                combined_notes = format!("TOTP: {}", cred.totp);
            } else {
                combined_notes = format!("{}\nTOTP: {}", combined_notes, cred.totp);
            }
        }

        let entry_id = new_uuid_v4();
        let clean_url = if cred.url.trim().is_empty() {
            None
        } else {
            Some(cred.url.trim().to_string())
        };
        let has_password = !cred.password.as_str().is_empty();
        let has_notes = !combined_notes.trim().is_empty();

        if !grouped_map.contains_key(&group_key) {
            group_order.push(group_key.clone());
            grouped_map.insert(
                group_key.clone(),
                ExternalImportPreviewGroup {
                    group_key: group_key.clone(),
                    service_name: service_name.clone(),
                    preset_id: resolved_preset_id.clone(),
                    existing_service_id: existing_service_id.clone(),
                    existing_service_name: existing_service_name.clone(),
                    accounts: Vec::new(),
                },
            );
        }

        if let Some(group) = grouped_map.get_mut(&group_key) {
            group.accounts.push(ExternalImportPreviewAccount {
                entry_id: entry_id.clone(),
                label: label.clone(),
                raw_username: cred.username.clone(),
                raw_email: cred.email.clone(),
                url: clean_url.clone(),
                has_password,
                has_notes,
                looks_like_email: is_email_like,
                is_duplicate,
                duplicate_reason,
            });
        }

        pending_entries.push(PendingExternalEntry {
            entry_id,
            group_key,
            service_name,
            preset_id: resolved_preset_id,
            existing_service_id,
            label,
            raw_username: cred.username,
            raw_email: cred.email,
            password: cred.password,
            notes: combined_notes,
            url: clean_url,
            looks_like_email: is_email_like,
            is_duplicate,
        });
    }

    let groups: Vec<ExternalImportPreviewGroup> = group_order
        .into_iter()
        .filter_map(|k| grouped_map.remove(&k))
        .collect();

    let import_id = new_uuid_v4();
    let total_parsed = pending_entries.len();

    let preview = ExternalImportPreview {
        import_id: import_id.clone(),
        detected_format: detected_format.clone(),
        source_file_name: file_name.to_string(),
        total_parsed,
        skipped_unsupported,
        groups,
    };

    let pending = PendingExternalImport {
        import_id,
        detected_format,
        entries: pending_entries,
    };

    Ok((preview, pending))
}

/// Applies selected entries from `PendingExternalImport` into `VaultData`, creating or merging
/// services cleanly and updating `updated_at`.
pub fn apply_external_import(
    vault: &mut VaultData,
    pending: PendingExternalImport,
    options: CommitExternalImportOptions,
) -> Result<CommitExternalImportStats, String> {
    for icon in options.preset_icons.values() {
        if icon.len() > MAX_IMPORT_ICON_BYTES {
            return Err("Icon data exceeds maximum allowed size (500 KB)".to_string());
        }
    }

    let selected_set: HashSet<String> = options.selected_entry_ids.into_iter().collect();
    if selected_set.is_empty() {
        return Err("No accounts were selected for import.".to_string());
    }

    let mut added_accounts = 0usize;
    let mut added_services = 0usize;
    let mut skipped_duplicates = 0usize;
    let mut merged_service_ids: HashSet<String> = HashSet::new();
    let mut created_group_to_service_id: HashMap<String, String> = HashMap::new();

    for entry in pending.entries {
        if !selected_set.contains(&entry.entry_id) {
            if entry.is_duplicate && options.skip_duplicates {
                skipped_duplicates += 1;
            }
            continue;
        }
        if options.skip_duplicates && entry.is_duplicate {
            skipped_duplicates += 1;
            continue;
        }

        // Resolve final email & username fields according to `auto_classify_emails` preference.
        let (final_username, final_email) = if !entry.raw_email.is_empty() {
            (entry.raw_username.clone(), entry.raw_email.clone())
        } else if options.auto_classify_emails && looks_like_email(&entry.raw_username) {
            (String::new(), entry.raw_username.trim().to_string())
        } else {
            (entry.raw_username.clone(), String::new())
        };

        let packed_notes = pack_account_notes(&final_email, "", &entry.notes);

        let account = Account {
            id: new_uuid_v4(),
            label: entry.label,
            username: final_username,
            password: entry.password,
            notes: packed_notes,
            url: entry.url,
            account_kind: Some(AccountKind::Login),
        };

        // Determine target existing or newly-created service inside `vault.services`.
        let target_svc_idx = if let Some(ref existing_id) = entry.existing_service_id {
            vault.services.iter().position(|s| &s.id == existing_id)
        } else if let Some(created_id) = created_group_to_service_id.get(&entry.group_key) {
            vault.services.iter().position(|s| &s.id == created_id)
        } else {
            None
        };

        if let Some(idx) = target_svc_idx {
            let svc_id = vault.services[idx].id.clone();
            if entry.existing_service_id.is_some() {
                merged_service_ids.insert(svc_id);
            }
            vault.services[idx].accounts.push(account);
            added_accounts += 1;
        } else {
            let overridden_name = options
                .service_name_overrides
                .get(&entry.group_key)
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .unwrap_or_else(|| entry.service_name.clone());

            // Check if a service created earlier in the vault or via override already matches by exact name.
            if let Some(idx) = vault
                .services
                .iter()
                .position(|s| s.name.trim().eq_ignore_ascii_case(&overridden_name))
            {
                let svc_id = vault.services[idx].id.clone();
                if !created_group_to_service_id.values().any(|v| v == &svc_id) {
                    merged_service_ids.insert(svc_id);
                }
                vault.services[idx].accounts.push(account);
                added_accounts += 1;
            } else {
                let new_service_id = new_uuid_v4();
                let icon_data = entry
                    .preset_id
                    .as_deref()
                    .and_then(|pid| options.preset_icons.get(pid))
                    .cloned();

                let new_service = Service {
                    id: new_service_id.clone(),
                    name: overridden_name,
                    icon_data,
                    accounts: vec![account],
                };
                vault.services.push(new_service);
                created_group_to_service_id.insert(entry.group_key, new_service_id);
                added_services += 1;
                added_accounts += 1;
            }
        }
    }

    if added_accounts == 0 {
        return Err("No accounts were selected for import.".to_string());
    }

    Ok(CommitExternalImportStats {
        added_accounts,
        added_services,
        merged_services: merged_service_ids.len(),
        skipped_duplicates,
    })
}
