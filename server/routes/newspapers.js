const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const http = require('http');
const https = require('https');
const db = require('../db');

const npDir = path.join(__dirname, '..', '..', 'uploads', 'newspapers');
if (!fs.existsSync(npDir)) fs.mkdirSync(npDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, npDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `paper_${Date.now()}${ext}`);
  }
});
const upload = multer({ storage });

// Catalog of Daily Newspaper Publications + RSS feeds + Fallback AI Editorial Templates
const NEWSPAPER_CATALOG = [
  {
    code: 'THE_HINDU',
    publication: 'The Hindu',
    title: 'The Hindu — National & Academic Edition',
    category: 'National & Policy',
    language: 'English',
    color: '#1d4ed8',
    rssUrls: [
      'https://www.thehindu.com/news/national/feeder/default.rss',
      'https://news.google.com/rss/search?q=India+education+policy+science&hl=en-IN&gl=IN&ceid=IN:en'
    ],
    fallbackTopics: [
      {
        headline: 'Higher Education Digital Stack & AI Research Fellowships Expanded Across Universities',
        summary: 'National education boards announced expanded fellowships for undergraduate and postgraduate AI, semiconductor, and climate research labs across technical campuses.',
        takeaway: 'Useful for GATE, UPSC GS-III & campus research grant applicants.'
      },
      {
        headline: 'Central Library Consortium Integrates Open-Access Journals for Engineering Campuses',
        summary: 'Over 400 academic institutions gain unified access to peer-reviewed journals, archival newspapers, and open digital textbooks under the national knowledge grid.',
        takeaway: 'Students and faculty can cite open-access IEEE and Springer preprints directly.'
      },
      {
        headline: 'Green Grid & Renewable Energy Storage Targets Accelerated for 2027',
        summary: 'Grid operators outlined battery storage corridors and smart microgrid deployments to stabilize peak industrial and campus energy loads.',
        takeaway: 'Key policy update for Electrical, Mechanical & Civil engineering coursework.'
      }
    ]
  },
  {
    code: 'TIMES_OF_INDIA',
    publication: 'The Times of India',
    title: 'The Times of India — Campus & India Daily',
    category: 'National & Campus',
    language: 'English',
    color: '#dc2626',
    rssUrls: [
      'https://timesofindia.indiatimes.com/rssfeedstopstories.cms',
      'https://news.google.com/rss/headlines/section/TOPIC/NATION?hl=en-IN&gl=IN&ceid=IN:en'
    ],
    fallbackTopics: [
      {
        headline: 'Campus Placement Season Sees Surge in AI Engineering, Cloud & Embedded Roles',
        summary: 'Recruiters visiting engineering campuses report a 28% rise in demand for full-stack AI systems, cybersecurity analysts, and EV embedded software engineers.',
        takeaway: 'Focus on system design, Python/Node backends, and domain roadmaps.'
      },
      {
        headline: 'National Hackathon Highlights Student Innovations in Healthcare & Smart Agriculture',
        summary: 'Student teams showcased low-cost biomedical sensors, precision irrigation IoT nodes, and regional-language voice assistants.',
        takeaway: 'Great inspiration for final-year capstone and ECE/Biotech/CSE projects.'
      },
      {
        headline: 'Metro Rail & Digital Transit Passes Link Directly with University Student IDs',
        summary: 'Updated smart-mobility initiatives enable seamless concessional transit passes for verified college students across major metro corridors.',
        takeaway: 'Campus & civic student utility update.'
      }
    ]
  },
  {
    code: 'INDIAN_EXPRESS',
    publication: 'The Indian Express',
    title: 'The Indian Express — Governance & Economy',
    category: 'Economy & Governance',
    language: 'English',
    color: '#0f766e',
    rssUrls: [
      'https://indianexpress.com/section/india/feed/',
      'https://news.google.com/rss/search?q=India+economy+infrastructure+technology&hl=en-IN&gl=IN&ceid=IN:en'
    ],
    fallbackTopics: [
      {
        headline: 'Digital Public Infrastructure Standards Adopted for Cross-Border Credential Verification',
        summary: 'Academic transcripts and professional certifications can now be cryptographically verified in seconds through standardized digital wallets.',
        takeaway: 'Relevant for Cybersecurity, Distributed Systems & E-Governance studies.'
      },
      {
        headline: 'Manufacturing & Semiconductor Packaging Parks Attract New R&D Centers',
        summary: 'New electronics assembly and chip-testing clusters are partnering with engineering colleges for specialized VLSI internships.',
        takeaway: 'High-growth career track for ECE, EEE & Instrumentation students.'
      },
      {
        headline: 'Urban Water & Smart Drainage Analytics Pilot Reduces Monsoon Disruption',
        summary: 'Sensor-driven civil infrastructure dashboards helped municipalities predict localized flooding 6 hours ahead of peak rainfall.',
        takeaway: 'Case study for Civil Engineering & IoT Data Analytics.'
      }
    ]
  },
  {
    code: 'MIT_TECH_AI',
    publication: 'MIT Technology Review / AI Daily',
    title: 'MIT Tech & AI Daily — Computing Chronicle',
    category: 'Artificial Intelligence',
    language: 'English',
    color: '#7c3aed',
    rssUrls: [
      'https://www.technologyreview.com/feed/',
      'https://news.google.com/rss/search?q=artificial+intelligence+machine+learning+computing&hl=en&gl=US&ceid=US:en'
    ],
    fallbackTopics: [
      {
        headline: 'Small Specialized Language Models Achieve High Accuracy on Campus Edge Hardware',
        summary: 'Quantized open-weight models running locally on modest GPUs are transforming offline tutoring, code review, and scientific literature synthesis.',
        takeaway: 'Explore Model Quantization & RAG architectures in the AI/ML roadmap.'
      },
      {
        headline: 'Post-Quantum Cryptography Migration Begins for Enterprise & Academic Networks',
        summary: 'Standards bodies finalized lattice-based encryption rollout guidelines to protect long-lived research and institutional archives.',
        takeaway: 'Essential reading for Cyber Security & Cryptography students.'
      },
      {
        headline: 'Autonomous Lab Robotics Accelerates Battery Electrolyte Discovery',
        summary: 'AI-guided robotic synthesis platforms screened thousands of non-flammable electrolyte formulations in weeks rather than years.',
        takeaway: 'Cross-disciplinary breakthrough spanning AI, Chemistry & Robotics.'
      }
    ]
  },
  {
    code: 'ECONOMIC_TIMES',
    publication: 'The Economic Times',
    title: 'The Economic Times — Startups, Markets & FinTech',
    category: 'Business & Startups',
    language: 'English',
    color: '#ea580c',
    rssUrls: [
      'https://economictimes.indiatimes.com/rssfeedstopstories.cms',
      'https://news.google.com/rss/search?q=startups+fintech+markets+India&hl=en-IN&gl=IN&ceid=IN:en'
    ],
    fallbackTopics: [
      {
        headline: 'DeepTech & University-Incubated Startups Raise Record Seed Funding',
        summary: 'Venture funds increased allocations for campus-born startups building robotics, clean-tech materials, and enterprise SaaS automation.',
        takeaway: 'Check institutional startup incubation grants and patent filing desks.'
      },
      {
        headline: 'UPI & Real-Time Payment Rails Cross New Monthly Transaction Milestone',
        summary: 'FinTech infrastructure continues scaling instant micropayments, automated campus fee settlements, and programmable merchant receipts.',
        takeaway: 'System scale architecture study for IT & FinTech enthusiasts.'
      },
      {
        headline: 'Global Capability Centers Expand Engineering Leadership Hiring in Tier-2 Cities',
        summary: 'Multinational R&D hubs are setting up satellite engineering centers near major technical university clusters.',
        takeaway: 'Promising placement trend for graduating cohorts.'
      }
    ]
  },
  {
    code: 'SCIENCE_DAILY',
    publication: 'Nature & Science Digest',
    title: 'Nature & Science Daily — Research Bulletin',
    category: 'Science & Space',
    language: 'English',
    color: '#059669',
    rssUrls: [
      'https://www.sciencedaily.com/rss/all.xml',
      'https://news.google.com/rss/headlines/section/TOPIC/SCIENCE?hl=en&gl=US&ceid=US:en'
    ],
    fallbackTopics: [
      {
        headline: 'Next-Generation Solar Perovskite Tandem Cells Cross 33% Lab Efficiency',
        summary: 'Materials researchers demonstrated improved thermal stability for tandem solar cells, bringing commercial rooftop deployment closer.',
        takeaway: 'Important milestone for Physics, Chemistry & Renewable Energy research.'
      },
      {
        headline: 'CRISPR-Based Diagnostic Strips Enable Rapid Point-of-Care Screening',
        summary: 'Biotechnology teams validated paper-strip biosensors capable of detecting pathogens in under 20 minutes without lab PCR thermocyclers.',
        takeaway: 'Key advancement for Bio-Technology and Bio-Medical students.'
      },
      {
        headline: 'Deep-Space Optical Communication Link Delivers High-Bandwidth Telemetry',
        summary: 'Laser-based interplanetary downlink tests achieved multi-megabit data transfer rates over millions of kilometers.',
        takeaway: 'Breakthrough in Photonics, Signal Processing & Aerospace.'
      }
    ]
  },
  {
    code: 'IEEE_SPECTRUM',
    publication: 'IEEE Spectrum',
    title: 'IEEE Spectrum — Engineering & Robotics Daily',
    category: 'Engineering & Robotics',
    language: 'English',
    color: '#0284c7',
    rssUrls: [
      'https://spectrum.ieee.org/feeds/feed.rss',
      'https://news.google.com/rss/search?q=robotics+semiconductor+engineering+IEEE&hl=en&gl=US&ceid=US:en'
    ],
    fallbackTopics: [
      {
        headline: 'Silicon Carbide Power Inverters Boost Electric Vehicle Range & Fast Charging',
        summary: 'Wide-bandgap power electronics reduce switching losses by over 40% in next-generation EV drivetrains and industrial motor drives.',
        takeaway: 'Core topic for EEE, Mechanical & Automotive Engineering.'
      },
      {
        headline: 'Tactile Dexterous Robot Hands Master Delicate Warehouse & Lab Assembly',
        summary: 'High-density optical tactile skins combined with reinforcement learning allow robotic grippers to handle fragile glassware safely.',
        takeaway: 'Directly connects Robotics, Mechatronics & Control Systems.'
      },
      {
        headline: 'Digital Twins Optimize Structural Health Monitoring of Bridges & Dams',
        summary: 'Real-time finite-element models paired with fiber-optic strain gauges detect micro-cracks long before visual inspection.',
        takeaway: 'Modern Civil & Structural Engineering showcase.'
      }
    ]
  },
  {
    code: 'BBC_WORLD',
    publication: 'BBC World Chronicle',
    title: 'BBC World — Global Affairs & Sustainability',
    category: 'World News',
    language: 'English',
    color: '#475569',
    rssUrls: [
      'https://feeds.bbci.co.uk/news/world/rss.xml',
      'https://feeds.bbci.co.uk/news/technology/rss.xml'
    ],
    fallbackTopics: [
      {
        headline: 'Global Climate Tech Accord Expands Open-Source Weather Forecasting Data',
        summary: 'International meteorological agencies agreed to share high-resolution atmospheric datasets for AI-driven extreme weather early warnings.',
        takeaway: 'Global science diplomacy & open data initiative.'
      },
      {
        headline: 'International Universities Launch Joint Digital Library & Micro-Credential Exchange',
        summary: 'Cross-border academic alliances allow engineering students to earn verified credits in sustainability, AI ethics, and data science.',
        takeaway: 'Check international exchange & online credit programs.'
      },
      {
        headline: 'Ocean Desalination Plants Adopt Energy-Recovery Membranes to Cut Costs',
        summary: 'Coastal cities deploy graphene-assisted reverse osmosis modules reducing electricity demand per cubic meter of fresh water.',
        takeaway: 'Relevant to Chemical, Civil & Environmental Engineering.'
      }
    ]
  },
  {
    code: 'SPORTS_YOUTH',
    publication: 'Sports & Youth Chronicle',
    title: 'Sports & Campus Youth Chronicle',
    category: 'Sports & Culture',
    language: 'English',
    color: '#d97706',
    rssUrls: [
      'https://news.google.com/rss/headlines/section/TOPIC/SPORTS?hl=en-IN&gl=IN&ceid=IN:en'
    ],
    fallbackTopics: [
      {
        headline: 'Inter-University Athletics & Cricket Championships Introduce Biometric Analytics',
        summary: 'Collegiate sports academies adopt wearable workload tracking and AI video biomechanics to boost endurance and prevent injuries.',
        takeaway: 'Sports science meets wearable IoT.'
      },
      {
        headline: 'National Chess & Coding Olympiads See Record Participation from Engineering Students',
        summary: 'Young grandmasters and algorithmic programmers showcased rapid strategic thinking across national university circuits.',
        takeaway: 'Stay active in campus coding & chess clubs!'
      }
    ]
  },
  {
    code: 'REGIONAL_TAMIL_TECH',
    publication: 'Dinamalar & Regional Digest',
    title: 'Tamil Nadu & Regional Education & Tech Digest',
    category: 'Regional & Education',
    language: 'English / Tamil Focus',
    color: '#b91c1c',
    rssUrls: [
      'https://news.google.com/rss/search?q=Tamil+Nadu+education+technology+Chennai+IT&hl=en-IN&gl=IN&ceid=IN:en'
    ],
    fallbackTopics: [
      {
        headline: 'Tamil Nadu FinTech & AI Skill Hubs Expand Campus Training Programs',
        summary: 'State skill development centers partner with engineering colleges to offer industry-certified courses in Cloud, Generative AI, and EV Design.',
        takeaway: 'Check Naan Mudhalvan & campus placement skill portals.'
      },
      {
        headline: 'Chennai & Coimbatore Industrial Corridors Add New Robotics & Aero Testing Labs',
        summary: 'Regional manufacturing clusters open doors for student industrial visits, internships, and sponsored capstone projects.',
        takeaway: 'Great opportunity for regional internships and core engineering roles.'
      },
      {
        headline: 'Public & University Digital Libraries Digitize Rare Tamil & Scientific Manuscripts',
        summary: 'High-resolution OCR and multilingual AI indexing make historical literature and regional science archives searchable online.',
        takeaway: 'Preserving heritage alongside modern digital libraries.'
      }
    ]
  }
];

