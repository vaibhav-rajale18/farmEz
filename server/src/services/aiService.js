import { env } from '../config/env.js';

const DUMMY_HOST_PATTERN = /dummy-ai-api\.farmez\.local/i;

const getEndpointHost = () => {
  try {
    return new URL(env.AI_CHATBOT_API_URL).host;
  } catch {
    return 'invalid-url';
  }
};

const isDummyEndpoint = () => DUMMY_HOST_PATTERN.test(env.AI_CHATBOT_API_URL);

export const getAiStatus = () => {
  const configuredMode = env.AI_CHATBOT_MODE;
  const usingDummy = isDummyEndpoint();
  const effectiveMode =
    configuredMode === 'mock'
      ? 'mock'
      : configuredMode === 'live'
        ? 'live'
        : usingDummy
          ? 'mock'
          : 'live';

  return {
    mode: effectiveMode,
    configuredMode,
    endpointHost: getEndpointHost(),
    hasApiKey: Boolean(env.AI_CHATBOT_API_KEY),
    provider: effectiveMode === 'live' ? 'external-llm-api' : 'farmez-krishi-local',
  };
};

const detectTopic = (message, cropContext) => {
  const text = `${message} ${cropContext || ''}`.toLowerCase();

  if (/(disease|curl|pest|thrips|blight|mildew|rust|bollworm|insect|fungus|wilt|virus|रोग|किड|कीट|अळी|पिवळे|मावा)/.test(text)) {
    return 'disease';
  }
  if (/(fertilizer|npk|urea|dap|dose|sowing|nutrient|zinc|boron|irrigation|water|drip|खत|पाणी|सिंचन|उर्वरक|युरिया)/.test(text)) {
    return 'nutrition';
  }
  if (/(soil|organic|vermicompost|ph|trichoderma|neem|compost|mulch|सेंद्रिय|माती|मिट्टी|जैविक)/.test(text)) {
    return 'soil';
  }
  if (/(sell|market|price|mandi|rate|harvest|storage|export|विक्री|बाजार|भाव|मंडी|साठवणूक|बाज़ार)/.test(text)) {
    return 'market';
  }
  return 'general';
};

const detectCrop = (message, cropContext) => {
  const text = `${message} ${cropContext || ''}`.toLowerCase();
  if (/(onion|कांदा|प्याज|प्याज़)/.test(text)) return 'onion';
  if (/(soybean|soya|सोयाबीन)/.test(text)) return 'soybean';
  if (/(cotton|kapus|कापूस|कपास)/.test(text)) return 'cotton';
  if (/(wheat|गहू|गेहूं)/.test(text)) return 'wheat';
  if (/(grape|द्राक्ष|अंगूर)/.test(text)) return 'grapes';
  if (/(sugarcane|cane|ऊस|गन्ना)/.test(text)) return 'sugarcane';
  return cropContext ? cropContext.toLowerCase() : 'general';
};

const CROP_LABEL = {
  en: {
    onion: 'Onion',
    soybean: 'Soybean',
    cotton: 'Cotton',
    wheat: 'Wheat',
    grapes: 'Grapes',
    sugarcane: 'Sugarcane',
    general: 'your crops',
  },
  mr: {
    onion: 'कांदा',
    soybean: 'सोयाबीन',
    cotton: 'कापूस',
    wheat: 'गहू',
    grapes: 'द्राक्ष',
    sugarcane: 'ऊस',
    general: 'तुमचे पीक',
  },
  hi: {
    onion: 'प्याज',
    soybean: 'सोयाबीन',
    cotton: 'कपास',
    wheat: 'गेहूं',
    grapes: 'अंगूर',
    sugarcane: 'गन्ना',
    general: 'आपकी फसल',
  },
};

