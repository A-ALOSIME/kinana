use std::collections::HashMap;
use tempfile::tempdir;

use kinana_core::{
    account_ops::unpack_account_notes,
    external_import::{
        apply_external_import, extract_host, extract_root_domain, looks_like_email,
        parse_and_preview_external_import, CommitExternalImportOptions, MAX_EXTERNAL_IMPORT_BYTES,
        MAX_IMPORT_ICON_BYTES,
    },
    models::{Account, AccountKind, SecretString, Service, VaultData},
    storage::VaultStorage,
};

#[test]
fn test_chrome_csv_groups_multi_accounts_and_matches_presets() {
    let csv_with_bom = "\u{FEFF}name,url,username,password,note\r\n\
        Google,https://accounts.google.com/signin,ahmad@gmail.com,SecretGooglePass1!,\"Personal, primary\nline2\"\r\n\
        Gmail Work,https://mail.google.com/,work@gmail.com,SecretGooglePass2!,Work mail\r\n\
        Firebase Console,https://firebase.google.com/,dev@gmail.com,SecretFirebase9!,Project ops\r\n\
        GitHub,https://github.com/login,a-alosime,GitSecret!99,\r\n\
        Al Rajhi,https://www.alrajhibank.com.sa/login,10928374,BankSecret!77,\r\n";

    let vault = VaultData::default();
    let (preview, pending) =
        parse_and_preview_external_import(csv_with_bom.as_bytes(), "chrome.csv", Some("auto"), &vault)
            .expect("Chrome CSV should parse cleanly");

    assert_eq!(preview.detected_format, "Chrome / Edge CSV");
    assert_eq!(preview.total_parsed, 5);
    assert_eq!(preview.skipped_unsupported, 0);
    assert_eq!(preview.groups.len(), 4);

    // 1. Verify Google grouped both accounts under a single group with preset_id = "google"
    let google_group = preview
        .groups
        .iter()
        .find(|g| g.preset_id.as_deref() == Some("google"))
        .expect("Google group expected");
    assert_eq!(google_group.accounts.len(), 2);
    assert_eq!(google_group.accounts[0].label, "ahmad@gmail.com");
    assert_eq!(google_group.accounts[1].label, "Gmail Work");
    assert!(google_group.accounts[0].looks_like_email);
    assert!(google_group.accounts[0].has_notes);

    // 2. Verify Firebase subdomain override resolved separately from Google
    let firebase_group = preview
        .groups
        .iter()
        .find(|g| g.preset_id.as_deref() == Some("firebase"))
        .expect("Firebase group expected");
    assert_eq!(firebase_group.accounts.len(), 1);

    // 3. Verify Al Rajhi multi-part TLD `.com.sa` matched cleanly
    let rajhi_group = preview
        .groups
        .iter()
        .find(|g| g.preset_id.as_deref() == Some("alrajhibank"))
        .expect("Al Rajhi Bank group expected");
    assert!(!rajhi_group.accounts[0].looks_like_email);

    // 4. Security invariant: preview serialized JSON must NEVER leak plaintext passwords!
    let serialized_preview = serde_json::to_string(&preview).unwrap();
    for leaked in [
        "SecretGooglePass1!",
        "SecretGooglePass2!",
        "SecretFirebase9!",
        "GitSecret!99",
        "BankSecret!77",
    ] {
        assert!(
            !serialized_preview.contains(leaked),
            "Plaintext password '{}' leaked into preview DTO!",
            leaked
        );
    }

    assert_eq!(pending.entries.len(), 5);
}