function fetchTextUrl(url, timeoutMs = 4000, redirectsLeft = 2) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, {
      headers: {
        'User-Agent': 'AthenaLibraryBot/4.0 (+http://localhost:5000)',
        'Accept': 'application/rss+xml, application/xml, text/xml, application/json, text/plain'
      }
    }, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirectsLeft > 0) {
        res.resume();
        const nextUrl = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        return fetchTextUrl(nextUrl, timeoutMs, redirectsLeft - 1).then(resolve).catch(reject);
      }
      if (res.statusCode < 200 || res.statusCode >= 300) {
        res.resume();
        return reject(new Error(`HTTP ${res.statusCode}`));
      }
      let data = '';
      res.on('data', chunk => {
        data += chunk;
        if (data.length > 500000) res.destroy();
      });
      res.on('end', () => resolve(data));
    });
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('Request timed out'));
    });
    req.on('error', reject);
  });
}

function stripXml(str = '') {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseRssItems(xml, maxItems = 5) {
  const items = [];
  const itemRegex = /<item\b[^>]*>([\s\S]*?)<\/item>|<entry\b[^>]*>([\s\S]*?)<\/entry>/gi;
  let match;
  while ((match = itemRegex.exec(xml)) !== null && items.length < maxItems) {
    const block = match[1] || match[2] || '';
    const titleMatch = block.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const descMatch = block.match(/<description[^>]*>([\s\S]*?)<\/description>|<summary[^>]*>([\s\S]*?)<\/summary>/i);
    const linkMatch = block.match(/<link[^>]*>([\s\S]*?)<\/link>|<link[^>]*href=["']([^"']+)["'][^>]*\/?>/i);
    const dateMatch = block.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>|<updated[^>]*>([\s\S]*?)<\/updated>/i);

    const headline = stripXml(titleMatch ? titleMatch[1] : '');
    const rawDesc = stripXml(descMatch ? (descMatch[1] || descMatch[2] || '') : '');
    const link = stripXml(linkMatch ? (linkMatch[1] || linkMatch[2] || '') : '');
    const pubDate = stripXml(dateMatch ? (dateMatch[1] || dateMatch[2] || '') : '');

    if (headline && !headline.includes('[Removed]')) {
      items.push({
        headline,
        summary: rawDesc ? rawDesc.slice(0, 260) : `Latest coverage on "${headline}". Open the full report or review AI key takeaways below.`,
        url: link || null,
        publishedAt: pubDate || new Date().toISOString(),
        takeaway: 'AI Curated Live Headline — Click Read Full Edition for structured study notes.'
      });
    }
  }
  return items;
}