const buildMockAdvice = ({ message, language = 'en', cropContext, userProfile }) => {
  const lang = ['en', 'mr', 'hi'].includes(language) ? language : 'en';
  const topic = detectTopic(message, cropContext);
  const crop = detectCrop(message, cropContext);
  const cropName = CROP_LABEL[lang][crop] || cropContext || CROP_LABEL[lang].general;

  const district = userProfile?.location?.district || 'Maharashtra';
  const state = userProfile?.location?.state || 'Maharashtra';
  const acres = userProfile?.landSizeAcres ? Number(userProfile.landSizeAcres) : null;
  const farmContextLine = {
    en: `Context: **${cropName}** · **${district}, ${state}**${acres ? ` · **${acres} acres**` : ''}`,
    mr: `संदर्भ: **${cropName}** · **${district}, ${state}**${acres ? ` · **${acres} एकर**` : ''}`,
    hi: `संदर्भ: **${cropName}** · **${district}, ${state}**${acres ? ` · **${acres} एकड़**` : ''}`,
  }[lang];

  const adviceMap = {
    en: {
      disease: {
        body: [
          `**Pest & Disease Management Plan for ${cropName}**`,
          `- **Inspect early:** Check the underside of young leaves between 6–8 AM for thrips, mites, aphids, or fungal spots.`,
          `- **Cultural control:** Avoid excess nitrogen, remove severely curled/infected plants, and maintain airflow between rows.`,
          `- **Trapping:** Install **15 Yellow + 10 Blue sticky traps per acre** (available in FarmEZ Agri-Inputs Store) to catch sucking pests early.`,
          `- **Botanical spray:** Start with **Cold-Pressed Neem Oil 10,000 PPM (2–3 ml/L water)** in the evening for eco-safe control.`,
          `- **Root protection:** Drench with **Trichoderma viride** (2.5 kg/acre mixed with compost) to prevent wilt and damping-off.`,
          crop === 'onion'
            ? `- **Onion tip:** Leaf curl and twisting are commonly driven by thrips + Stemphylium blight — alternate neem oil with recommended systemic protection only if infestation crosses threshold.`
            : crop === 'grapes'
              ? `- **Grape tip:** During humid mornings watch closely for downy mildew on tender shoots; prune overcrowded canopy promptly.`
              : `- **Safety:** Always wear gloves/mask and follow pre-harvest waiting periods before listing produce on FarmEZ Exchange.`,
        ].join('\n'),
        followUps: [
          `Best organic spray schedule for ${cropName}?`,
          `Fertilizer plan after pest recovery`,
          `Which FarmEZ store products help prevent fungal wilt?`,
        ],
      },
      nutrition: {
        body: [
          `**Balanced Fertilizer & Irrigation Schedule (${cropName})**`,
          `- **Basal dose (at sowing/transplanting):** Mix **Enriched Vermicompost (4–5 quintal/acre)** with recommended phosphorus and potash in the root zone.`,
          `- **Vegetative stage (25–35 DAS):** Use **IFFCO Nano Urea (2–4 ml/L foliar spray)** or **19:19:19 water-soluble NPK (5 g/L drip)** for faster uptake.`,
          `- **Flowering & fruit/grain set:** Spray **Solubor Boron 20% (1 g/L)** + **Chelated Zinc EDTA (0.5 g/L)** to improve pollination and uniform filling.`,
          `- **Irrigation discipline:** Schedule light, frequent drip/furrow irrigation; avoid standing water at root collars.`,
          acres
            ? `- **Scale estimate for ${acres} acres:** Plan roughly **${Math.ceil(acres)} bottle(s) of Nano Urea (500 ml)** and **${Math.ceil(acres * 2)} kg of 19:19:19 NPK** per cycle (adjust to soil test).`
            : `- **Tip:** Upload/note your soil pH reading first so phosphorus and micronutrient doses are not locked out.`,
        ].join('\n'),
        followUps: [
          `How to test soil pH at home?`,
          `Critical irrigation stages for ${cropName}`,
          `Compare foliar spray vs basal fertilizer cost`,
        ],
      },
      soil: {
        body: [
          `**Soil Health & Organic Practices for ${district}**`,
          `- **Check soil pH & moisture:** Aim for **pH 6.5–7.5** for optimal NPK absorption in black cotton and medium soils.`,
          `- **Build organic carbon:** Apply **enriched vermicompost** before every Kharif/Rabi season and incorporate crop residue instead of burning.`,
          `- **Seed & root bio-shield:** Treat seeds with **Trichoderma viride** (4–5 g/kg seed) to cut root-rot risk naturally.`,
          `- **Biological stimulation:** Spray **Sagarika seaweed extract (2 ml/L)** during moisture stress or pre-bloom stage.`,
          `- **Crop rotation:** Rotate **Soybean → Wheat/Gram** or **Onion → Legumes** to replenish natural nitrogen and break pest cycles.`,
        ].join('\n'),
        followUps: [
          `Best crop rotation after ${cropName}?`,
          `How much vermicompost per acre?`,
          `Organic pest control options`,
        ],
      },
      market: {
        body: [
          `**Market Selling Strategy for ${cropName}**`,
          `- **Grade before listing:** Separate A+ bold/uniform lots from FAQ produce — graded lots typically command **8–15% higher buyer offers**.`,
          `- **Moisture & curing:** ${
            crop === 'onion'
              ? 'Cure onions properly for 10–14 days in shade to cut spoilage and negotiate firmer Nashik/Pune buyer rates.'
              : crop === 'soybean'
                ? 'Keep grain moisture below **11%** to avoid mandi deductions and attract direct processor bids.'
                : crop === 'wheat'
                  ? 'Clean broken grains and store in raised moisture-free bags; post-harvest prices often strengthen 4–8 weeks after peak arrivals.'
                  : 'Document harvest date, variety, and Brix/staple quality inside your FarmEZ listing description.'
          }`,
          `- **Sell directly on FarmEZ:** Publish your lot on **/sell** with exact quantity and farm-gate pickup notes so buyers can send competing offers.`,
          `- **Use counter-offers wisely:** Instead of rejecting low initial bids outright, send a firm counter-offer via **/offers** with your quality proof.`,
        ].join('\n'),
        followUps: [
          `How should I price Grade A ${cropName}?`,
          `Storage tips to prevent post-harvest loss`,
          `Checklist before publishing on FarmEZ Exchange`,
        ],
      },
      general: {
        body: [
          `**Namaste! I am FarmEZ Krishi Assistant.**`,
          `I can help you plan **${cropName}** management for **${district}, ${state}**:`,
          `- **Pest & disease diagnosis:** Thrips, leaf curl, blight, wilt, bollworm, and eco-safe sprays.`,
          `- **Fertilizer & irrigation:** Stage-wise NPK, Nano Urea, zinc/boron, and drip schedules.`,
          `- **Soil & organic farming:** Vermicompost, Trichoderma seed treatment, and crop rotation.`,
          `- **Direct selling strategy:** Grading, moisture standards, and pricing tips for the Harvest Exchange.`,
          `Ask a specific question about your crop stage or symptom to get a step-by-step plan!`,
        ].join('\n'),
        followUps: [
          `${cropName === 'your crops' ? 'Onion' : cropName} leaf curl treatment`,
          `Soybean sowing fertilizer dose`,
          `Best time to sell wheat`,
        ],
      },
    },
    mr: {
      disease: {
        body: [
          `**${cropName} — कीड व रोग व्यवस्थापन सल्ला**`,
          `- **सकाळी निरीक्षण:** सकाळी ६ ते ८ दरम्यान कोवळ्या पानांच्या खालच्या बाजूला थ्रिप्स, मावा किंवा बुरशीचे डाग तपासा.`,
          `- **चिकट सापळे:** प्रति एकर **१५ पिवळे + १० निळे स्टिकी ट्रॅप्स** लावा (रस शोषणाऱ्या किडींवर नियंत्रण मिळवण्यासाठी).`,
          `- **सेंद्रिय फवारणी:** प्रतिबंधात्मक उपायासाठी **निम तेल १०,००० PPM (२–३ मिली/लिटर पाणी)** संध्याकाळी फवारा.`,
          `- **मुळकुज संरक्षण:** **ट्रायकोडर्मा व्हिरीडी** (२.५ किलो/एकर शेणखतातून) जमिनीत दिल्यास मर आणि मुळकुज रोग टळतो.`,
          `- **काळजी:** अति-नायट्रोजन वापर टाळा आणि फवारणी करताना सुरक्षित साधने वापरा.`,
        ].join('\n'),
        followUps: [
          `${cropName} साठी सेंद्रिय फवारणी वेळापत्रक`,
          `खत व्यवस्थापनाचा योग्य डोस`,
          `बाजारभाव मिळवण्यासाठी ग्रेडिंग कसे करावे?`,
        ],
      },
      nutrition: {
        body: [
          `**${cropName} — खत व पाणी व्यवस्थापन**`,
          `- **बेसल डोस:** पेरणी/लागवडीवेळी **समृद्ध गांडूळखत (४–५ क्विंटल/एकर)** आणि शिफारशीत स्फुरद/पालाश द्या.`,
          `- **वाढीच्या अवस्थेत:** **नॅनो युरिया (२–४ मिली/लिटर)** किंवा **१९:१९:१९ विद्राव्य खत (५ ग्रॅम/लिटर)** फवारणी/ड्रीपद्वारे द्या.`,
          `- **फुलोरा व दाणे भरण्याची अवस्था:** **बोरॉन २०% (१ ग्रॅम/लिटर)** + **चिलेटेड झिंक (०.५ ग्रॅम/लिटर)** फवारा.`,
          `- **पाणी नियंत्रण:** ड्रीप किंवा हलक्या पाळ्यांनी पाणी द्या; मुळांजवळ पाणी साचू देऊ नका.`,
        ].join('\n'),
        followUps: [
          `मातीचा सामू (pH) कसा तपासावा?`,
          `${cropName} मधील किडींवर नियंत्रण`,
          `ड्रीपमधून कोणते खत द्यावे?`,
        ],
      },
      soil: {
        body: [
          `**${district} परिसरासाठी सेंद्रिय शेती व माती आरोग्य**`,
          `- **मातीचा सामू:** अन्नद्रव्ये चांगली शोषली जाण्यासाठी **pH ६.५–७.५** राखा.`,
          `- **सेंद्रिय कर्ब:** दर हंगामात गांडूळखत व शेणखत वापरा; पिकांचे अवशेष जाळू नका.`,
          `- **बीजप्रक्रिया:** **ट्रायकोडर्मा व्हिरीडी (४–५ ग्रॅम/किलो बियाणे)** वापरून बीजप्रक्रिया करा.`,
          `- **पीक फेरपालट:** सोयाबीननंतर गहू/हरभरा किंवा कांद्यानंतर कडधान्य घेतल्यास नत्र स्थिर राहते.`,
        ].join('\n'),
        followUps: [
          `एकरला किती गांडूळखत लागते?`,
          `निम तेलाचा योग्य डोस`,
          `पेरणीपूर्वी बीजप्रक्रिया कशी करावी?`,
        ],
      },
      market: {
        body: [
          `**${cropName} — थेट विक्री आणि चांगल्या भावासाठी टिप्स**`,
          `- **ग्रेडिंग करा:** A+ एकसारखा माल वेगळा केल्यास व्यापाऱ्यांकडून **८–१५% अधिक दर** मिळतो.`,
          `- **ओलावा नियंत्रण:** मालात ओलावा योग्य ठेवल्याने वजन कपात टळते व साठवणूक क्षमता वाढते.`,
          `- **FarmEZ वर थेट विक्री:** **/sell** पेजवर जात, ग्रेड व प्रमाण अचूक टाकून खरेदीदारांकडून ऑफर्स घ्या.`,
          `- **काउंटर ऑफर:** कमी दर आल्यास नकार देण्याऐवजी **/offers** मधून काउंटर ऑफर पाठवा.`,
        ].join('\n'),
        followUps: [
          `${cropName} साठवणूक कशी करावी?`,
          `ऑफरवर काउंटर किंमत कशी ठरवावी?`,
          `कांदा/सोयाबीन विकण्याची योग्य वेळ`,
        ],
      },
      general: {
        body: [
          `**नमस्कार! मी FarmEZ कृषी सहाय्यक आहे.**`,
          `मी तुम्हाला **${district}, ${state}** मधील **${cropName}** साठी मदत करू शकतो:`,
          `- **रोग व कीड नियंत्रण:** पानगुंडाळ, थ्रिप्स, बुरशी आणि सेंद्रिय उपाय.`,
          `- **खत व सिंचन:** नॅनो युरिया, NPK, झिंक, बोरॉन आणि ड्रीप वेळापत्रक.`,
          `- **माती आरोग्य व थेट विक्री:** गांडूळखत, ग्रेडिंग आणि बाजारभाव टिप्स.`,
        ].join('\n'),
        followUps: [
          `कांदा पानगुंडाळ रोग उपाय`,
          `सोयाबीन पेरणी खत मात्रा`,
          `गहू विकण्याची योग्य वेळ`,
        ],
      },
    },
    hi: {
      disease: {
        body: [
          `**${cropName} — कीट एवं रोग प्रबंधन सलाह**`,
          `- **सुबह की जांच:** सुबह 6–8 बजे नई पत्तियों के नीचे थ्रिप्स, माहू या फफूंदी के धब्बे देखें।`,
          `- **स्टिकी ट्रैप्स:** प्रति एकड़ **15 पीले + 10 नीले चिपचिपे ट्रैप्स** लगाएं।`,
          `- **जैविक छिड़काव:** शुरुआती बचाव के लिए शाम को **नीम तेल 10,000 PPM (2–3 मिली/लीटर पानी)** का छिड़काव करें।`,
          `- **जड़ सुरक्षा:** **ट्राइकोडर्मा विरिडी** (2.5 किग्रा/एकड़ खाद के साथ) देने से उकठा/जड़ सड़न कम होती है।`,
        ].join('\n'),
        followUps: [
          `${cropName} के लिए जैविक स्प्रे शेड्यूल`,
          `खाद की सही मात्रा क्या रखें?`,
          `अच्छा मंडी भाव पाने के लिए ग्रेडिंग टिप्स`,
        ],
      },
      nutrition: {
        body: [
          `**${cropName} — संतुलित खाद व सिंचाई योजना**`,
          `- **बुवाई/रोपाई पर:** **समृद्ध वर्मीकम्पोस्ट (4–5 क्विंटल/एकड़)** और अनुशंसित फॉस्फोरस/पोटाश दें।`,
          `- **बढ़वार अवस्था:** **इफको नैनो यूरिया (2–4 मिली/लीटर)** या **19:19:19 NPK (5 ग्राम/लीटर)** का उपयोग करें।`,
          `- **फूल व दाना भराव:** **बोरोन 20% (1 ग्राम/लीटर)** + **चिलेटेड जिंक (0.5 ग्राम/लीटर)** का छिड़काव करें।`,
          `- **सिंचाई:** हल्की और समयबद्ध ड्रिप/सिंचाई करें; जलभराव न होने दें।`,
        ].join('\n'),
        followUps: [
          `मिट्टी का pH कैसे जांचें?`,
          `${cropName} के लिए सिंचाई के महत्वपूर्ण चरण`,
          `नैनो यूरिया और सामान्य यूरिया की तुलना`,
        ],
      },
      soil: {
        body: [
          `**${district} क्षेत्र के लिए मिट्टी स्वास्थ्य व जैविक खेती**`,
          `- **मिट्टी का pH:** बेहतर पोषण अवशोषण के लिए **pH 6.5–7.5** आदर्श है।`,
          `- **जैविक कार्बन:** हर सीजन में वर्मीकम्पोस्ट मिलाएं और फसल अवशेष न जलाएं।`,
          `- **बीज उपचार:** बुवाई से पहले **ट्राइकोडर्मा विरिडी (4–5 ग्राम/किलो बीज)** से उपचार करें।`,
          `- **फसल चक्र:** सोयाबीन के बाद गेहूं/चना और प्याज के बाद दलहन उगाएं।`,
        ].join('\n'),
        followUps: [
          `प्रति एकड़ वर्मीकम्पोस्ट की मात्रा`,
          `जैविक कीटनाशक विकल्प`,
          `${cropName} के बाद कौन सी फसल बोएं?`,
        ],
      },
      market: {
        body: [
          `**${cropName} — सीधी बिक्री व बेहतर भाव की रणनीति**`,
          `- **ग्रेडिंग:** एकसमान A+ माल अलग करने से खरीदारों से **8–15% बेहतर दाम** मिल सकते हैं।`,
          `- **नमी नियंत्रण:** उचित नमी बनाए रखने से कटौती कम होती है और भंडारण सुरक्षित रहता है।`,
          `- **FarmEZ पर सीधी बिक्री:** **/sell** पर सही मात्रा, ग्रेड और किस्म लिखें ताकि खरीदार ऑफर भेज सकें।`,
          `- **काउंटर ऑफर:** कम बोली पर सीधे मना करने के बजाय **/offers** से काउंटर ऑफर भेजें।`,
        ].join('\n'),
        followUps: [
          `गेहूं बेचने का सही समय`,
          `फसल भंडारण में नुकसान कैसे रोकें?`,
          `A+ ग्रेड फसल का दाम कैसे तय करें?`,
        ],
      },
      general: {
        body: [
          `**नमस्ते! मैं FarmEZ कृषि सहायक हूं।**`,
          `मैं **${district}, ${state}** के लिए **${cropName}** पर आपकी मदद कर सकता हूं:`,
          `- **रोग व कीट प्रबंधन:** पत्ती मरोड़, थ्रिप्स, झुलसा और जैविक उपचार।`,
          `- **खाद व सिंचाई:** NPK, नैनो यूरिया, जिंक, बोरोन और ड्रिप शेड्यूल।`,
          `- **मिट्टी व बाजार सलाह:** जैविक खेती, ग्रेडिंग और सीधी बिक्री टिप्स।`,
        ].join('\n'),
        followUps: [
          `प्याज पत्ती मरोड़ रोग उपचार`,
          `सोयाबीन बुवाई में खाद की मात्रा`,
          `गेहूं बेचने का सही समय`,
        ],
      },
    },
  };

  const selected = adviceMap[lang][topic] || adviceMap[lang].general;

  return {
    reply: `${farmContextLine}\n\n${selected.body}`,
    provider: 'farmez-krishi-local',
    model: 'krishi-advisor-v1-mock',
    sources: [
      'FarmEZ Maharashtra Agronomy Guide',
      'ICAR Package of Practices (Summary)',
    ],
    suggestedFollowUps: selected.followUps,
    mode: 'mock',
  };
};

