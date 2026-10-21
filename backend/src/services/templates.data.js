/**
 * NSTU BNCC Event Builder — Starter Templates Definition
 * Conforms to FR-05 & FR-16 of SRS
 */

function generateBlockId(prefix = 'b') {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

function generatePageId(prefix = 'p') {
  return `${prefix}_${Math.random().toString(36).substring(2, 9)}`;
}

const STARTER_TEMPLATES = {
  camp_diary: {
    key: 'camp_diary',
    name: 'Camp Diary (ক্যাম্প ডায়েরি)',
    description: 'Multi-page regimental diary format matching the Battalion Camp publication standard with daily chronicles, photo grids, and acknowledgement.',
    badge: 'Regimental Diary',
    createPages: (eventTitle = 'ব্যাটালিয়ন ক্যাম্প', coverUrl = 'uploads/camp2025/page_1_img_1_Image25.jpg') => [
      {
        id: generatePageId(),
        title: '১ম পাতা: সূচনা ও প্রেক্ষাপট',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: eventTitle,
              subtitle: 'শৃঙ্খলা প্রশিক্ষণ ও সৌহার্দ্যের সাত দিন: NSTU-তে BNCC ব্যাটালিয়ন ক্যাম্প',
              level: 1,
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'divider',
            content: { style: 'gold', spacing: 'medium' }
          },
          {
            id: generateBlockId(),
            type: 'image',
            content: {
              url: coverUrl || 'uploads/camp2025/page_1_img_1_Image25.jpg',
              alt: 'ক্যাম্প প্রাঙ্গণ ও ক্যাডেট সমাবেশ',
              caption: 'স্মৃতিতে অমলিন এক অভিজ্ঞতা: ক্যাম্প প্রাঙ্গণে রেজিমেন্ট ও কোম্পানির ক্যাডেটদের একাংশ',
              size: 'full',
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'শৃঙ্খলা, নেতৃত্ব, দেশপ্রেম ও সেবার মানসিকতা গড়ে তোলার এক অনন্য সংগঠন বাংলাদেশ ন্যাশনাল ক্যাডেট কোর (BNCC)। শিক্ষার্থীদের শারীরিক সক্ষমতা বৃদ্ধি, মানসিক দৃঢ়তা অর্জন, নেতৃত্বের গুণাবলী বিকাশ এবং দায়িত্বশীল নাগরিক হিসেবে গড়ে তোলার লক্ষ্যে BNCC নিয়মিত বিভিন্ন প্রশিক্ষণ ও ক্যাম্পের আয়োজন করে থাকে।',
              lead: true,
              align: 'justify'
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: '১ম দিন সবাই সারাদিন ধরে যার যার প্লাটুন থেকে ব্যাটালিয়ন ক্যাম্পের লোকেশনে আসে। পরের দিন ভোরের আলো ফোটার পর থেকে শুরু হয় ব্যাটালিয়ন ক্যাম্পের সূচনা। সকাল সাড়ে ছয়টার দিকে ক্যাডেটদের মাঠে উপস্থিত হতে হতো। এরপর সকাল সাতটার দিকে শুরু হতো পিটি (Physical Training) ও ওয়ার্ম-আপ ব্যায়াম। শারীরিক সক্ষমতা বৃদ্ধি, সহনশীলতা তৈরি এবং দলগত শৃঙ্খলা বজায় রাখার ক্ষেত্রে এই প্রশিক্ষণের গুরুত্ব ছিল অপরিসীম।',
              lead: false,
              align: 'justify'
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: '২য় পাতা: কঠোর প্রশিক্ষণ ও প্যারেড',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: 'প্রশিক্ষণের কঠোরতা ও দক্ষতা অর্জন',
              subtitle: 'সামরিক ড্রিল, অস্ত্র চালনা ও শারীরিক শৃঙ্খলার অনুশাসন',
              level: 2,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'two_column',
            content: {
              ratio: '50-50',
              left: {
                type: 'image',
                url: 'uploads/camp2025/page_2_img_1_Image28.jpg',
                caption: 'ভোরের পিটি ও সামরিক মার্চিং অনুশীলন',
                alt: 'ক্যাডেটদের ভোরের ব্যায়াম'
              },
              right: {
                type: 'text',
                text: 'সকালের ব্যায়াম শেষে ক্যাডেটরা নাশতা গ্রহণ করে নিজ নিজ কক্ষে ফিরে পরবর্তী কাজের প্রস্তুতি নিত। এরপর শুরু হতো দিনের মূল প্রশিক্ষণ কার্যক্রম। প্রতিটি কাজ নির্দিষ্ট সময়ে সম্পন্ন করা, নির্দেশনা অনুসরণ করা এবং ব্যক্তিগত দায়িত্ব যথাযথভাবে পালন করার মধ্য দিয়ে ক্যাডেটরা সময়ানুবর্তিতা ও শৃঙ্খলার বাস্তব শিক্ষা লাভ করত।'
              }
            }
          },
          {
            id: generateBlockId(),
            type: 'quote',
            content: {
              text: 'মাঠের প্রতিটি মুহূর্ত ক্যাডেটদের মনে করিয়ে দিত—শৃঙ্খলা শুধু একটি নিয়ম নয়; এটি ব্যক্তিত্ব গঠনের একটি গুরুত্বপূর্ণ ভিত্তি।',
              author: 'ক্যাম্প দিনলিপি',
              role: 'ব্যাটালিয়ন ক্যাম্পের অন্তর্দর্শন'
            }
          },
          {
            id: generateBlockId(),
            type: 'two_column',
            content: {
              ratio: '50-50',
              left: {
                type: 'text',
                text: 'ক্যাম্পের প্রথম পাঁচ দিন ছিল মূলত বিভিন্ন সামরিক প্রশিক্ষণ ও ব্যবহারিক দক্ষতা অর্জনের জন্য গুরুত্বপূর্ণ। এ সময় ক্যাডেটদের অস্ত্র ড্রিল, প্যারেড ও মার্চিং এবং প্রশিক্ষণ-সংশ্লিষ্ট মৌলিক বিষয় শেখানো হয়। প্রশিক্ষকদের নির্দেশনায় ক্যাডেটরা সঠিক ভঙ্গি, সম্মিলিত পদক্ষেপ ও দলগতভাবে কাজ করার অনুশীলন করত।'
              },
              right: {
                type: 'image',
                url: 'uploads/camp2025/page_2_img_2_Image29.jpg',
                caption: 'শৃঙ্খলাবদ্ধ প্যারেড ও পরিদর্শন পর্ব',
                alt: 'প্যারেড পরিদর্শন'
              }
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: '৩য় পাতা: সাংস্কৃতিক মিলনমেলা ও ভ্রাতৃত্ব',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: 'দিনের শেষে সাংস্কৃতিক মিলনমেলা ও সৌহার্দ্য',
              subtitle: 'প্রশিক্ষণের কঠোরতার পর সৃজনশীলতার উন্মেষ',
              level: 2,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'gallery',
            content: {
              columns: 3,
              images: [
                { url: 'uploads/camp2025/page_3_img_1_Image37.jpg', caption: 'সাংস্কৃতিক সন্ধ্যা পরিবেশনা', alt: 'সাংস্কৃতিক অনুষ্ঠান' },
                { url: 'uploads/camp2025/page_3_img_2_Image38.jpg', caption: 'মিলনায়তনে ক্যাডেট সমাবেশ', alt: 'অডিটোরিয়াম পরিবেশনা' },
                { url: 'uploads/camp2025/page_3_img_3_Image39.jpg', caption: 'আন্তঃকোম্পানি ভ্রাতৃত্ব', alt: 'ক্যাডেট সৌহার্দ্য' }
              ]
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'দিনের কঠোর প্রশিক্ষণ শেষে সন্ধ্যায় শুরু হতো ক্যাম্পের আরেকটি আকর্ষণীয় অধ্যায়—সাংস্কৃতিক কার্যক্রম। ফ্রেশ হয়ে আনুষ্ঠানিক পোশাকে ক্যাডেটরা সমবেত হতো বিশ্ববিদ্যালয়ের অডিটোরিয়ামে। সেখানে আয়োজিত হতো সাত দিনব্যাপী সাংস্কৃতিক অনুষ্ঠান ও প্রস্তুতিমূলক কার্যক্রম। গান, নাচ, আবৃত্তি কিংবা অন্যান্য পরিবেশনার মধ্য দিয়ে ক্যাডেটদের সুপ্ত প্রতিভা বিকাশের অনুপম সুযোগ তৈরি হয়।',
              lead: false,
              align: 'justify'
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: '৪র্থ পাতা: নেতৃত্ব বিকাশ ও মেধা যাচাই',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: 'নেতৃত্ব বিকাশ, মেধা যাচাই ও স্বীকৃতি',
              subtitle: 'উপস্থাপনা দক্ষতা এবং তাৎক্ষণিক বুদ্ধিমত্তার মূল্যায়ন',
              level: 2,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'two_column',
            content: {
              ratio: '50-50',
              left: {
                type: 'text',
                text: 'সাত দিনব্যাপী ক্যাম্পের শেষ দিনটি ছিল সবচেয়ে প্রতীক্ষিত ও স্মরণীয়। দীর্ঘদিনের অনুশীলন, প্রস্তুতি ও পরিশ্রমের চূড়ান্ত প্রকাশ ঘটত দুপুরে প্রীতিভোজ ও সমাপনী সাংস্কৃতিক পরিবেশনায়। ক্যাডেটরা নিজেদের অর্জিত দক্ষতা, সৃজনশীলতা এবং দলগত সমন্বয় সবার সামনে তুলে ধরার সুযোগ পেত।'
              },
              right: {
                type: 'image',
                url: 'uploads/camp2025/page_4_img_1_Image42.jpg',
                caption: 'উপস্থাপনার মঞ্চে দায়িত্ব পালন',
                alt: 'উপস্থাপনা'
              }
            }
          },
          {
            id: generateBlockId(),
            type: 'two_column',
            content: {
              ratio: '50-50',
              left: {
                type: 'image',
                url: 'uploads/camp2025/page_4_img_2_Image43.jpg',
                caption: 'অ্যাডজুট্যান্ট স্যারের হাত থেকে পুরস্কার গ্রহণ',
                alt: 'সম্মাননা প্রদান'
              },
              right: {
                type: 'text',
                text: 'ক্যাম্পে অসংখ্য ক্যাডেটের মধ্য থেকে উপস্থাপনার সুযোগ আমার পাবলিক স্পিকিং দক্ষতা শাণিত করতে ভূমিকা রেখেছে। এছাড়াও বিভিন্ন মেধা যাচাই পরীক্ষায় সঠিক উত্তরের মাধ্যমে রেজিমেন্ট অ্যাডজুট্যান্ট আরাফাত স্যারের কাছ থেকে পুরস্কার অর্জন করি, যা ছিল অত্যন্ত আনন্দের ও অনুপ্রেরণাদায়ক।'
              }
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: '৫ম পাতা: সমাপনী ও কৃতজ্ঞতা',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: 'সমাপনী সমারোহ ও চিরস্মরণীয় অভিজ্ঞতা',
              subtitle: 'রেজিমেন্ট কমান্ডার ও সামরিক কর্মকর্তাদের উপস্থিতিতে সমাপ্তি',
              level: 2,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'image',
            content: {
              url: 'uploads/camp2025/page_5_img_1_Image46.jpg',
              alt: 'সমাপনী অধিবেশন ও অতিথি সম্মাননা',
              caption: 'রেজিমেন্ট কমান্ডার ও সামরিক কর্মকর্তাদের সঙ্গে ক্যাডেট প্রতিনিধিদল',
              size: 'full',
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'এ অনুষ্ঠানে উপস্থিত ছিলেন ময়নামতি রেজিমেন্টের কমান্ডার লেফটেন্যান্ট কর্নেল রাশেদুল হাসান প্রিন্স, পিএসসি, রেজিমেন্ট অ্যাডজুট্যান্ট মেজর মুনতাসির আরাফাত এবং সামরিক কর্মকর্তাবৃন্দ। তাঁদের উপস্থিতি ক্যাডেটদের জন্য ছিল বিশেষ অনুপ্রেরণা। শেষ দিনের এই আয়োজন ছিল সাত দিনের প্রশিক্ষণ, অনুশীলন ও অভিজ্ঞতার এক অনন্য পরিসমাপ্তি।',
              lead: false,
              align: 'justify'
            }
          },
          {
            id: generateBlockId(),
            type: 'acknowledgement',
            content: {
              title: 'কৃতজ্ঞতা',
              contributor: 'মাঈশা মালিহা',
              rank: 'ক্যাডেট কর্পোরাল',
              unit: 'নোয়াখালী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় (NSTU) বিএনসিসি প্লাটুন',
              organization: '৬ ব্যাটালিয়ন, ময়নামতি রেজিমেন্ট',
              note: 'ব্যাটালিয়ন ক্যাম্প ২০২৫-এ সক্রিয় অংশগ্রহণ এবং চমৎকার দিনলিপি ও সচিত্র অভিজ্ঞতা রচনার জন্য আন্তরিক কৃতজ্ঞতা ও অভিনন্দন।'
            }
          }
        ]
      }
    ]
  },

  editorial: {
    key: 'editorial',
    name: 'Editorial Feature (সম্পাদকীয় ফিচার)',
    description: 'Magazine-style editorial with bold headline, drop-cap opening paragraph, quote callout, two-column prose, and full-bleed photography.',
    badge: 'Magazine Layout',
    createPages: (eventTitle = 'বিশেষ সম্পাদকীয় ফিচার') => [
      {
        id: generatePageId(),
        title: 'Page 1: Editorial Essay',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: eventTitle,
              subtitle: 'Discipline, Leadership, and Patriotism in Action',
              level: 1,
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'divider',
            content: { style: 'gold', spacing: 'medium' }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'The cadet corps experience instills lifelong values that transcend academic boundaries. Through regimental discipline, tactical coordination, and community engagement, cadets cultivate the fortitude required of modern national leaders.',
              lead: true,
              align: 'justify'
            }
          },
          {
            id: generateBlockId(),
            type: 'quote',
            content: {
              text: 'True discipline is not merely obedience to command; it is the self-mastery that inspires trust under pressure.',
              author: 'Regimental Command Note',
              role: 'NSTU BNCC Philosophy'
            }
          },
          {
            id: generateBlockId(),
            type: 'image',
            content: {
              url: 'assets/platoons/cadets.jpeg',
              alt: 'Cadet Contingent in Formation',
              caption: 'Cadets of Platoon-1 and Platoon-2 demonstrating synchronized regimental precision.',
              size: 'full',
              align: 'center'
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: 'Page 2: Perspective & Concluding Remarks',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: 'Operational Excellence & Future Outlook',
              subtitle: 'Sustaining high standards in civic service and tactical readiness',
              level: 2,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'As the contingent advances toward future regimental cycles, emphasis remains focused on rigorous training, marksman excellence, and unyielding dedication to humanitarian relief initiatives across coastal Bangladesh.',
              lead: false,
              align: 'justify'
            }
          },
          {
            id: generateBlockId(),
            type: 'acknowledgement',
            content: {
              title: 'কৃতজ্ঞতা ও স্বীকৃতি',
              contributor: 'Editorial Board',
              rank: 'NSTU BNCC Media & Documentation Wing',
              unit: 'Noakhali Science and Technology University',
              organization: 'Mainamati Regiment, BNCC',
              note: 'Acknowledgement to all participating platoons, instructors, and cadets for their unwavering commitment to institutional prestige.'
            }
          }
        ]
      }
    ]
  },

  photo_story: {
    key: 'photo_story',
    name: 'Photo Story (ছবিতে গল্প)',
    description: 'Visual chronicle centered around high-resolution photographic grids, descriptive captions, and regimental moments.',
    badge: 'Visual Gallery',
    createPages: (eventTitle = 'ছবিতে ক্যাম্পের স্মৃতি') => [
      {
        id: generatePageId(),
        title: 'Page 1: Hero Exhibition',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: eventTitle,
              subtitle: 'A pictorial journey through regimental endurance, camaraderie, and victory',
              level: 1,
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'image',
            content: {
              url: 'uploads/camp2025/page_1_img_1_Image25.jpg',
              alt: 'Hero Photo Story Display',
              caption: 'Frontline parade formation at the main training ground.',
              size: 'full',
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'gallery',
            content: {
              columns: 3,
              images: [
                { url: 'uploads/camp2025/page_2_img_1_Image28.jpg', caption: 'Physical Conditioning Drill', alt: 'PT drill' },
                { url: 'uploads/camp2025/page_2_img_2_Image29.jpg', caption: 'Arms Drill Inspection', alt: 'Arms Inspection' },
                { url: 'uploads/camp2025/page_3_img_1_Image37.jpg', caption: 'Evening Cultural Assembly', alt: 'Cultural Evening' }
              ]
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: 'Page 2: Camaraderie & Ceremonial Climax',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'gallery',
            content: {
              columns: 2,
              images: [
                { url: 'uploads/camp2025/page_4_img_1_Image42.jpg', caption: 'Master of Ceremonies & Speech Delivery', alt: 'Cadet speech' },
                { url: 'uploads/camp2025/page_4_img_2_Image43.jpg', caption: 'Receiving Regimental Adjutant Accolade', alt: 'Award Ceremony' }
              ]
            }
          },
          {
            id: generateBlockId(),
            type: 'image',
            content: {
              url: 'uploads/camp2025/page_5_img_1_Image46.jpg',
              alt: 'Regimental Officers with Cadet Representatives',
              caption: 'Historic group photograph alongside Regimental Officers, Commander, and Adjutant.',
              size: 'full',
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'acknowledgement',
            content: {
              title: 'কৃতজ্ঞতা',
              contributor: 'Photography Cell',
              rank: 'Cadet Photojournalist',
              unit: 'NSTU BNCC Platoon 1 & Platoon 2',
              organization: 'BNCC Tech & Documentation Wing',
              note: 'Special gratitude to all photographers and field cadets capturing priceless regimental memories.'
            }
          }
        ]
      }
    ]
  },

  report: {
    key: 'report',
    name: 'Event Report (আনুষ্ঠানিক প্রতিবেদন)',
    description: 'Structured institutional report featuring executive summary, objectives, participation table, outcomes, and official authorization.',
    badge: 'Institutional Report',
    createPages: (eventTitle = 'অফিসিয়াল ইভেন্ট রিপোর্ট') => [
      {
        id: generatePageId(),
        title: 'Page 1: Executive Briefing & Objectives',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: eventTitle,
              subtitle: 'Official Regimental After-Action Summary Report',
              level: 1,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'divider',
            content: { style: 'gold', spacing: 'small' }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'This document constitutes the formal after-action review and assessment of the scheduled training camp, documenting operational performance, logistics deployment, and institutional learning points.',
              lead: true,
              align: 'justify'
            }
          },
          {
            id: generateBlockId(),
            type: 'table',
            content: {
              caption: 'Cadet Participation & Deployment Metrics',
              headers: ['Contingent Wing', 'Male Cadets', 'Female Cadets', 'Ranked NCOs', 'Status'],
              rows: [
                ['Platoon-01 (Male Wing)', '24', '—', '4 (Sgt, Cpl, LCpl)', 'Completed'],
                ['Platoon-02 (Female Wing)', '—', '24', '4 (Sgt, Cpl, LCpl)', 'Completed'],
                ['Battalion Attached Staff', '6', '2', '2', 'Certified']
              ]
            }
          }
        ]
      },
      {
        id: generatePageId(),
        title: 'Page 2: Key Outcomes & Acknowledgement',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: 'Training Outcomes & Key Evaluations',
              subtitle: 'Drill precision, stamina benchmarks, and leadership rankings',
              level: 2,
              align: 'left'
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'All participating contingents met and surpassed prescribed fitness and regimental drill benchmarks. The event concluded without logistical deficits or safety infractions.',
              lead: false,
              align: 'justify'
            }
          },
          {
            id: generateBlockId(),
            type: 'acknowledgement',
            content: {
              title: 'কৃতজ্ঞতা ও প্রতিস্বাক্ষর',
              contributor: 'PUO Md Mahbubul Alam & PUO Smarnima Gosh Jui',
              rank: 'Platoon Commanders',
              unit: 'Platoon 1 & Platoon 2, NSTU BNCC',
              organization: 'Mainamati Regiment, BNCC',
              note: 'Forwarded for institutional record and archival storage in the NSTU BNCC administrative repository.'
            }
          }
        ]
      }
    ]
  },

  blank: {
    key: 'blank',
    name: 'Blank Canvas (খালি ক্যানভাস)',
    description: 'Start from scratch with an empty page ready for custom blocks, images, columns, and acknowledgements.',
    badge: 'Custom Canvas',
    createPages: (eventTitle = 'নতুন ইভেন্ট') => [
      {
        id: generatePageId(),
        title: 'Page 1',
        settings: {
          backgroundColor: '#ffffff',
          padding: 'standard',
          showHeader: true,
          showFooter: true,
          showPageNumber: true
        },
        blocks: [
          {
            id: generateBlockId(),
            type: 'heading',
            content: {
              title: eventTitle,
              subtitle: 'ইভেন্টের উপশিরোনাম লিখুন',
              level: 1,
              align: 'center'
            }
          },
          {
            id: generateBlockId(),
            type: 'paragraph',
            content: {
              text: 'এখানে ইভেন্টের মূল বিবরণ লিখুন। নতুন ব্লক যোগ করতে নিচের টুলবার থেকে হেডিং, ছবি, কলাম অথবা কৃতজ্ঞতা ব্লক নির্বাচন করুন।',
              lead: true,
              align: 'left'
            }
          }
        ]
      }
    ]
  }
};