#[test]
fn test_firefox_safari_bitwarden_proton_keepass_lastpass_and_1password_formats() {
    let vault = VaultData::default();

    // Firefox CSV
    let firefox = "url,username,password,httpRealm,formActionOrigin,guid\n\
        https://twitter.com/login,user_x,PassX123,,,g1\n\
        https://x.com/i/flow/login,user_x2,PassX456,,,g2\n";
    let (ff_prev, _) =
        parse_and_preview_external_import(firefox.as_bytes(), "firefox.csv", Some("auto"), &vault)
            .expect("Firefox CSV failed");
    assert_eq!(ff_prev.detected_format, "Firefox CSV");
    // Both twitter.com and x.com must group together under `x`!
    assert_eq!(ff_prev.groups.len(), 1);
    assert_eq!(ff_prev.groups[0].preset_id.as_deref(), Some("x"));
    assert_eq!(ff_prev.groups[0].accounts.len(), 2);

    // Safari CSV
    let safari = "Title,URL,Username,Password,Notes,OTPAuth\n\
        Apple ID,https://appleid.apple.com,me@icloud.com,AppSecret!1,Personal,otpauth://totp/Apple\n";
    let (saf_prev, saf_pend) =
        parse_and_preview_external_import(safari.as_bytes(), "Passwords.csv", Some("auto"), &vault)
            .expect("Safari CSV failed");
    assert_eq!(saf_prev.detected_format, "Safari CSV");
    assert_eq!(saf_prev.groups[0].preset_id.as_deref(), Some("apple"));
    assert!(saf_pend.entries[0].notes.contains("TOTP: otpauth://totp/Apple"));

    // Proton Pass CSV (separate email + username columns)
    let proton = "name,url,email,username,password,note,totp,vault\n\
        GitLab Work,https://gitlab.com,dev@company.org,devhandle,GitPass99,CI access,,Work\n";
    let (prot_prev, _) =
        parse_and_preview_external_import(proton.as_bytes(), "proton.csv", Some("auto"), &vault)
            .expect("Proton Pass CSV failed");
    assert_eq!(prot_prev.detected_format, "Proton Pass CSV");
    assert_eq!(prot_prev.groups[0].accounts[0].raw_email, "dev@company.org");
    assert_eq!(prot_prev.groups[0].accounts[0].raw_username, "devhandle");

    // Bitwarden CSV (skipping secure note row)
    let bw_csv = "folder,favorite,type,name,notes,fields,reprompt,login_uri,login_username,login_password,login_totp\n\
        Social,,login,Discord Main,,,,https://discord.com/login,disc@mail.com,DiscPass123,\n\
        Secrets,,note,WiFi Key,My home note,,,,,,\n";
    let (bw_prev, _) =
        parse_and_preview_external_import(bw_csv.as_bytes(), "bw.csv", Some("auto"), &vault)
            .expect("Bitwarden CSV failed");
    assert_eq!(bw_prev.detected_format, "Bitwarden CSV");
    assert_eq!(bw_prev.total_parsed, 1);
    assert_eq!(bw_prev.skipped_unsupported, 1);

    // LastPass CSV
    let lp_csv = "url,username,password,totp,extra,name,grouping,fav\n\
        https://absher.sa,1055555555,Absher!234,,,Absher Portal,Gov,0\n";
    let (lp_prev, _) =
        parse_and_preview_external_import(lp_csv.as_bytes(), "lp.csv", Some("auto"), &vault)
            .expect("LastPass CSV failed");
    assert_eq!(lp_prev.detected_format, "LastPass CSV");
    assert_eq!(lp_prev.groups[0].preset_id.as_deref(), Some("absher"));

    // 1Password CSV
    let onepw_csv = "Title,Url,Username,Password,OTPAuth,Favorite,Archived,Tags,Notes\n\
        Netflix Family,https://netflix.com,fam@mail.com,Flix!909,,true,false,,4K plan\n";
    let (op_prev, _) =
        parse_and_preview_external_import(onepw_csv.as_bytes(), "1p.csv", Some("auto"), &vault)
            .expect("1Password CSV failed");
    assert_eq!(op_prev.detected_format, "1Password CSV");
    assert_eq!(op_prev.groups[0].preset_id.as_deref(), Some("netflix"));

    // KeePassXC CSV
    let kp_csv = "Group,Title,Username,Password,URL,Notes,TOTP\n\
        Root,Steam Gaming,gamer99,St3amPass!,https://store.steampowered.com,Main,\n";
    let (kp_prev, _) =
        parse_and_preview_external_import(kp_csv.as_bytes(), "kp.csv", Some("auto"), &vault)
            .expect("KeePassXC CSV failed");
    assert_eq!(kp_prev.detected_format, "KeePassXC CSV");
    assert_eq!(kp_prev.groups[0].preset_id.as_deref(), Some("steam"));
}