const normalizeExternalResponse = (data) => {
  const reply =
    data?.reply ||
    data?.message ||
    data?.content ||
    data?.choices?.[0]?.message?.content ||
    '';

  if (!reply || typeof reply !== 'string') {
    throw new Error('External AI response missing reply text');
  }

  return {
    reply: reply.trim(),
    provider: data?.provider || getEndpointHost(),
    model: data?.model || 'external',
    sources: Array.isArray(data?.sources) ? data.sources.slice(0, 5) : [],
    suggestedFollowUps: Array.isArray(data?.suggestedFollowUps)
      ? data.suggestedFollowUps.slice(0, 4)
      : [],
    mode: 'live',
  };
};

export const generateKrishiReply = async ({
  message,
  history = [],
  language = 'en',
  cropContext = '',
  userProfile = {},
}) => {
  const configuredMode = env.AI_CHATBOT_MODE;

  if (configuredMode === 'mock' || (configuredMode === 'auto' && isDummyEndpoint())) {
    return buildMockAdvice({ message, language, cropContext, userProfile });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), env.AI_CHATBOT_TIMEOUT_MS);

  try {
    const headers = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    };

    if (env.AI_CHATBOT_API_KEY) {
      headers.Authorization = `Bearer ${env.AI_CHATBOT_API_KEY}`;
    }

    const response = await fetch(env.AI_CHATBOT_API_URL, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        message,
        history: history.slice(-10).map((m) => ({
          role: m.role,
          content: m.content,
        })),
        language,
        cropContext,
        context: {
          district: userProfile?.location?.district || '',
          state: userProfile?.location?.state || '',
          landSizeAcres: userProfile?.landSizeAcres ?? 0,
          role: userProfile?.role || 'farmer',
        },
      }),
    });

    if (!response.ok) {
      throw new Error(`External AI API returned HTTP ${response.status}`);
    }

    const data = await response.json();
    return normalizeExternalResponse(data);
  } catch (err) {
    if (configuredMode === 'live') {
      throw err;
    }
    console.warn(
      `[ai] External endpoint unreachable (${err.message}); using local Krishi fallback.`
    );
    return buildMockAdvice({ message, language, cropContext, userProfile });
  } finally {
    clearTimeout(timer);
  }
};