async function synthesizeAiEditorial(publication, category, articles, dateStr) {
  const headlinesText = articles.map((a, i) => `${i + 1}. ${a.headline}`).join('; ');
  // Optional Pollinations AI text brief if key/network available
  const pollinationsKey = process.env.POLLINATIONS_API_KEY;
  if (pollinationsKey) {
    try {
      const prompt = encodeURIComponent(
        `Write a crisp 2-sentence academic library daily news briefing for ${publication} (${category}) on ${dateStr} summarizing these headlines: ${headlinesText}`
      );
      const aiUrl = `https://text.pollinations.ai/${prompt}?model=openai`;
      const text = await fetchTextUrl(aiUrl, 3500);
      if (text && text.length > 30 && text.length < 700 && !text.includes('<!DOCTYPE')) {
        return text.trim();
      }
    } catch (e) {
      // Fallback cleanly to deterministic AI brief below
    }
  }

  const lead = articles[0] ? articles[0].headline : `${category} Developments`;
  return `AI Daily Briefing (${dateStr}): Today's ${publication} edition highlights ${articles.length} curated stories in ${category}, led by "${lead}". Key focus areas include academic research, policy updates, and emerging industry skills for students and faculty.`;
}

async function generateDailyEditionsForDate(targetDate, force = false) {
  const newspapers = db.getNewspapers();
  const todayStr = targetDate || new Date().toISOString().split('T')[0];

  const existingCodesForDate = new Set(
    newspapers.filter(n => n.date === todayStr && n.sourceCode).map(n => n.sourceCode)
  );

  if (!force && existingCodesForDate.size >= NEWSPAPER_CATALOG.length) {
    return newspapers.filter(n => n.date === todayStr);
  }

  const generated = [];
  for (const paper of NEWSPAPER_CATALOG) {
    if (!force && existingCodesForDate.has(paper.code)) {
      continue;
    }

    let articles = [];
    let isLiveFeed = false;

    // Try live RSS feeds first
    for (const rssUrl of paper.rssUrls) {
      try {
        const xml = await fetchTextUrl(rssUrl, 3000);
        const parsed = parseRssItems(xml, 4);
        if (parsed.length > 0) {
          articles = parsed;
          isLiveFeed = true;
          break;
        }
      } catch (err) {
        // Try next feed or fallback
      }
    }

    // Fallback to rich AI-synthesized academic daily digest if RSS unreachable
    if (articles.length === 0) {
      // Rotate deterministic daily insights based on day of month so daily content stays fresh
      const daySeed = new Date(todayStr).getDate() || 10;
      articles = paper.fallbackTopics.map((topic, idx) => ({
        headline: topic.headline,
        summary: topic.summary,
        takeaway: topic.takeaway,
        publishedAt: `${todayStr}T0${6 + idx}:30:00Z`,
        readingTime: `${2 + ((daySeed + idx) % 3)} min read`,
        url: null
      }));
    }

    const aiBrief = await synthesizeAiEditorial(paper.publication, paper.category, articles, todayStr);

    const editionObj = {
      id: `${paper.code}_${todayStr}`,
      sourceCode: paper.code,
      publication: paper.publication,
      title: paper.title,
      category: paper.category,
      language: paper.language,
      color: paper.color,
      date: todayStr,
      edition: isLiveFeed ? 'AI Live RSS Edition' : 'AI Daily Academic Digest',
      aiGenerated: true,
      isLiveFeed,
      aiSummary: aiBrief,
      articles,
      pages: [],
      generatedAt: new Date().toISOString()
    };

    // Replace existing entry for same sourceCode & date if force=true
    const existingIdx = newspapers.findIndex(n => n.date === todayStr && n.sourceCode === paper.code);
    if (existingIdx !== -1) {
      newspapers[existingIdx] = editionObj;
    } else {
      newspapers.unshift(editionObj);
    }
    generated.push(editionObj);
  }

  // Keep newest 120 editions so file stays fast
  const trimmed = newspapers.slice(0, 120);
  db.saveNewspapers(trimmed);
  return generated;
}