#[test]
fn test_bitwarden_json_unencrypted_and_encrypted_rejection() {
    let vault = VaultData::default();

    let encrypted_json = r#"{"encrypted": true, "encKeyValidation_DO_NOT_EDIT": "abc"}"#;
    let err = parse_and_preview_external_import(
        encrypted_json.as_bytes(),
        "bw-enc.json",
        Some("auto"),
        &vault,
    )
    .unwrap_err();
    assert!(err.contains("Encrypted Bitwarden JSON"));

    let valid_json = r#"{
      "encrypted": false,
      "folders": [{"id": "f1", "name": "Tech"}],
      "items": [
        {
          "type": 1,
          "folderId": "f1",
          "name": "Custom Portal",
          "notes": null,
          "login": {
            "username": "admin@custom.org",
            "password": "JsonPassword!88",
            "uris": [{"uri": "https://portal.custom.org/auth"}],
            "totp": "JBSWY3DPEHPK3PXP"
          }
        },
        {
          "type": 2,
          "name": "Secure Note Only",
          "notes": "Not a login"
        }
      ]
    }"#;
    let (prev, pend) =
        parse_and_preview_external_import(valid_json.as_bytes(), "bw.json", Some("auto"), &vault)
            .expect("Bitwarden unencrypted JSON should parse");
    assert_eq!(prev.detected_format, "Bitwarden JSON");
    assert_eq!(prev.total_parsed, 1);
    assert_eq!(prev.skipped_unsupported, 1);
    assert_eq!(prev.groups[0].service_name, "Custom Portal");
    assert!(pend.entries[0].notes.contains("Folder: Tech"));
    assert!(pend.entries[0].notes.contains("TOTP: JBSWY3DPEHPK3PXP"));
    assert!(!serde_json::to_string(&prev).unwrap().contains("JsonPassword!88"));
}

