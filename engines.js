// engines.js — dữ liệu engine cho TAB 2 (40 engine, không cần API key)
// mode: "dork" = áp dụng cú pháp dork theo phạm vi; "raw" = dùng giá trị gốc
// (raw với Ahmia/Lyzem: bỏ quote "Tìm chính xác")
const TAB2_GROUPS = [
  {
    name: "Quốc tế (Global)",
    engines: [
      { name: "Google VN", url: "https://www.google.com/search?q={q}&gl=vn&hl=vi", mode: "dork", lang: "vi" },
      { name: "Google Global", url: "https://www.google.com/search?q={q}&hl=en", mode: "dork", lang: "en" },
      { name: "Bing VN", url: "https://www.bing.com/search?q={q}&mkt=vi-VN", mode: "dork", lang: "vi" },
      { name: "DuckDuckGo", url: "https://duckduckgo.com/?q={q}", mode: "dork", lang: "en" },
      { name: "Brave Search", url: "https://search.brave.com/search?q={q}", mode: "dork", lang: "en" },
      { name: "Yahoo", url: "https://search.yahoo.com/search?p={q}", mode: "dork", lang: "en" },
      { name: "Startpage", url: "https://www.startpage.com/sp/search?query={q}", mode: "dork", lang: "en" },
      { name: "Ecosia", url: "https://www.ecosia.org/search?q={q}", mode: "dork", lang: "en" },
      { name: "Swisscows", url: "https://swisscows.com/en/web?query={q}", mode: "dork", lang: "en" },
      { name: "Mojeek", url: "https://www.mojeek.com/search?q={q}", mode: "dork", lang: "en" }
    ]
  },
  {
    name: "Khu vực",
    engines: [
      { name: "Cốc Cốc (VN)", url: "https://coccoc.com/search?query={q}", mode: "raw", lang: "vi" },
      { name: "Yandex (Nga)", url: "https://yandex.com/search/?text={q}", mode: "dork", lang: "ru" },
      { name: "Mail.ru (Nga)", url: "https://go.mail.ru/search?q={q}", mode: "raw", lang: "ru" },
      { name: "Rambler (Nga)", url: "https://nova.rambler.ru/search?query={q}", mode: "raw", lang: "ru" },
      { name: "Baidu (Trung)", url: "https://www.baidu.com/s?wd={q}", mode: "raw", lang: "zh-CN" },
      { name: "Sogou (Trung)", url: "https://www.sogou.com/web?query={q}", mode: "raw", lang: "zh-CN" },
      { name: "360 So (Trung)", url: "https://www.so.com/s?q={q}", mode: "raw", lang: "zh-CN" },
      { name: "Naver (Hàn)", url: "https://search.naver.com/search.naver?query={q}", mode: "raw", lang: "ko" },
      { name: "Daum (Hàn)", url: "https://search.daum.net/search?q={q}", mode: "raw", lang: "ko" },
      { name: "Yahoo JP (Nhật)", url: "https://search.yahoo.co.jp/search?p={q}", mode: "raw", lang: "ja" },
      { name: "Qwant (Pháp)", url: "https://www.qwant.com/?q={q}", mode: "raw", lang: "fr" },
      { name: "MetaGer (Đức)", url: "https://metager.de/meta/meta.ger3?eingabe={q}", mode: "raw", lang: "de" },
      { name: "Seznam (Séc)", url: "https://search.seznam.cz/?q={q}", mode: "raw", lang: "cs" },
      { name: "Google Ấn Độ", url: "https://www.google.com/search?q={q}&gl=in&hl=en", mode: "dork", lang: "en" },
      { name: "Google Thái Lan", url: "https://www.google.com/search?q={q}&gl=th&hl=th", mode: "dork", lang: "th" }
    ]
  },
  {
    name: "Kiến thức & Media",
    engines: [
      { name: "Wikipedia VI", url: "https://vi.wikipedia.org/w/index.php?search={q}", mode: "raw", lang: "vi" },
      { name: "Wikipedia EN", url: "https://en.wikipedia.org/w/index.php?search={q}", mode: "raw", lang: "en" },
      { name: "YouTube", url: "https://www.youtube.com/results?search_query={q}", mode: "raw", lang: "en" },
      { name: "Reddit", url: "https://www.reddit.com/search/?q={q}", mode: "raw", lang: "en" },
      { name: "X (Twitter)", url: "https://x.com/search?q={q}", mode: "raw", lang: "en" },
      { name: "Google Scholar", url: "https://scholar.google.com/scholar?q={q}", mode: "dork", lang: "en" },
      { name: "Archive.org TXT", url: "https://archive.org/search?query={q}", mode: "raw", lang: "en" }
    ]
  },
  {
    name: "OSINT / Leak / Dark Web",
    engines: [
      { name: "GitHub Code", url: "https://github.com/search?q={q}&type=code", mode: "dork", lang: "en" },
      { name: "Intelligence X", url: "https://intelx.io/?s={q}", mode: "raw", lang: "en" },
      { name: "Ahmia (DarkWeb)", url: "https://ahmia.fi/search/?q={q}", mode: "raw", stripQuotes: true, lang: "en" },
      { name: "Lyzem (Tele)", url: "https://lyzem.com/search?q={q}", mode: "raw", stripQuotes: true, lang: "en" },
      { name: "Facebook", url: "https://www.facebook.com/search/top?q={q}", mode: "raw", lang: "en" },
      { name: "Grayhat (S3)", url: "https://grayhatwarfare.com/search?keywords={q}", mode: "raw", lang: "en" },
      { name: "Shodan", url: "https://www.shodan.io/search?query={q}", mode: "raw", lang: "en" },
      { name: "HIBP (Web)", url: "https://haveibeenpwned.com/unifiedsearch/{q}", mode: "raw", usesEmail: true, lang: "en" }
    ]
  }
];

// Dork templates — F = giá trị một trường
const DORK_TEMPLATES = [
  { id: "direct", label: "Trực tiếp", tpl: "F" },
  { id: "files", label: "Files", tpl: '"F" (filetype:pdf OR filetype:xlsx OR filetype:xls OR filetype:csv OR filetype:doc OR filetype:docx)' },
  { id: "gdrive", label: "GG Drive", tpl: '(site:docs.google.com OR site:drive.google.com) "F"' },
  { id: "docs", label: "Kho tài liệu", tpl: '(site:scribd.com OR site:123docz.net OR site:studocu.com) "F"' },
  { id: "social", label: "FB & Telegram", tpl: '(site:facebook.com OR site:t.me) "F"' },
  { id: "paste", label: "Pastebin/Notion/Trello", tpl: '(site:pastebin.com OR site:notion.site OR site:trello.com) "F"' }
];