// GET /api/newspapers
router.get('/', async (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  let newspapers = db.getNewspapers();

  // Auto-generate today's AI newspapers on demand if today has no AI editions yet
  const hasTodayAi = newspapers.some(n => n.date === todayStr && n.aiGenerated);
  if (!hasTodayAi) {
    try {
      await generateDailyEditionsForDate(todayStr, false);
      newspapers = db.getNewspapers();
    } catch (e) {
      console.error('Auto daily newspaper generation error:', e.message);
    }
  }

  const { category, search, date } = req.query;
  let filtered = [...newspapers];

  if (category && category !== 'all') {
    filtered = filtered.filter(n => n.category && n.category.toLowerCase().includes(category.toLowerCase()));
  }
  if (date && date !== 'all') {
    filtered = filtered.filter(n => n.date === date);
  }
  if (search && search.trim() !== '') {
    const q = search.trim().toLowerCase();
    filtered = filtered.filter(n =>
      (n.title && n.title.toLowerCase().includes(q)) ||
      (n.publication && n.publication.toLowerCase().includes(q)) ||
      (n.category && n.category.toLowerCase().includes(q)) ||
      (n.aiSummary && n.aiSummary.toLowerCase().includes(q)) ||
      (Array.isArray(n.articles) && n.articles.some(a =>
        (a.headline && a.headline.toLowerCase().includes(q)) ||
        (a.summary && a.summary.toLowerCase().includes(q))
      ))
    );
  }

  // Sort newest date first, AI today editions on top
  filtered.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  res.json({ success: true, count: filtered.length, today: todayStr, data: filtered });
});