#[test]
fn test_merge_into_existing_service_dedup_and_vault_roundtrip() {
    let temp = tempdir().unwrap();
    let vault_path = temp.path().join("vault.dat");
    let storage = VaultStorage::new(&vault_path);

    let mut session = storage
        .create_new_vault("StrongMasterPass!2026", None)
        .expect("Create vault");

    // Existing vault has Google service named in Arabic ("جوجل") with one existing account,
    // and a mixed Misc folder holding two unrelated sites (which should NOT hijack new imports by domain).
    session.data.services.push(Service {
        id: "existing-google-id".to_string(),
        name: "جوجل".to_string(),
        icon_data: None,
        accounts: vec![Account {
            id: "existing-acc-1".to_string(),
            label: "Primary Email".to_string(),
            username: String::new(),
            password: SecretString::new("OldPass123!".to_string()),
            notes: kinana_core::account_ops::pack_account_notes(
                "ahmad@gmail.com",
                "",
                "Already saved",
            ),
            url: Some("https://mail.google.com".to_string()),
            account_kind: Some(AccountKind::Login),
        }],
    });
    session.data.services.push(Service {
        id: "mixed-misc-id".to_string(),
        name: "Random Sites".to_string(),
        icon_data: None,
        accounts: vec![
            Account {
                id: "misc-1".to_string(),
                label: "Reddit".to_string(),
                username: "r_user".to_string(),
                password: SecretString::new("RPass1".to_string()),
                notes: None,
                url: Some("https://reddit.com".to_string()),
                account_kind: Some(AccountKind::Login),
            },
            Account {
                id: "misc-2".to_string(),
                label: "IMDb".to_string(),
                username: "i_user".to_string(),
                password: SecretString::new("IPass2".to_string()),
                notes: None,
                url: Some("https://imdb.com".to_string()),
                account_kind: Some(AccountKind::Login),
            },
        ],
    });

    // Import CSV containing:
    // 1. Duplicate existing Google account (`ahmad@gmail.com`) -> detected as duplicate
    // 2. New Google account (`work@gmail.com`) -> merges into `existing-google-id`
    // 3. New Reddit account (`new_reddit`) -> creates new `Reddit` service instead of hijacking `Random Sites`
    // 4. Two Android app logins for WhatsApp -> merged together cleanly
    let csv_data = "name,url,username,password,note\n\
        Google,https://accounts.google.com,ahmad@gmail.com,OldPass123!,\n\
        Work Mail,https://accounts.google.com,work@gmail.com,NewWorkPass!99,\n\
        Reddit,https://reddit.com,new_reddit,RedPass!55,\n\
        WhatsApp,android://hash@com.whatsapp/,+966500000000,WaPin!77,\n";

    let (preview, pending) =
        parse_and_preview_external_import(csv_data.as_bytes(), "import.csv", Some("auto"), &session.data)
            .expect("Preview should parse");

    let google_group = preview
        .groups
        .iter()
        .find(|g| g.existing_service_id.as_deref() == Some("existing-google-id"))
        .expect("Should match existing Arabic Google service");
    assert_eq!(google_group.accounts.len(), 2);
    assert!(google_group.accounts[0].is_duplicate);
    assert_eq!(
        google_group.accounts[0].duplicate_reason.as_deref(),
        Some("existing_account")
    );
    assert!(!google_group.accounts[1].is_duplicate);

    let reddit_group = preview
        .groups
        .iter()
        .find(|g| g.preset_id.as_deref() == Some("reddit"))
        .expect("Reddit group expected");
    assert_eq!(reddit_group.existing_service_id, None);

    let whatsapp_group = preview
        .groups
        .iter()
        .find(|g| g.preset_id.as_deref() == Some("whatsapp"))
        .expect("WhatsApp android:// URI should resolve to whatsapp preset");
    assert_eq!(whatsapp_group.accounts.len(), 1);

    let selected_ids: Vec<String> = preview
        .groups
        .iter()
        .flat_map(|g| g.accounts.iter())
        .filter(|a| !a.is_duplicate)
        .map(|a| a.entry_id.clone())
        .collect();

    let mut preset_icons = HashMap::new();
    preset_icons.insert("reddit".to_string(), "data:image/svg+xml;utf8,<svg/>".to_string());

    let stats = apply_external_import(
        &mut session.data,
        pending,
        CommitExternalImportOptions {
            selected_entry_ids: selected_ids,
            auto_classify_emails: true,
            skip_duplicates: true,
            service_name_overrides: HashMap::new(),
            preset_icons,
        },
    )
    .expect("Commit should succeed");

    assert_eq!(stats.added_accounts, 3);
    assert_eq!(stats.added_services, 2); // Reddit + WhatsApp
    assert_eq!(stats.merged_services, 1); // Existing Google
    assert_eq!(stats.skipped_duplicates, 1);

    storage.save(&mut session).expect("Save encrypted vault");
    drop(session);

    // Verify encrypted round-trip persistence across lock & unlock
    let reloaded = storage
        .unlock("StrongMasterPass!2026")
        .expect("Unlock after import save");
    assert_eq!(reloaded.data.services.len(), 4);

    let google_svc = reloaded
        .data
        .services
        .iter()
        .find(|s| s.id == "existing-google-id")
        .unwrap();
    assert_eq!(google_svc.accounts.len(), 2);
    let new_google = &google_svc.accounts[1];
    assert_eq!(new_google.password.as_str(), "NewWorkPass!99");
    let (email, _, _) = unpack_account_notes(new_google.notes.as_deref());
    assert_eq!(email, "work@gmail.com");
    assert_eq!(new_google.username, "");

    let reddit_svc = reloaded
        .data
        .services
        .iter()
        .find(|s| s.name == "Reddit")
        .unwrap();
    assert_eq!(
        reddit_svc.icon_data.as_deref(),
        Some("data:image/svg+xml;utf8,<svg/>")
    );
}