function composeDynamicPdfPages({
  title = 'ইভেন্ট শিরোনাম',
  subtitle = '',
  cover_image_url = '',
  description = '',
  images = [],
  author = '',
  venue = '',
  event_date = '',
  category = 'Training'
} = {}) {
  // Normalize images array: strings or objects { url, caption, alt }
  const normalizedImages = (Array.isArray(images) ? images : []).map((img, i) => {
    if (typeof img === 'string') {
      return { url: img, caption: '', alt: `${title} ছবি ${i + 1}` };
    }
    return {
      url: img.url || '',
      caption: img.caption || '',
      alt: img.alt || `${title} ছবি ${i + 1}`
    };
  }).filter(img => img.url);

  // Fallback to cover_image_url if images list is empty
  if (normalizedImages.length === 0 && cover_image_url) {
    normalizedImages.push({ url: cover_image_url, caption: title, alt: title });
  }

  // Parse paragraphs from description
  const rawParagraphs = typeof description === 'string'
    ? description.split(/\n\s*\n/).map(p => p.trim()).filter(Boolean)
    : (Array.isArray(description) ? description : []);

  const pages = [];

  // ==================== PAGE 1 ====================
  const page1Blocks = [];

  // Heading Block
  page1Blocks.push({
    id: generateBlockId(),
    type: 'heading',
    content: {
      title: title || 'ইভেন্ট শিরোনাম',
      subtitle: subtitle || 'শৃঙ্খলা, প্রশিক্ষণ ও অর্জনের সচিত্র দিনলিপি',
      level: 1,
      align: 'center'
    }
  });

  page1Blocks.push({
    id: generateBlockId(),
    type: 'divider',
    content: { style: 'gold', spacing: 'medium' }
  });

  // Hero Image Block
  const heroImg = normalizedImages[0] || (cover_image_url ? { url: cover_image_url, caption: title } : null);
  if (heroImg) {
    page1Blocks.push({
      id: generateBlockId(),
      type: 'image',
      content: {
        url: heroImg.url,
        alt: heroImg.alt || title,
        caption: heroImg.caption || 'প্রশিক্ষণ প্রাঙ্গণ ও অংশগ্রহণকারী ক্যাডেট সমাবেশ',
        size: 'full',
        align: 'center'
      }
    });
  }

  // Paragraphs for Page 1 (up to 4 paragraphs)
  const page1ParaCount = Math.min(rawParagraphs.length, 4);
  for (let i = 0; i < page1ParaCount; i++) {
    page1Blocks.push({
      id: generateBlockId(),
      type: 'paragraph',
      content: {
        text: rawParagraphs[i],
        lead: i === 0,
        align: 'justify'
      }
    });
  }

  pages.push({
    id: generatePageId(),
    title: '১ম পাতা: সূচনা ও প্রেক্ষাপট',
    settings: {
      backgroundColor: '#ffffff',
      padding: 'standard',
      showHeader: true,
      showFooter: true,
      showPageNumber: true
    },
    blocks: page1Blocks
  });

  // ==================== PAGE 2 ====================
  const remainingParagraphs = rawParagraphs.slice(page1ParaCount);
  if (remainingParagraphs.length > 0 || normalizedImages.length > 1) {
    const page2Blocks = [];

    page2Blocks.push({
      id: generateBlockId(),
      type: 'heading',
      content: {
        title: 'বাস্তব প্রশিক্ষণ, দক্ষতা অর্জন ও মূল্যায়ন',
        subtitle: 'সামরিক ড্রিল, সংকট মোকাবিলা ও সনদপত্র অর্জন',
        level: 2,
        align: 'left'
      }
    });

    // 2nd Image: Two-column layout with next paragraph
    const img2 = normalizedImages[1];
    const paraForImg2 = remainingParagraphs[0] || '';
    if (img2) {
      page2Blocks.push({
        id: generateBlockId(),
        type: 'two_column',
        content: {
          ratio: '50-50',
          left: {
            type: 'image',
            url: img2.url,
            caption: img2.caption || 'বাস্তব প্রশিক্ষণ ও কর্মশালা',
            alt: img2.alt || title
          },
          right: {
            type: 'text',
            text: paraForImg2
          }
        }
      });
    } else if (paraForImg2) {
      page2Blocks.push({
        id: generateBlockId(),
        type: 'paragraph',
        content: { text: paraForImg2, lead: false, align: 'justify' }
      });
    }

    // Callout Quote: Take an inspirational sentence or next paragraph
    const quotePara = remainingParagraphs[1] || 'সংকটের সময় ধৈর্য ধরে কাজ করা সবচেয়ে গুরুত্বপূর্ণ। একা সবকিছু করা সম্ভব নয়; সবাই মিলে দায়িত্ব ভাগ করে নিলে কঠিন কাজও অনেক সহজ হয়ে যায়।';
    page2Blocks.push({
      id: generateBlockId(),
      type: 'quote',
      content: {
        text: quotePara.length > 200 ? quotePara.substring(0, 180) + '...' : quotePara,
        author: 'ক্যাডেট দিনলিপি',
        role: `${title} এর মূল উপলব্ধি`
      }
    });

    // 3rd Image: Two-column layout with next paragraph
    const img3 = normalizedImages[2];
    const paraForImg3 = remainingParagraphs[2] || remainingParagraphs[3] || '';
    if (img3) {
      page2Blocks.push({
        id: generateBlockId(),
        type: 'two_column',
        content: {
          ratio: '50-50',
          left: {
            type: 'text',
            text: paraForImg3
          },
          right: {
            type: 'image',
            url: img3.url,
            caption: img3.caption || 'সনদ ও সম্মাননা অর্জন',
            alt: img3.alt || title
          }
        }
      });
    } else if (paraForImg3) {
      page2Blocks.push({
        id: generateBlockId(),
        type: 'paragraph',
        content: { text: paraForImg3, lead: false, align: 'justify' }
      });
    }

    // Concluding paragraphs
    const concludingParas = remainingParagraphs.slice(3);
    concludingParas.forEach(p => {
      page2Blocks.push({
        id: generateBlockId(),
        type: 'paragraph',
        content: { text: p, lead: false, align: 'justify' }
      });
    });

    // Acknowledgement Block
    page2Blocks.push({
      id: generateBlockId(),
      type: 'acknowledgement',
      content: {
        title: 'কৃতজ্ঞতা ও স্বীকৃতি',
        contributor: author || 'অংশগ্রহণকারী ক্যাডেটবৃন্দ',
        rank: 'ক্যাডেট দিনলিপি',
        unit: 'নোয়াখালী বিজ্ঞান ও প্রযুক্তি বিশ্ববিদ্যালয় (NSTU) বিএনসিসি প্লাটুন',
        note: `${venue ? venue + ' এ অনুষ্ঠিত ' : ''}${title} সফলভাবে সম্পন্ন করার মাধ্যমে ক্যাডেটরা শারীরিক সক্ষমতা, মানসিক দৃঢ়তা এবং দলগত শৃঙ্খলার বাস্তব শিক্ষা অর্জন করে।`
      }
    });

    pages.push({
      id: generatePageId(),
      title: '২য় পাতা: প্রশিক্ষণ ও মূল্যায়ন',
      settings: {
        backgroundColor: '#ffffff',
        padding: 'standard',
        showHeader: true,
        showFooter: true,
        showPageNumber: true
      },
      blocks: page2Blocks
    });
  }

  return pages;
}

module.exports = {
  STARTER_TEMPLATES,
  generateBlockId,
  generatePageId,
  composeDynamicPdfPages
};