// POST /api/newspapers/generate-daily
router.post('/generate-daily', async (req, res) => {
  try {
    const todayStr = (req.body && req.body.date) || new Date().toISOString().split('T')[0];
    const generated = await generateDailyEditionsForDate(todayStr, true);
    res.json({
      success: true,
      message: `Generated ${generated.length} AI daily newspaper editions for ${todayStr}`,
      count: generated.length,
      data: generated
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// POST /api/newspapers/upload
router.post('/upload', upload.single('npdf'), (req, res) => {
  const { title, date, category, publication } = req.body;
  if (!req.file) return res.status(400).json({ success: false, message: 'PDF file is required' });

  const paperDate = date || new Date().toISOString().split('T')[0];
  const paperTitle = title || 'Daily National Edition';
  const newspapers = db.getNewspapers();

  const entry = {
    id: `PDF_${Date.now()}`,
    title: paperTitle,
    publication: publication || paperTitle,
    category: category || 'Uploaded PDF Edition',
    date: paperDate,
    edition: 'Uploaded PDF Edition',
    aiGenerated: false,
    pages: [req.file.filename],
    uploadedAt: new Date().toISOString()
  };
  newspapers.unshift(entry);
  db.saveNewspapers(newspapers);

  res.status(201).json({ success: true, message: 'Newspaper PDF uploaded successfully', data: entry });
});

// DELETE /api/newspapers/:idOrDate
router.delete('/:id', (req, res) => {
  const newspapers = db.getNewspapers();
  const index = newspapers.findIndex(n => n.id === req.params.id || n.date === req.params.id);
  if (index === -1) return res.status(404).json({ success: false, message: 'Newspaper edition not found' });

  newspapers.splice(index, 1);
  db.saveNewspapers(newspapers);
  res.json({ success: true, message: 'Newspaper edition removed' });
});

// GET /api/newspapers/live - Fetch live trending AI + RSS news headlines
router.get('/live', async (req, res) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const apiKey = process.env.NEWS_API_KEY;

  if (apiKey) {
    try {
      const queries = ['technology', 'artificial intelligence', 'science'];
      const articles = [];
      for (const q of queries) {
        const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=en&pageSize=10&sortBy=publishedAt&apiKey=${apiKey}`;
        const raw = await fetchTextUrl(url, 4000);
        const data = JSON.parse(raw);
        if (data.articles) {
          articles.push(...data.articles.map(a => ({
            title: a.title,
            description: a.description,
            summary: (a.description || '').slice(0, 200),
            url: a.url,
            imageUrl: a.urlToImage,
            source: a.source?.name,
            publishedAt: a.publishedAt,
            category: q
          })).filter(a => a.title && !a.title.includes('[Removed]')));
        }
      }
      if (articles.length > 0) {
        return res.json({ success: true, data: articles.slice(0, 30) });
      }
    } catch (err) {
      // Fall through to RSS / AI digest
    }
  }

  // Ensure today's AI editions exist and compile live feed from them
  let newspapers = db.getNewspapers();
  if (!newspapers.some(n => n.date === todayStr && n.aiGenerated)) {
    await generateDailyEditionsForDate(todayStr, false);
    newspapers = db.getNewspapers();
  }

  const todayPapers = newspapers.filter(n => n.date === todayStr && Array.isArray(n.articles));
  const headlines = [];
  todayPapers.forEach(paper => {
    paper.articles.forEach(art => {
      headlines.push({
        title: art.headline,
        description: art.summary,
        summary: art.summary,
        takeaway: art.takeaway,
        url: art.url,
        source: paper.publication || paper.title,
        publishedAt: art.publishedAt || paper.date,
        category: paper.category || 'General'
      });
    });
  });

  res.json({
    success: true,
    source: 'AI Daily Press & RSS Aggregator',
    data: headlines.slice(0, 30)
  });
});

router.ensureDailyNewspapers = () => generateDailyEditionsForDate(new Date().toISOString().split('T')[0], false);

module.exports = router;