#[test]
fn test_guards_size_url_email_and_icon_validation() {
    assert!(looks_like_email("a.alosime9@gmail.com"));
    assert!(!looks_like_email("not_an_email"));
    assert!(!looks_like_email("bad @gmail.com"));
    assert_eq!(extract_host("https://user:pass@Accounts.Google.com:443/login"), Some("accounts.google.com".to_string()));
    assert_eq!(extract_root_domain("accounts.google.com"), "google.com");
    assert_eq!(extract_root_domain("www.alrajhibank.com.sa"), "alrajhibank.com.sa");

    // Clean service name normalization (`chrome://firefoxaccounts`, `KSU`, hyphenated domains, Amazon multi-TLD + email dedup)
    let cleanup_csv = "url,username,password\n\
        chrome://firefoxaccounts,me@mozilla.org,PassMoz1!\n\
        https://edugate.ksu.edu.sa,443101773,PassKsu1!\n\
        https://my-portal.dev,devuser,PassPort1!\n\
        https://www.amazon.com,AF9.VIP@gmail.com,PassAmz1!\n\
        https://www.amazon.sa,af9.vip@gmail.com,PassAmz2!\n";
    let empty_vault = VaultData::default();
    let (clean_prev, _) =
        parse_and_preview_external_import(cleanup_csv.as_bytes(), "cleanup.csv", Some("auto"), &empty_vault)
            .expect("Cleanup CSV should parse");
    assert!(
        clean_prev.groups.iter().any(|g| g.service_name == "Firefox Accounts"),
        "chrome://firefoxaccounts must map cleanly to 'Firefox Accounts'"
    );
    assert!(
        clean_prev.groups.iter().any(|g| g.service_name == "KSU"),
        "ksu.edu.sa must normalize to uppercase 'KSU'"
    );
    assert!(
        clean_prev.groups.iter().any(|g| g.service_name == "My Portal"),
        "hyphenated domain my-portal.dev must title-case cleanly to 'My Portal'"
    );
    let amazon_grp = clean_prev
        .groups
        .iter()
        .find(|g| g.service_name == "Amazon")
        .expect("amazon.com and amazon.sa must group under single Amazon service");
    assert_eq!(amazon_grp.accounts.len(), 2);
    assert!(!amazon_grp.accounts[0].is_duplicate);
    assert!(amazon_grp.accounts[1].is_duplicate);
    assert_eq!(amazon_grp.accounts[1].duplicate_reason.as_deref(), Some("same_file"));

    let vault = VaultData::default();
    let oversized = vec![b'a'; MAX_EXTERNAL_IMPORT_BYTES + 1];
    let err = parse_and_preview_external_import(&oversized, "big.csv", None, &vault).unwrap_err();
    assert!(err.contains("maximum size limit"));

    let garbage = "col1,col2\nfoo,bar\n";
    let err2 = parse_and_preview_external_import(garbage.as_bytes(), "bad.csv", None, &vault).unwrap_err();
    assert!(err2.contains("Unrecognized CSV or JSON credential format"));

    // Oversized preset icon check
    let valid_csv = "name,url,username,password\nGitHub,https://github.com,u,p\n";
    let (prev, pend) =
        parse_and_preview_external_import(valid_csv.as_bytes(), "ok.csv", None, &vault).unwrap();
    let mut bad_icons = HashMap::new();
    bad_icons.insert("github".to_string(), "x".repeat(MAX_IMPORT_ICON_BYTES + 1));
    let mut target_vault = VaultData::default();
    let err3 = apply_external_import(
        &mut target_vault,
        pend,
        CommitExternalImportOptions {
            selected_entry_ids: vec![prev.groups[0].accounts[0].entry_id.clone()],
            auto_classify_emails: true,
            skip_duplicates: true,
            service_name_overrides: HashMap::new(),
            preset_icons: bad_icons,
        },
    )
    .unwrap_err();
    assert!(err3.contains("Icon data exceeds maximum allowed size"));
}
