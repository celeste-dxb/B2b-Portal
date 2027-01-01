import { TravelProduct } from '../types';
import dubaiDinnerHeroImg from '../assets/images/dubai_dinner_cruise_hero_1795530688384.jpg';

export const INITIAL_PRODUCTS: TravelProduct[] = [
  // ==========================================
  // CATEGORY 1: SUNSET CRUISE (5 Products)
  // ==========================================
  {
    id: 'prod-sunset-marina',
    category: 'Sunset Cruise',
    title: 'Dubai Marina Luxury Sunset Catamaran Cruise',
    shortDescription: 'Sail during the golden sunset hour past Dubai Marina, Ain Dubai, and JBR with chilled beverages, fresh tropical snacks, and relaxing lounge beats.',
    fullOverview: 'Experience the magic of twilight in Dubai aboard our twin-hull luxury catamaran. Glide past the tallest architectural skyline in the world, witness the golden sun melt into the Arabian Gulf, and soak in unobstructed 360-degree views from the trampoline nets.',
    location: 'Dubai Marina Yacht Club, Pier 7',
    duration: '2.0 Hours (17:00 – 19:00)',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Adjacent to Dubai Marina Mall; Valet desk at Pier 7 entrance',
      instructions: 'Arrive 20 minutes prior to departure. Master captain will escort you to slip 14.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1506929562872-bb421503ef21?w=900&auto=format&fit=crop&q=80',
    gallery: [
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg',
      '/src/assets/images/tour_sunset_catamaran_1793364670852.jpg'
    ],
    packages: [
      {
            "id": "pkg-prod-sunset-marina-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 165,
                  "kid": 110,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck indoor climate-controlled panoramic lounge",
                  "Fresh tropical fruit platter & savory canapés",
                  "Unlimited chilled soft drinks, juices & mineral water",
                  "Background ambient chill-out beats"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-marina-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 225,
                  "kid": 145,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck reserved window-side dining table",
                  "Welcome sparkling mocktail on arrival",
                  "Artisan Arabic pastries & gourmet mezze box",
                  "Complimentary souvenir digital photo capture"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-marina-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 295,
                  "kid": 185,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 25,
            "inclusions": [
                  "VIP Captain’s Salon table with personal steward",
                  "2 glasses of non-alcoholic sparkling champagne",
                  "Fresh sushi & seafood selection platter",
                  "VIP priority boarding and disembarkation"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-marina-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 195,
                  "kid": 130,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 45,
            "inclusions": [
                  "Open Air Upper Deck 360-degree unobstructed sky views",
                  "Breezy sunbeds, beanbags & forward net lounge",
                  "Unlimited chilled soft beverages & bottled water",
                  "Sunset photography stops at Ain Dubai & JBR"
            ],
            "exclusions": [
                  "AC Main Deck private salon",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-marina-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 175,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 35,
            "inclusions": [
                  "Open Air Upper Deck front rail priority seating",
                  "Signature sparkling sunset mocktails",
                  "Gourmet warm tapas & dessert skewers",
                  "Live acoustic / lounge music accompaniment"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-marina-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 375,
                  "kid": 235,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 20,
            "inclusions": [
                  "Reserved VIP Upper Deck sun-lounger cabana",
                  "Premium sparkling cider & gourmet charcuterie board",
                  "Fresh fruit skewers & artisan canapés",
                  "Personalized crew photo session & priority disembarkation"
            ],
            "exclusions": []
      }
],
    highlights: [
      'Unrivalled sunset angles of Ain Dubai and the futuristic Marina skyscrapers',
      'Comfortable sunbeds, spacious beanbags, and catamaran nets',
      'Experienced English and Arabic licensed master captain and crew',
      'USCG & Dubai Maritime Authority certified safety standard'
    ],
    itinerary: [
      { time: '16:45 (15 mins)', duration: '15 mins', title: 'Marina Check-in & Boarding', description: 'Meet the host at Pier 7 dock, slip 14, board the catamaran.', locationName: 'Dubai Marina Pier 7' },
      { time: '17:15 (45 mins)', duration: '45 mins', title: 'Marina Canal to JBR Open Water', description: 'Motor through Marina promenade into open sea.', locationName: 'JBR Open Water' },
      { time: '18:00 (45 mins)', duration: '45 mins', title: 'Golden Hour Silhouette & Photos', description: 'Engine slows near Ain Dubai wheel for prime golden hour lighting.', locationName: 'Ain Dubai Bluewaters' },
      { time: '18:45 (15 mins)', duration: '15 mins', title: 'Twilight Return to Pier 7', description: 'Glide back amidst the sparkling city night lights.', locationName: 'Dubai Marina Pier 7' }
    ],
    whatToBring: ['Light jacket or cardigan for evening breeze', 'Original Emirates ID or Passport', 'Camera or smartphone'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 42,
    reviews: [
      { id: 'r-1', productId: 'prod-sunset-marina', userId: 'u-1', userName: 'Sarah Jenkins', userEmail: 'sarah.jenkins@gmail.com', rating: 5, title: 'Spectacular twilight vibes!', comment: 'The catamaran nets were so comfortable and the views of Ain Dubai were out of this world.', createdAt: '2026-10-18' }
    ]
  },
  {
    id: 'prod-sunset-gulet',
    category: 'Sunset Cruise',
    title: 'Ain Dubai & Bluewaters Sunset Gulet Schooner',
    shortDescription: 'Sail aboard an authentic handcrafted wooden Turkish Gulet schooner past Bluewaters Island with live acoustic guitarist and sunset mocktails.',
    fullOverview: 'Step aboard a bespoke 85ft wooden schooner combining timeless maritime romance with modern luxury. Enjoy a 2-hour leisurely cruise through the Bluewaters channel as the sun sets over the Persian Gulf.',
    location: 'Dubai Harbour Marina Gate A',
    duration: '2.0 Hours (17:30 – 19:30)',
    meetingPoint: {
      name: 'Dubai Harbour Marina Gate A',
      address: 'Dubai Harbour Cruise Terminal, Dubai, UAE',
      lat: 25.0931,
      lng: 55.1408,
      landmark: 'Next to Dubai Harbour Yacht Club Gate A',
      instructions: 'Arrive 15 minutes before scheduled departure.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0931,55.1408'
    },
    heroImage: 'https://images.unsplash.com/photo-1540959733332-eab4deabeeaf?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-sunset-gulet-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 165,
                  "kid": 110,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck indoor climate-controlled panoramic lounge",
                  "Fresh tropical fruit platter & savory canapés",
                  "Unlimited chilled soft drinks, juices & mineral water",
                  "Background ambient chill-out beats"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-gulet-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 225,
                  "kid": 145,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck reserved window-side dining table",
                  "Welcome sparkling mocktail on arrival",
                  "Artisan Arabic pastries & gourmet mezze box",
                  "Complimentary souvenir digital photo capture"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-gulet-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 295,
                  "kid": 185,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 25,
            "inclusions": [
                  "VIP Captain’s Salon table with personal steward",
                  "2 glasses of non-alcoholic sparkling champagne",
                  "Fresh sushi & seafood selection platter",
                  "VIP priority boarding and disembarkation"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-gulet-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 195,
                  "kid": 130,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 45,
            "inclusions": [
                  "Open Air Upper Deck 360-degree unobstructed sky views",
                  "Breezy sunbeds, beanbags & forward net lounge",
                  "Unlimited chilled soft beverages & bottled water",
                  "Sunset photography stops at Ain Dubai & JBR"
            ],
            "exclusions": [
                  "AC Main Deck private salon",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-gulet-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 175,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 35,
            "inclusions": [
                  "Open Air Upper Deck front rail priority seating",
                  "Signature sparkling sunset mocktails",
                  "Gourmet warm tapas & dessert skewers",
                  "Live acoustic / lounge music accompaniment"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-gulet-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 375,
                  "kid": 235,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 20,
            "inclusions": [
                  "Reserved VIP Upper Deck sun-lounger cabana",
                  "Premium sparkling cider & gourmet charcuterie board",
                  "Fresh fruit skewers & artisan canapés",
                  "Personalized crew photo session & priority disembarkation"
            ],
            "exclusions": []
      }
],
    highlights: ['Handmade teak wooden schooner aesthetic', 'Live Spanish & Arabic acoustic guitar performance', 'Prime photo stop under Ain Dubai wheel'],
    itinerary: [
      { time: '17:15 (15 mins)', duration: '15 mins', title: 'Boarding at Gate A', description: 'Welcome rosewater towel and iced hibiscus drink.', locationName: 'Dubai Harbour' },
      { time: '17:30 (1 hour)', duration: '1 hour', title: 'Bluewaters Channel Cruise', description: 'Scenic navigation along Bluewaters Island.', locationName: 'Bluewaters' },
      { time: '18:30 (45 mins)', duration: '45 mins', title: 'Sunset Acoustic Jam', description: 'Live guitar set during golden hour.', locationName: 'Ain Dubai' },
      { time: '19:15 (15 mins)', duration: '15 mins', title: 'Return Docking', description: 'Smooth disembarkation at Dubai Harbour.', locationName: 'Dubai Harbour' }
    ],
    whatToBring: ['Smart casual attire', 'ID Card or Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 29
  },
  {
    id: 'prod-sunset-palm',
    category: 'Sunset Cruise',
    title: 'Palm Jumeirah Royal Sunset Yacht Sail',
    shortDescription: 'Sail around the outer fronds and crescent of Palm Jumeirah past Atlantis The Royal as twilight falls over Dubai.',
    fullOverview: 'A luxury coastal voyage exploring Palm Jumeirah, Dubai’s man-made wonder. Cruise close to the lavish beachfront villas, Atlantis The Royal, and the iconic Burj Al Arab.',
    location: 'Palm Jumeirah West Marina Slipway',
    duration: '2.5 Hours (16:30 – 19:00)',
    meetingPoint: {
      name: 'Palm Jumeirah West Marina Slipway',
      address: 'Palm Jumeirah Trunk West, Dubai, UAE',
      lat: 25.1124,
      lng: 55.1389,
      landmark: 'Next to Palm Views West development',
      instructions: 'Check in with Celeste ground coordinator at slip 4.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.1124,55.1389'
    },
    heroImage: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-sunset-palm-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 165,
                  "kid": 110,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck indoor climate-controlled panoramic lounge",
                  "Fresh tropical fruit platter & savory canapés",
                  "Unlimited chilled soft drinks, juices & mineral water",
                  "Background ambient chill-out beats"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-palm-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 225,
                  "kid": 145,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck reserved window-side dining table",
                  "Welcome sparkling mocktail on arrival",
                  "Artisan Arabic pastries & gourmet mezze box",
                  "Complimentary souvenir digital photo capture"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-palm-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 295,
                  "kid": 185,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 25,
            "inclusions": [
                  "VIP Captain’s Salon table with personal steward",
                  "2 glasses of non-alcoholic sparkling champagne",
                  "Fresh sushi & seafood selection platter",
                  "VIP priority boarding and disembarkation"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-palm-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 195,
                  "kid": 130,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 45,
            "inclusions": [
                  "Open Air Upper Deck 360-degree unobstructed sky views",
                  "Breezy sunbeds, beanbags & forward net lounge",
                  "Unlimited chilled soft beverages & bottled water",
                  "Sunset photography stops at Ain Dubai & JBR"
            ],
            "exclusions": [
                  "AC Main Deck private salon",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-palm-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 175,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 35,
            "inclusions": [
                  "Open Air Upper Deck front rail priority seating",
                  "Signature sparkling sunset mocktails",
                  "Gourmet warm tapas & dessert skewers",
                  "Live acoustic / lounge music accompaniment"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-palm-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 375,
                  "kid": 235,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 20,
            "inclusions": [
                  "Reserved VIP Upper Deck sun-lounger cabana",
                  "Premium sparkling cider & gourmet charcuterie board",
                  "Fresh fruit skewers & artisan canapés",
                  "Personalized crew photo session & priority disembarkation"
            ],
            "exclusions": []
      }
],
    highlights: ['Unique water angles of Atlantis The Palm and Atlantis The Royal', 'Close-up views of Sheikh private island estates', 'Certified master captain with full live commentary'],
    itinerary: [
      { time: '16:15 (15 mins)', duration: '15 mins', title: 'Check-in Palm West', description: 'Board the 56ft motor yacht.', locationName: 'Palm Views' },
      { time: '16:30 (1 hour)', duration: '1 hour', title: 'Outer Crescent Cruise', description: 'Cruise past royal villas.', locationName: 'Palm Crescent' },
      { time: '17:30 (45 mins)', duration: '45 mins', title: 'Atlantis Sunset Halt', description: 'Prime photo shoot in front of Atlantis arch.', locationName: 'Atlantis' },
      { time: '18:15 (45 mins)', duration: '45 mins', title: 'Twilight Cruise to Base', description: 'Scenic return along Marina backdrop.', locationName: 'Palm West' }
    ],
    whatToBring: ['Light evening jacket', 'Passport or Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 38
  },
  {
    id: 'prod-sunset-creek',
    category: 'Sunset Cruise',
    title: 'Dubai Creek Heritage Dhow Twilight Cruise',
    shortDescription: 'Traditional Arabian wooden dhow cruise down historic Dubai Creek with aromatic Arabic coffee, dates, and historic storytelling.',
    fullOverview: 'Experience the charming old-world atmosphere of Dubai Creek at sunset. Sail between Deira and Bur Dubai, watching historic wooden trade abras glide past minarets and wind towers.',
    location: 'Al Seef Heritage Marina, Bur Dubai',
    duration: '1.5 Hours (17:30 – 19:00)',
    meetingPoint: {
      name: 'Al Seef Heritage Marina, Bur Dubai',
      address: 'Al Seef St, Bur Dubai, Dubai, UAE',
      lat: 25.2632,
      lng: 55.3087,
      landmark: 'Behind Al Seef Souk clock tower, Slip 8',
      instructions: 'Meet host at the wooden kiosk with Celeste Holidays banner.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.2632,55.3087'
    },
    heroImage: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1518684079-3c830dcef090?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-sunset-creek-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 165,
                  "kid": 110,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck indoor climate-controlled panoramic lounge",
                  "Fresh tropical fruit platter & savory canapés",
                  "Unlimited chilled soft drinks, juices & mineral water",
                  "Background ambient chill-out beats"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-creek-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 225,
                  "kid": 145,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck reserved window-side dining table",
                  "Welcome sparkling mocktail on arrival",
                  "Artisan Arabic pastries & gourmet mezze box",
                  "Complimentary souvenir digital photo capture"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-creek-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 295,
                  "kid": 185,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 25,
            "inclusions": [
                  "VIP Captain’s Salon table with personal steward",
                  "2 glasses of non-alcoholic sparkling champagne",
                  "Fresh sushi & seafood selection platter",
                  "VIP priority boarding and disembarkation"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-creek-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 195,
                  "kid": 130,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 45,
            "inclusions": [
                  "Open Air Upper Deck 360-degree unobstructed sky views",
                  "Breezy sunbeds, beanbags & forward net lounge",
                  "Unlimited chilled soft beverages & bottled water",
                  "Sunset photography stops at Ain Dubai & JBR"
            ],
            "exclusions": [
                  "AC Main Deck private salon",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-creek-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 175,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 35,
            "inclusions": [
                  "Open Air Upper Deck front rail priority seating",
                  "Signature sparkling sunset mocktails",
                  "Gourmet warm tapas & dessert skewers",
                  "Live acoustic / lounge music accompaniment"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-creek-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 375,
                  "kid": 235,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 20,
            "inclusions": [
                  "Reserved VIP Upper Deck sun-lounger cabana",
                  "Premium sparkling cider & gourmet charcuterie board",
                  "Fresh fruit skewers & artisan canapés",
                  "Personalized crew photo session & priority disembarkation"
            ],
            "exclusions": []
      }
],
    highlights: ['Romantic twilight views of old Dubai heritage architecture', 'Photograph gold and spice souks from the water', 'Authentic hospitality with fragrant cardamom tea'],
    itinerary: [
      { time: '17:15 (15 mins)', duration: '15 mins', title: 'Al Seef Boarding', description: 'Board the traditional two-tier dhow.', locationName: 'Al Seef' },
      { time: '17:30 (45 mins)', duration: '45 mins', title: 'Creek Heritage Sail', description: 'Cruise past Bur Dubai wind towers.', locationName: 'Dubai Creek' },
      { time: '18:15 (45 mins)', duration: '45 mins', title: 'Gold Souk & Shindagha', description: 'Witness sunset near infinity bridge.', locationName: 'Shindagha' }
    ],
    whatToBring: ['Modest comfortable attire', 'Camera'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.7,
    reviewCount: 31
  },
  {
    id: 'prod-sunset-private',
    category: 'Sunset Cruise',
    title: 'Private 52ft Sunset Motor Yacht Experience',
    shortDescription: 'Exclusive private yacht charter for up to 18 guests with personal skipper, bluetooth sound, swimming stop, and sunset barbecue setup.',
    fullOverview: 'Take total control of your sunset voyage aboard a 52ft Italian-designed motor yacht. Custom route past Dubai Marina, Ain Dubai, and Burj Al Arab with onboard electric barbecue and sound system.',
    location: 'Dubai Marina Yacht Club, Pier 7',
    duration: '2.0 Hours (17:00 – 19:00)',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 Valet Desk',
      instructions: 'Exclusive VIP boarding escorted directly to private slipway.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1500917293891-ef795e70e1f6?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-sunset-private-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 165,
                  "kid": 110,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck indoor climate-controlled panoramic lounge",
                  "Fresh tropical fruit platter & savory canapés",
                  "Unlimited chilled soft drinks, juices & mineral water",
                  "Background ambient chill-out beats"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-private-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 225,
                  "kid": 145,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "AC Main Deck reserved window-side dining table",
                  "Welcome sparkling mocktail on arrival",
                  "Artisan Arabic pastries & gourmet mezze box",
                  "Complimentary souvenir digital photo capture"
            ],
            "exclusions": [
                  "Open-Air Upper Deck priority access",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-private-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 295,
                  "kid": 185,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 25,
            "inclusions": [
                  "VIP Captain’s Salon table with personal steward",
                  "2 glasses of non-alcoholic sparkling champagne",
                  "Fresh sushi & seafood selection platter",
                  "VIP priority boarding and disembarkation"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-private-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 195,
                  "kid": 130,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 45,
            "inclusions": [
                  "Open Air Upper Deck 360-degree unobstructed sky views",
                  "Breezy sunbeds, beanbags & forward net lounge",
                  "Unlimited chilled soft beverages & bottled water",
                  "Sunset photography stops at Ain Dubai & JBR"
            ],
            "exclusions": [
                  "AC Main Deck private salon",
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-private-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 175,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 35,
            "inclusions": [
                  "Open Air Upper Deck front rail priority seating",
                  "Signature sparkling sunset mocktails",
                  "Gourmet warm tapas & dessert skewers",
                  "Live acoustic / lounge music accompaniment"
            ],
            "exclusions": [
                  "Hotel transfers"
            ]
      },
      {
            "id": "pkg-prod-sunset-private-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 375,
                  "kid": 235,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 20,
            "inclusions": [
                  "Reserved VIP Upper Deck sun-lounger cabana",
                  "Premium sparkling cider & gourmet charcuterie board",
                  "Fresh fruit skewers & artisan canapés",
                  "Personalized crew photo session & priority disembarkation"
            ],
            "exclusions": []
      }
],
    highlights: ['Completely private yacht with sunbed lounge and flybridge', 'State of the art JBL bluetooth surround sound', 'Customizable cruise speed and photo stops'],
    itinerary: [
      { time: '17:00 (15 mins)', duration: '15 mins', title: 'Private Boarding', description: 'Red carpet boarding with captain greeting.', locationName: 'Pier 7' },
      { time: '17:15 (45 mins)', duration: '45 mins', title: 'Marina Promenade Cruise', description: 'Glide along high-rises.', locationName: 'Dubai Marina' },
      { time: '18:00 (45 mins)', duration: '45 mins', title: 'Ain Dubai Sunset Anchor', description: 'Relaxed anchor for swimming and photos.', locationName: 'Bluewaters' },
      { time: '18:45 (15 mins)', duration: '15 mins', title: 'Twilight Return', description: 'Disembark at Pier 7.', locationName: 'Pier 7' }
    ],
    whatToBring: ['Swimwear if planning to swim', 'ID Card or Passport'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to departure.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 22
  },

  // ==========================================
  // CATEGORY 2: DINNER CRUISE (5 Products)
  // ==========================================
  {
    id: 'prod-dinner-lotus',
    category: 'Dinner Cruise',
    title: 'Dubai Marina Lotus 5-Star Megayacht Dinner Cruise',
    shortDescription: 'World-renowned 240ft Lotus megayacht dinner cruise featuring 5-star international buffet by The Westin, live cooking stations, pool on deck, and Tanoura show.',
    fullOverview: 'Step onto the legendary Lotus Megayacht, one of the largest commercial luxury yachts in the world. Enjoy a lavish 5-star international gourmet buffet prepared live, swimming pool on deck, DJ beats, saxophone melodies, and breathtaking views of Ain Dubai, JBR, and Dubai Marina.',
    location: 'Dubai Harbour Marina Pier / Pier 7',
    duration: '3.0 Hours (19:30 – 22:30)',
    meetingPoint: {
      name: 'Dubai Harbour Marina Gate B',
      address: 'Dubai Harbour Cruise Terminal, Dubai, UAE',
      lat: 25.0931,
      lng: 55.1408,
      landmark: 'Behind Dubai Harbour terminal check-in lounge',
      instructions: 'Arrive by 19:00 for red carpet boarding and assigned table seating.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0931,55.1408'
    },
    heroImage: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=900&auto=format&fit=crop&q=80',
    gallery: [
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg',
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg'
    ],
    packages: [
      {
            "id": "pkg-prod-dinner-lotus-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 235,
                  "kid": 155,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 120,
            "inclusions": [
                  "AC Main Deck fully air-conditioned dining salon",
                  "5-star international buffet with vegetarian & non-veg options",
                  "Live cooking & pasta stations",
                  "Unlimited chilled soft drinks, mineral water & tea/coffee",
                  "Live cultural Tanoura dance performance"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Alcoholic beverages",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-lotus-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 330,
                  "kid": 195,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 80,
            "inclusions": [
                  "AC Main Deck guaranteed panoramic glass-window table",
                  "Welcome fruit cocktail upon arrival",
                  "All Standard 5-star international buffet inclusions",
                  "Live Tanoura show & Arabic singer"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-lotus-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 440,
                  "kid": 250,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 50,
            "inclusions": [
                  "VIP Reserved AC Grand Ballroom table",
                  "Fresh seafood & carved roast prime rib station",
                  "Welcome non-alcoholic sparkling wine bottle per couple",
                  "Priority red carpet boarding and personalized butler service"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-lotus-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 180,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 100,
            "inclusions": [
                  "Open Air Upper Deck breezy starlit dining under the stars",
                  "360-degree night views of illuminated Marina & Ain Dubai",
                  "Full 5-star international BBQ & buffet dinner",
                  "Unlimited chilled juices and soft drinks"
            ],
            "exclusions": [
                  "AC Main Deck indoor salon",
                  "Alcoholic cocktails",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-lotus-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 395,
                  "kid": 225,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 70,
            "inclusions": [
                  "Open Air Upper Deck front rail scenic table",
                  "All 5-star buffet & live grill BBQ inclusions",
                  "Welcome sparkling mocktail & dessert platter",
                  "Live Tanoura & saxophonist performance on upper stage"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-lotus-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 520,
                  "kid": 285,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "VIP Sky Deck elevated lounge with unobstructed front views",
                  "Exclusive lobster, jumbo prawn & sushi chef station",
                  "Bottle of sparkling premium cider or wine substitute",
                  "VIP red carpet boarding, photo gift in leather folio, and private concierge"
            ],
            "exclusions": []
      }
],
    highlights: [
      '240ft Lotus Megayacht with 500-guest capacity, cinema, and swimming pool',
      'Panoramic 360-degree open-air sky lounge facing illuminated Ain Dubai',
      'Live international culinary buffet with seafood, Asian, Arabic, and Italian counters',
      'Spectacular live shows: professional saxophonist and whirling Tanoura dance'
    ],
    itinerary: [
      { time: '19:00 (30 mins)', duration: '30 mins', title: 'Red Carpet Boarding', description: 'Champagne or mocktail greeting at Dubai Harbour Gate B.', locationName: 'Dubai Harbour' },
      { time: '19:30 (1 hour)', duration: '1 hour', title: 'Departure & Buffet Opening', description: 'Cruise starts through Dubai Harbour channel; 5-star buffet opens.', locationName: 'Marina Waters' },
      { time: '20:30 (1 hour)', duration: '1 hour', title: 'Ain Dubai Anchor & Live Shows', description: 'Megayacht glides past illuminated Bluewaters island; live Tanoura performance.', locationName: 'Ain Dubai' },
      { time: '21:30 (1 hour)', duration: '1 hour', title: 'Skyline Cruise & Disembarkation', description: 'Scenic return glide along JBR beachfront towers.', locationName: 'Dubai Harbour' }
    ],
    whatToBring: ['Smart casual or formal dinner attire', 'Emirates ID or Passport', 'Booking barcode on phone'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 94,
    reviews: [
      { id: 'r-2', productId: 'prod-dinner-lotus', userId: 'u-1', userName: 'Sarah Jenkins', userEmail: 'sarah.jenkins@gmail.com', rating: 5, title: 'Unbelievable 5-star experience on the Lotus Megayacht!', comment: 'From the red carpet reception at Pier 7 to the live saxophone and wagyu steak cuts, everything was flawless.', createdAt: '2026-10-25', verifiedBookingId: 'CEL-84910', packagePurchased: 'Gold VIP Package' }
    ]
  },
  {
    id: 'prod-dinner-ocean',
    category: 'Dinner Cruise',
    title: 'Ocean Empress Luxury Dinner Cruise with Tanoura Show',
    shortDescription: 'Grand 210ft multi-deck traditional vessel cruise featuring live gourmet buffet, international BBQ, and enchanting cultural dances.',
    fullOverview: 'The Ocean Empress combines Arabian maritime heritage with royal luxury. Sail past the Dubai Marina skyline and JBR with over 50 gourmet dishes from across the world.',
    location: 'Dubai Marina Promenade, Pier 7',
    duration: '2.5 Hours (20:00 – 22:30)',
    meetingPoint: {
      name: 'Dubai Marina Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Next to Dubai Marina Mall Promenade',
      instructions: 'Boarding commences at 19:30 sharp.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: dubaiDinnerHeroImg,
    gallery: ['https://images.unsplash.com/photo-1510525009512-ad7fc0c02958?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-dinner-ocean-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 235,
                  "kid": 155,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 120,
            "inclusions": [
                  "AC Main Deck fully air-conditioned dining salon",
                  "5-star international buffet with vegetarian & non-veg options",
                  "Live cooking & pasta stations",
                  "Unlimited chilled soft drinks, mineral water & tea/coffee",
                  "Live cultural Tanoura dance performance"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Alcoholic beverages",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-ocean-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 330,
                  "kid": 195,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 80,
            "inclusions": [
                  "AC Main Deck guaranteed panoramic glass-window table",
                  "Welcome fruit cocktail upon arrival",
                  "All Standard 5-star international buffet inclusions",
                  "Live Tanoura show & Arabic singer"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-ocean-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 440,
                  "kid": 250,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 50,
            "inclusions": [
                  "VIP Reserved AC Grand Ballroom table",
                  "Fresh seafood & carved roast prime rib station",
                  "Welcome non-alcoholic sparkling wine bottle per couple",
                  "Priority red carpet boarding and personalized butler service"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-ocean-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 180,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 100,
            "inclusions": [
                  "Open Air Upper Deck breezy starlit dining under the stars",
                  "360-degree night views of illuminated Marina & Ain Dubai",
                  "Full 5-star international BBQ & buffet dinner",
                  "Unlimited chilled juices and soft drinks"
            ],
            "exclusions": [
                  "AC Main Deck indoor salon",
                  "Alcoholic cocktails",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-ocean-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 395,
                  "kid": 225,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 70,
            "inclusions": [
                  "Open Air Upper Deck front rail scenic table",
                  "All 5-star buffet & live grill BBQ inclusions",
                  "Welcome sparkling mocktail & dessert platter",
                  "Live Tanoura & saxophonist performance on upper stage"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-ocean-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 520,
                  "kid": 285,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "VIP Sky Deck elevated lounge with unobstructed front views",
                  "Exclusive lobster, jumbo prawn & sushi chef station",
                  "Bottle of sparkling premium cider or wine substitute",
                  "VIP red carpet boarding, photo gift in leather folio, and private concierge"
            ],
            "exclusions": []
      }
],
    highlights: ['210ft luxury vessel with multi-level dining salons', 'Live Tanoura and belly dance performances', 'Spectacular night skyline photo stops'],
    itinerary: [
      { time: '19:30 (30 mins)', duration: '30 mins', title: 'Boarding Reception', description: 'Traditional welcome drinks served.', locationName: 'Pier 7' },
      { time: '20:00 (1 hour)', duration: '1 hour', title: 'Dinner Buffet Opening', description: 'Cruise starts; multi-cuisine buffet opens.', locationName: 'Marina' },
      { time: '21:00 (1 hour)', duration: '1 hour', title: 'Cultural Entertainment & Return', description: 'Tanoura show performed on main deck.', locationName: 'Ain Dubai' }
    ],
    whatToBring: ['Smart casual attire', 'ID or Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 52
  },
  {
    id: 'prod-dinner-glass',
    category: 'Dinner Cruise',
    title: 'Dubai Creek VIP Glass-Enclosed Bateaux Dinner Cruise',
    shortDescription: 'Parisian-style all-glass luxury vessel offering a 4-course gourmet plated dinner with live piano melodies along historic Dubai Creek.',
    fullOverview: 'Step into an air-conditioned floating glass palace. Enjoy panoramic unobstructed vistas of Dubai Creek’s heritage souks and modern bridges while savoring a freshly prepared 4-course French-Arabic fusion menu.',
    location: 'Al Seef Marine Pier, Bur Dubai',
    duration: '2.5 Hours (20:00 – 22:30)',
    meetingPoint: {
      name: 'Al Seef Marine Pier, Bur Dubai',
      address: 'Al Seef St, Bur Dubai, Dubai, UAE',
      lat: 25.2632,
      lng: 55.3087,
      landmark: 'Opposite British Embassy heritage gate',
      instructions: 'Valet parking available at Al Seef underground entrance.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.2632,55.3087'
    },
    heroImage: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-dinner-glass-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 235,
                  "kid": 155,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 120,
            "inclusions": [
                  "AC Main Deck fully air-conditioned dining salon",
                  "5-star international buffet with vegetarian & non-veg options",
                  "Live cooking & pasta stations",
                  "Unlimited chilled soft drinks, mineral water & tea/coffee",
                  "Live cultural Tanoura dance performance"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Alcoholic beverages",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-glass-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 330,
                  "kid": 195,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 80,
            "inclusions": [
                  "AC Main Deck guaranteed panoramic glass-window table",
                  "Welcome fruit cocktail upon arrival",
                  "All Standard 5-star international buffet inclusions",
                  "Live Tanoura show & Arabic singer"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-glass-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 440,
                  "kid": 250,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 50,
            "inclusions": [
                  "VIP Reserved AC Grand Ballroom table",
                  "Fresh seafood & carved roast prime rib station",
                  "Welcome non-alcoholic sparkling wine bottle per couple",
                  "Priority red carpet boarding and personalized butler service"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-glass-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 180,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 100,
            "inclusions": [
                  "Open Air Upper Deck breezy starlit dining under the stars",
                  "360-degree night views of illuminated Marina & Ain Dubai",
                  "Full 5-star international BBQ & buffet dinner",
                  "Unlimited chilled juices and soft drinks"
            ],
            "exclusions": [
                  "AC Main Deck indoor salon",
                  "Alcoholic cocktails",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-glass-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 395,
                  "kid": 225,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 70,
            "inclusions": [
                  "Open Air Upper Deck front rail scenic table",
                  "All 5-star buffet & live grill BBQ inclusions",
                  "Welcome sparkling mocktail & dessert platter",
                  "Live Tanoura & saxophonist performance on upper stage"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-glass-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 520,
                  "kid": 285,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "VIP Sky Deck elevated lounge with unobstructed front views",
                  "Exclusive lobster, jumbo prawn & sushi chef station",
                  "Bottle of sparkling premium cider or wine substitute",
                  "VIP red carpet boarding, photo gift in leather folio, and private concierge"
            ],
            "exclusions": []
      }
],
    highlights: ['Anti-reflective curved glass walls for optimal photography', 'Fine dining plated table service (No buffet lines)', 'Live grand piano performance throughout the evening'],
    itinerary: [
      { time: '19:30 (30 mins)', duration: '30 mins', title: 'Glass Boat Boarding', description: 'Welcome amuse-bouche and chilled champagne.', locationName: 'Al Seef' },
      { time: '20:00 (1.5 hours)', duration: '1.5 hours', title: '4-Course Plated Dinner', description: 'Freshly served gourmet dishes.', locationName: 'Dubai Creek' },
      { time: '21:30 (1 hour)', duration: '1 hour', title: 'Illuminated Bridge Return', description: 'Glide under the glowing Al Garhoud Bridge.', locationName: 'Al Seef' }
    ],
    whatToBring: ['Elegant evening wear (Collared shirts for men)', 'ID Card or Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 46
  },
  {
    id: 'prod-dinner-canal',
    category: 'Dinner Cruise',
    title: 'Dubai Canal Floating Restaurant with Waterfall & Burj Khalifa Views',
    shortDescription: 'Cruise through the modern Dubai Water Canal under the mechanical waterfall and past the illuminated Burj Khalifa with international buffet.',
    fullOverview: 'Sail on the iconic Dubai Water Canal that connects the Arabian Gulf with Business Bay. Witness the sensor-activated colorful waterfall part before your boat, and enjoy prime views of Burj Khalifa from the water.',
    location: 'Dubai Festival City Mall Marina',
    duration: '2.0 Hours (19:30 – 21:30)',
    meetingPoint: {
      name: 'Dubai Festival City Mall Marina',
      address: 'Festival Blvd, Dubai Festival City, UAE',
      lat: 25.2214,
      lng: 55.3524,
      landmark: 'Next to IMAGINE light & laser show pier',
      instructions: 'Boarding starts at 19:00 with free mall valet parking.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.2214,55.3524'
    },
    heroImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-dinner-canal-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 235,
                  "kid": 155,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 120,
            "inclusions": [
                  "AC Main Deck fully air-conditioned dining salon",
                  "5-star international buffet with vegetarian & non-veg options",
                  "Live cooking & pasta stations",
                  "Unlimited chilled soft drinks, mineral water & tea/coffee",
                  "Live cultural Tanoura dance performance"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Alcoholic beverages",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-canal-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 330,
                  "kid": 195,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 80,
            "inclusions": [
                  "AC Main Deck guaranteed panoramic glass-window table",
                  "Welcome fruit cocktail upon arrival",
                  "All Standard 5-star international buffet inclusions",
                  "Live Tanoura show & Arabic singer"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-canal-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 440,
                  "kid": 250,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 50,
            "inclusions": [
                  "VIP Reserved AC Grand Ballroom table",
                  "Fresh seafood & carved roast prime rib station",
                  "Welcome non-alcoholic sparkling wine bottle per couple",
                  "Priority red carpet boarding and personalized butler service"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-canal-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 180,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 100,
            "inclusions": [
                  "Open Air Upper Deck breezy starlit dining under the stars",
                  "360-degree night views of illuminated Marina & Ain Dubai",
                  "Full 5-star international BBQ & buffet dinner",
                  "Unlimited chilled juices and soft drinks"
            ],
            "exclusions": [
                  "AC Main Deck indoor salon",
                  "Alcoholic cocktails",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-canal-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 395,
                  "kid": 225,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 70,
            "inclusions": [
                  "Open Air Upper Deck front rail scenic table",
                  "All 5-star buffet & live grill BBQ inclusions",
                  "Welcome sparkling mocktail & dessert platter",
                  "Live Tanoura & saxophonist performance on upper stage"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-canal-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 520,
                  "kid": 285,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "VIP Sky Deck elevated lounge with unobstructed front views",
                  "Exclusive lobster, jumbo prawn & sushi chef station",
                  "Bottle of sparkling premium cider or wine substitute",
                  "VIP red carpet boarding, photo gift in leather folio, and private concierge"
            ],
            "exclusions": []
      }
],
    highlights: ['Cruise directly under the Sheikh Zayed Road mechanical waterfall', 'Unmatched night views of the glittering Burj Khalifa and Downtown skyline', 'View the world-record IMAGINE laser & fountain show from the water'],
    itinerary: [
      { time: '19:00 (30 mins)', duration: '30 mins', title: 'Boarding Festival City', description: 'Welcome Arabic treats and fruit juices.', locationName: 'Festival City' },
      { time: '19:30 (1 hour)', duration: '1 hour', title: 'Canal Navigation & Waterfall', description: 'Passing through SZR bridge waterfall.', locationName: 'Dubai Canal' },
      { time: '20:30 (1 hour)', duration: '1 hour', title: 'Burj Khalifa Backdrop & Dinner', description: 'Buffet dining with illuminated skyscraper views.', locationName: 'Business Bay' }
    ],
    whatToBring: ['Smart casual attire', 'ID or Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 37
  },
  {
    id: 'prod-dinner-jbr',
    category: 'Dinner Cruise',
    title: 'JBR Royal Marina Dinner Cruise with Live Saxophone',
    shortDescription: 'Chic evening dinner cruise along JBR Beach and Ain Dubai with live soulful saxophone, grilled seafood cuts, and artisan dessert table.',
    fullOverview: 'An intimate luxury evening cruise perfect for couples and families. Cruise the calm coastal waters of JBR with smooth saxophone solos, ambient warm candlelight, and a live grilled barbecue dinner.',
    location: 'Dubai Marina Yacht Club Pier 7',
    duration: '2.5 Hours (20:30 – 23:00)',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 Restaurant Marina Slip 12',
      instructions: 'Arrive by 20:00 for VIP table assignment.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1510525009512-ad7fc0c02958?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
            "id": "pkg-prod-dinner-jbr-ac-std",
            "name": "Standard Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 235,
                  "kid": 155,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 120,
            "inclusions": [
                  "AC Main Deck fully air-conditioned dining salon",
                  "5-star international buffet with vegetarian & non-veg options",
                  "Live cooking & pasta stations",
                  "Unlimited chilled soft drinks, mineral water & tea/coffee",
                  "Live cultural Tanoura dance performance"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Alcoholic beverages",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-jbr-ac-silver",
            "name": "Silver Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 330,
                  "kid": 195,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 80,
            "inclusions": [
                  "AC Main Deck guaranteed panoramic glass-window table",
                  "Welcome fruit cocktail upon arrival",
                  "All Standard 5-star international buffet inclusions",
                  "Live Tanoura show & Arabic singer"
            ],
            "exclusions": [
                  "Open Air Upper Deck seating",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-jbr-ac-gold",
            "name": "Gold Pack (AC Main Deck)",
            "deck": "AC Main Deck",
            "pricing": {
                  "adult": 440,
                  "kid": 250,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 50,
            "inclusions": [
                  "VIP Reserved AC Grand Ballroom table",
                  "Fresh seafood & carved roast prime rib station",
                  "Welcome non-alcoholic sparkling wine bottle per couple",
                  "Priority red carpet boarding and personalized butler service"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-jbr-upper-std",
            "name": "Standard Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 275,
                  "kid": 180,
                  "infant": 0
            },
            "b2bDiscountPercent": 15,
            "minOccupancy": 1,
            "maxOccupancy": 100,
            "inclusions": [
                  "Open Air Upper Deck breezy starlit dining under the stars",
                  "360-degree night views of illuminated Marina & Ain Dubai",
                  "Full 5-star international BBQ & buffet dinner",
                  "Unlimited chilled juices and soft drinks"
            ],
            "exclusions": [
                  "AC Main Deck indoor salon",
                  "Alcoholic cocktails",
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-jbr-upper-silver",
            "name": "Silver Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 395,
                  "kid": 225,
                  "infant": 0
            },
            "b2bDiscountPercent": 20,
            "minOccupancy": 1,
            "maxOccupancy": 70,
            "inclusions": [
                  "Open Air Upper Deck front rail scenic table",
                  "All 5-star buffet & live grill BBQ inclusions",
                  "Welcome sparkling mocktail & dessert platter",
                  "Live Tanoura & saxophonist performance on upper stage"
            ],
            "exclusions": [
                  "Hotel transfer"
            ]
      },
      {
            "id": "pkg-prod-dinner-jbr-upper-gold",
            "name": "Gold Pack (Open Air Upper Deck)",
            "deck": "Open Air Upper Deck",
            "pricing": {
                  "adult": 520,
                  "kid": 285,
                  "infant": 0
            },
            "b2bDiscountPercent": 25,
            "minOccupancy": 1,
            "maxOccupancy": 40,
            "inclusions": [
                  "VIP Sky Deck elevated lounge with unobstructed front views",
                  "Exclusive lobster, jumbo prawn & sushi chef station",
                  "Bottle of sparkling premium cider or wine substitute",
                  "VIP red carpet boarding, photo gift in leather folio, and private concierge"
            ],
            "exclusions": []
      }
],
    highlights: ['Soulful live saxophone artist performing modern jazz and pop hits', 'Delicious fresh jumbo prawns, grilled salmon, and beef tenderloin', 'Glittering views of JBR The Beach promenade by night'],
    itinerary: [
      { time: '20:00 (30 mins)', duration: '30 mins', title: 'Pier 7 Boarding', description: 'Candlelit welcome drink.', locationName: 'Pier 7' },
      { time: '20:30 (1 hour)', duration: '1 hour', title: 'JBR Coastline Sail', description: 'Cruise past illuminated beach towers.', locationName: 'JBR' },
      { time: '21:30 (1 hour)', duration: '1 hour', title: 'Live Saxophone & Dessert', description: 'Solo saxophone set during dessert.', locationName: 'Ain Dubai' }
    ],
    whatToBring: ['Smart casual attire', 'ID Card or Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 48
  },

  // ==========================================
  // CATEGORY 3: YACHT TOURS (5 Products)
  // ==========================================
  {
    id: 'prod-yacht-sunseeker',
    category: 'Yacht Tours',
    title: '64ft Sunseeker Manhattan Private Luxury Yacht Charter',
    shortDescription: 'Triple-deck British motor yacht with flybridge, master stateroom, sunbathing bow, and full hospitality team for up to 25 guests.',
    fullOverview: 'Experience the pinnacle of private yachting aboard our 64ft Sunseeker Manhattan. Featuring three lavish decks, state of the art sound system, flybridge barbecue station, and a master ensuite stateroom. Cruise past Burj Al Arab, Palm Jumeirah, and Dubai Marina.',
    location: 'Dubai Marina Yacht Club, Pier 7',
    duration: '2.0 to 6.0 Hours (Hourly Charter)',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 VIP Marina Gate',
      instructions: 'Dedicated concierge will meet you at the valet drop-off.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1605281317010-fe5ffe798166?w=900&auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=800&auto=format&fit=crop&q=80',
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'
    ],
    packages: [
      {
        id: 'pkg-yacht-std',
        name: 'Standard Private Charter (per hour)',
        pricing: { adult: 850, kid: 0, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 25,
        inclusions: ['Licensed Captain & 2 professional crew', 'Mineral water, soft drinks, and ice', 'Full use of yacht amenities & bluetooth stereo', 'Fuel for standard Dubai Marina & JBR route'],
        exclusions: ['Catering / food package', 'Water sports jet ski add-on']
      },
      {
        id: 'pkg-yacht-silver',
        name: 'Silver Charter + Live BBQ Lunch (3h)',
        pricing: { adult: 1450, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 25,
        inclusions: ['3 hours private charter', 'Freshly prepared 5-star live BBQ on board (steaks, burgers, prawns)', 'Fresh salads and dessert platters', 'Snorkeling equipment & swim stop at Atlantis lagoon'],
        exclusions: []
      },
      {
        id: 'pkg-yacht-gold',
        name: 'Gold VIP Full-Day Coastal Extravaganza (5h)',
        pricing: { adult: 2850, kid: 0, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 25,
        inclusions: ['5 hours private cruising around Palm Jumeirah & Burj Al Arab', 'Full gourmet catering with private chef on board', '1-hour Yamaha jet ski session delivered to the yacht', 'Professional drone and 4K photo package'],
        exclusions: []
      }
    ],
    highlights: [
      'Prestigious British Sunseeker shipyard build with elegant flybridge lounge',
      'Comfortable sun pads on the foredeck and aft dining table',
      'Anchor in the pristine turquoise waters of Atlantis lagoon for swimming',
      'Complimentary fishing rods and tackle for deep sea enthusiasts'
    ],
    itinerary: [
      { time: 'Hour 1 (1 hour)', duration: '1 hour', title: 'Marina Promenade to JBR', description: 'Cruise past skyscrapers into open ocean.', locationName: 'Dubai Marina' },
      { time: 'Hour 2 (1 hour)', duration: '1 hour', title: 'Palm Jumeirah & Atlantis Lagoon', description: 'Anchor for swimming and live flybridge BBQ.', locationName: 'Palm Jumeirah' },
      { time: 'Hour 3 (1 hour)', duration: '1 hour', title: 'Burj Al Arab Photo Shoot & Return', description: 'Cruise past the sail hotel and return to Pier 7.', locationName: 'Burj Al Arab' }
    ],
    whatToBring: ['Swimwear and towels', 'Original ID or Passport (Coast Guard mandate)', 'Sunscreen and sunglasses'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to charter.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 35
  },
  {
    id: 'prod-yacht-majesty',
    category: 'Yacht Tours',
    title: '88ft Majesty Superyacht VIP Coastal Exploration',
    shortDescription: 'Palatial 88ft tri-deck superyacht with jacuzzi, 4 luxury ensuite staterooms, dining salon for 45 guests, and high-speed water toys.',
    fullOverview: 'The Majesty 88 is designed for discerning VIP clients, corporate retreats, and celebratory milestones. Offering a heated jacuzzi on the sun deck, marble finishes, and a 4-person hospitality crew.',
    location: 'Dubai Harbour Marina Gate B',
    duration: '3.0 to 8.0 Hours',
    meetingPoint: {
      name: 'Dubai Harbour Marina Gate B',
      address: 'Dubai Harbour Cruise Terminal, Dubai, UAE',
      lat: 25.0931,
      lng: 55.1408,
      landmark: 'Yacht Slipway 18',
      instructions: 'Red carpet escort from the VIP parking concourse.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0931,55.1408'
    },
    heroImage: 'https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-majesty-hourly',
        name: 'Superyacht Charter (per hour)',
        pricing: { adult: 1650, kid: 0, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 45,
        inclusions: ['Entire 88ft superyacht with jacuzzi', 'Captain and 4 hospitality crew members', 'Soft drinks, iced juices, and water', 'State of the art sound and karaoke system'],
        exclusions: ['Catering']
      },
      {
        id: 'pkg-majesty-vip',
        name: 'VIP Royal Coastal Package (4h)',
        pricing: { adult: 3200, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 45,
        inclusions: ['4-hour private superyacht cruise', 'Gourmet live sushi and BBQ chef station', 'Heated jacuzzi setup with bathrobes & fresh towels', 'SeaBob underwater jet scooter rental'],
        exclusions: []
      }
    ],
    highlights: ['Jacuzzi on the open flybridge with 360-degree skyline panorama', 'Luxurious marble salon with 75-inch smart display and Bang & Olufsen sound', 'Capacity for up to 45 guests in complete comfort'],
    itinerary: [
      { time: 'Hour 1 (1 hour)', duration: '1 hour', title: 'Dubai Harbour to Palm Crescent', description: 'Cruise along the iconic coastline.', locationName: 'Dubai Harbour' },
      { time: 'Hour 2-3 (2 hours)', duration: '2 hours', title: 'Burj Al Arab Anchor & Jacuzzi', description: 'Anchor for jacuzzi session and gourmet dining.', locationName: 'Burj Al Arab' },
      { time: 'Hour 4 (1 hour)', duration: '1 hour', title: 'Sunset Marina Return', description: 'Panoramic return glide.', locationName: 'Dubai Harbour' }
    ],
    whatToBring: ['Swimwear', 'Original Passport / Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 72 hours prior to departure.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 18
  },
  {
    id: 'prod-yacht-azimut',
    category: 'Yacht Tours',
    title: '48ft Azimut Sports Cruiser Private Charter',
    shortDescription: 'Agile Italian sport yacht for up to 14 guests, featuring dynamic cruising speed, forward sunbathing deck, and swimming ladder.',
    fullOverview: 'The Italian Azimut 48 combines sleek styling with spirited performance. Perfect for small families and groups of friends looking to cruise around Dubai Marina and anchor for swimming.',
    location: 'Dubai Marina Yacht Club Pier 7',
    duration: '2.0 to 4.0 Hours',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 Dock Slip 6',
      instructions: 'Arrive 15 minutes prior to departure.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-azimut-hourly',
        name: 'Standard Hourly Rate (Up to 14 Pax)',
        pricing: { adult: 550, kid: 0, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 14,
        inclusions: ['Licensed captain and crew', 'Chilled water, soft drinks, and ice', 'Bluetooth stereo system', 'Fuel included'],
        exclusions: ['Food catering']
      },
      {
        id: 'pkg-azimut-swim',
        name: 'Silver Swim & BBQ Cruise (3h)',
        pricing: { adult: 950, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 14,
        inclusions: ['3 hours private charter', 'Barbecue grill setup with marinated meats', 'Snorkeling masks and inflatable water floats'],
        exclusions: []
      }
    ],
    highlights: ['Sleek Italian sport design with fast cruising capabilities', 'Spacious bow sunbed with cup holders', 'Swimming stop in front of JBR Beach'],
    itinerary: [
      { time: '14:00 (1 hour)', duration: '1 hour', title: 'Marina to Open Sea', description: 'Cruising through the marina channel.', locationName: 'Dubai Marina' },
      { time: '15:00 (1.5 hours)', duration: '1.5 hours', title: 'JBR Beach Swimming Anchor', description: 'Swim in warm Arabian Gulf waters.', locationName: 'JBR Beach' },
      { time: '16:30 (30 mins)', duration: '30 mins', title: 'Return Docking', description: 'Smooth return to Pier 7.', locationName: 'Pier 7' }
    ],
    whatToBring: ['Swimwear and towels', 'Passport or Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to charter.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 26
  },
  {
    id: 'prod-yacht-sovereign',
    category: 'Yacht Tours',
    title: '101ft Sovereign Ultra-Luxury Superyacht Experience',
    shortDescription: 'Majestic 101ft tri-deck superyacht with onboard master chef, infinity jacuzzi, VIP cinema room, and tender for 50 guests.',
    fullOverview: 'The flagship of our luxury charter fleet. The 101ft Sovereign represents unmatched opulence with 5 lavish staterooms, formal dining salon, expansive flybridge with wet bar, and personalized 5-star butler service.',
    location: 'Dubai Harbour Marina Gate A',
    duration: '4.0 to 12.0 Hours',
    meetingPoint: {
      name: 'Dubai Harbour Marina Gate A',
      address: 'Dubai Harbour Cruise Terminal, Dubai, UAE',
      lat: 25.0931,
      lng: 55.1408,
      landmark: 'Superyacht Berth 1',
      instructions: 'VIP limousine drop-off right at the yacht gangway.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0931,55.1408'
    },
    heroImage: 'https://images.unsplash.com/photo-1569263979104-865ab7cd8d17?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-sovereign-hourly',
        name: 'Superyacht Charter (per hour)',
        pricing: { adult: 2800, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 50,
        inclusions: ['101ft Superyacht with master captain, first mate & 5 crew', 'Complimentary soft drinks, barista coffee, and canapés', 'Jacuzzi access on top deck', 'Fuel included for coastal route'],
        exclusions: ['Full dinner catering']
      },
      {
        id: 'pkg-sovereign-royal',
        name: 'Royal VIP Full Experience (4h)',
        pricing: { adult: 4900, kid: 0, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 50,
        inclusions: ['4 hours private cruise to World Islands and Palm Jumeirah', 'Private executive chef preparing live wagyu and lobster feast', 'Unlimited vintage champagne and cocktail bar', '2 high-speed jet skis and flyboard session'],
        exclusions: []
      }
    ],
    highlights: ['101ft tri-deck mega vessel with top-deck jacuzzi and sun lounge', 'Personal butler and silver service dining', 'Cruising permit to the exclusive World Islands archipelago'],
    itinerary: [
      { time: 'Hour 1 (1 hour)', duration: '1 hour', title: 'Red Carpet Boarding', description: 'Live harp music and champagne toast.', locationName: 'Dubai Harbour' },
      { time: 'Hour 2-3 (2 hours)', duration: '2 hours', title: 'World Islands Navigation & Water Toys', description: 'Anchor at private bay for jet skiing.', locationName: 'World Islands' },
      { time: 'Hour 4 (1 hour)', duration: '1 hour', title: 'Sunset Coastal Parade & Return', description: 'Scenic cruise past Burj Al Arab.', locationName: 'Burj Al Arab' }
    ],
    whatToBring: ['Luxury casual attire', 'Passport or Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 72 hours prior to departure.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 15
  },
  {
    id: 'prod-yacht-fishing',
    category: 'Yacht Tours',
    title: '36ft Gulf Craft Speed Cruiser Fishing & Sightseeing Tour',
    shortDescription: 'High-speed 36ft sport fishing cruiser with twin Yamaha 300HP outboards, deep sea sonar, professional fishing gear, and swimming.',
    fullOverview: 'Target barracuda, kingfish, and queenfish in the deep Arabian Gulf. Led by experienced local fishing guides with high-tech fish-finder sonar, followed by a scenic cruise past the Dubai Marina skyline.',
    location: 'Dubai Marina Yacht Club, Pier 7',
    duration: '4.0 Hours (06:00 – 10:00 or 14:00 – 18:00)',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 Sports Slip 2',
      instructions: 'Early morning departure meets at 05:45 AM.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1534447677768-be436bb09401?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-fish-std',
        name: 'Private Fishing Charter (Up to 8 Pax)',
        pricing: { adult: 480, kid: 0, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 8,
        inclusions: ['4-hour deep sea fishing charter', 'Professional Shimano rods, reels, and fresh bait', 'Live fish finder sonar system', 'Cleaning and filleting of your catch to take home', 'Chilled water, soft drinks, and ice box'],
        exclusions: ['Personal sea sickness medication']
      },
      {
        id: 'pkg-fish-bbq',
        name: 'Catch & Cook BBQ Onboard',
        pricing: { adult: 750, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 8,
        inclusions: ['All fishing equipment', 'Captain grills your fresh catch live on an electric barbecue', 'Garlic butter bread and salad provided', 'Swimming stop in calm water'],
        exclusions: []
      }
    ],
    highlights: ['Deep sea fishing 10-15 miles off the Dubai coast', 'Target kingfish, cobia, trevally, and barracuda', 'Twin 300HP Yamaha engines get you to fishing spots fast'],
    itinerary: [
      { time: '06:00 (30 mins)', duration: '30 mins', title: 'High-Speed Transit', description: 'Cruising to deep sea fishing coordinates.', locationName: 'Arabian Gulf' },
      { time: '06:30 (2.5 hours)', duration: '2.5 hours', title: 'Trolling & Bottom Fishing', description: 'Active fishing with captain assistance.', locationName: 'Deep Water' },
      { time: '09:00 (1 hour)', duration: '1 hour', title: 'Scenic Return & Fish Filleting', description: 'Photo stops and return to Pier 7.', locationName: 'Pier 7' }
    ],
    whatToBring: ['Sun protection hat and sunglasses', 'Motion sickness tablets if needed', 'Passport or Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 33
  },

  // ==========================================
  // CATEGORY 4: CITY TOURS (5 Products)
  // ==========================================
  {
    id: 'prod-city-dubai',
    category: 'City Tours',
    title: 'Dubai Highlights Half-Day Tour (Sharing & Private Transfers)',
    shortDescription: 'Comprehensive guided city tour covering Dubai Frame, Burj Al Arab, Palm Jumeirah, Dubai Mall, and Blue Mosque with licensed tour guide.',
    fullOverview: 'Discover the transformation of Dubai from a quaint pearl-diving port into a futuristic metropolis. Enjoy air-conditioned coach or private luxury SUV transport with a certified DTCM tour guide sharing fascinating stories.',
    location: 'Central Dubai Pick-up / Dubai Mall',
    duration: '4.5 Hours (09:00 – 13:30 or 14:30 – 19:00)',
    meetingPoint: {
      name: 'Dubai Mall Grand Atrium',
      address: 'Financial Centre Rd, Downtown Dubai, UAE',
      lat: 25.1972,
      lng: 55.2744,
      landmark: 'Grand Atrium ground floor entrance',
      instructions: 'Look for guide holding Celeste Holidays paging board.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.1972,55.2744'
    },
    heroImage: 'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=900&auto=format&fit=crop&q=80',
    gallery: [
      '/src/assets/images/celeste_dubai_downtown_skyline_1793366630299.jpg',
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'
    ],
    packages: [
      {
        id: 'pkg-city-sharing',
        name: 'Shared AC Coach Transfer',
        pricing: { adult: 120, kid: 75, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 45,
        inclusions: ['Hotel pick-up & drop-off from central Dubai hotels', 'Licensed English speaking tour guide', 'Abra boat ride ticket across Dubai Creek', 'Chilled bottled water on board'],
        exclusions: ['Burj Khalifa top floor ticket upgrade', 'Lunch']
      },
      {
        id: 'pkg-city-suv',
        name: 'Private GMC Yukon SUV (Up to 6 guests)',
        pricing: { adult: 420, kid: 210, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 6,
        inclusions: ['Exclusive private luxury SUV transport', 'Customized tour itinerary and photo stops', 'Dedicated private guide', 'Priority photo stops at Zabeel Palace'],
        exclusions: ['Burj Khalifa ticket']
      },
      {
        id: 'pkg-city-vip',
        name: 'VIP Mercedes V-Class Van (Up to 7 guests)',
        pricing: { adult: 550, kid: 280, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 7,
        inclusions: ['Mercedes V-Class VIP leather transport', 'Burj Khalifa 124th Floor Fast Track tickets included', 'High tea at Al Hallab Lebanese restaurant'],
        exclusions: []
      }
    ],
    transferOptions: [
      { type: 'sharing', name: 'Shared AC Coach Transfer', surchargeAED: 0 },
      { type: 'private_suv', name: 'Private GMC Yukon SUV (Up to 6 guests)', surchargeAED: 350 },
      { type: 'private_luxury_van', name: 'VIP Mercedes V-Class Van (Up to 7 guests)', surchargeAED: 650 }
    ],
    highlights: [
      'Iconic photo stop in front of the world-famous sail-shaped Burj Al Arab',
      'Monorail view of Atlantis The Palm and Palm Jumeirah crescent',
      'Traditional wooden Abra boat crossing across historic Dubai Creek',
      'Stroll through the dazzling Gold Souk and fragrant Spice Souk'
    ],
    itinerary: [
      { time: '09:00 (30 mins)', duration: '30 mins', title: 'Hotel Chauffeur Pick-up', description: 'Pick-up from your hotel lobby in Dubai.', locationName: 'Hotel Lobby' },
      { time: '09:30 (45 mins)', duration: '45 mins', title: 'Dubai Frame & Zabeel Palace', description: 'Drive past palace gates and view Dubai Frame.', locationName: 'Zabeel Palace' },
      { time: '10:30 (45 mins)', duration: '45 mins', title: 'Burj Al Arab & Jumeirah Beach', description: 'Iconic photo stop at public beach.', locationName: 'Burj Al Arab' },
      { time: '11:30 (1 hour)', duration: '1 hour', title: 'Old Dubai & Abra Boat Crossing', description: 'Crossing the creek to the Gold & Spice souk.', locationName: 'Dubai Creek' },
      { time: '12:45 (45 mins)', duration: '45 mins', title: 'Downtown Dubai & Burj Khalifa', description: 'Conclude at the base of Burj Khalifa.', locationName: 'Burj Khalifa' }
    ],
    whatToBring: ['Comfortable walking shoes', 'Modest clothing covering shoulders and knees', 'Camera and sunglasses'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.8,
    reviewCount: 65
  },
  {
    id: 'prod-city-full',
    category: 'City Tours',
    title: 'Modern & Future Dubai Full-Day Discovery with Burj Khalifa',
    shortDescription: 'Full-day tour featuring Museum of the Future, Dubai Marina, Palm Monorail, and 124th Floor Burj Khalifa Observation Deck.',
    fullOverview: 'An immersive 8-hour experience diving into the futuristic vision of Dubai. Tour the groundbreaking Museum of the Future, glide on the Palm Jumeirah monorail, and ascend 452 meters to the top of Burj Khalifa.',
    location: 'Museum of the Future / Downtown Dubai',
    duration: '8.0 Hours (09:00 – 17:00)',
    meetingPoint: {
      name: 'Museum of the Future Ground Plaza',
      address: 'Sheikh Zayed Rd, Trade Centre 2, Dubai, UAE',
      lat: 25.2192,
      lng: 55.2819,
      landmark: 'Under the calligraphy torus ring',
      instructions: 'Meet tour leader at the visitor entrance atrium.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.2192,55.2819'
    },
    heroImage: 'https://images.unsplash.com/photo-1580674684081-7617fbf3d745?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-modern-std',
        name: 'Full Day Discovery + Burj Khalifa',
        pricing: { adult: 320, kid: 240, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 40,
        inclusions: ['8-hour guided tour', 'Burj Khalifa Levels 124 & 125 ticket', 'Palm Jumeirah Monorail ride', 'Air-conditioned transport'],
        exclusions: ['Museum of the Future indoor entry', 'Lunch']
      },
      {
        id: 'pkg-modern-vip',
        name: 'All-Inclusive VIP (Includes Museum & Lunch)',
        pricing: { adult: 580, kid: 420, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 20,
        inclusions: ['Museum of the Future guaranteed entry ticket', 'Burj Khalifa fast-track elevator access', 'Gourmet lunch at Address Downtown', 'Private hotel transfer'],
        exclusions: []
      }
    ],
    highlights: ['Includes official tickets to Burj Khalifa observation deck', 'Ride the elevated Palm Jumeirah monorail above the fronds', 'Photo stops at the Museum of the Future and Dubai Marina walk'],
    itinerary: [
      { time: '09:00 (1.5 hours)', duration: '1.5 hours', title: 'Museum of the Future', description: 'Explore architecture and exhibition.', locationName: 'Museum of the Future' },
      { time: '11:00 (2 hours)', duration: '2 hours', title: 'Dubai Marina & Palm Monorail', description: 'Monorail ride to Atlantis The Palm.', locationName: 'Palm Jumeirah' },
      { time: '13:30 (1.5 hours)', duration: '1.5 hours', title: 'Gourmet Lunch Stop', description: 'Lunch with fountain views.', locationName: 'Downtown Dubai' },
      { time: '15:30 (1.5 hours)', duration: '1.5 hours', title: 'Burj Khalifa Top Floor', description: 'Panoramic 360-degree city views.', locationName: 'Burj Khalifa' }
    ],
    whatToBring: ['Comfortable walking footwear', 'Passport or photo ID'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 58
  },
  {
    id: 'prod-city-heritage',
    category: 'City Tours',
    title: 'Old Dubai Heritage, Gold & Spice Souk and Abra Boat Tour',
    shortDescription: 'Walking tour through Al Fahidi Historical Neighborhood, Dubai Museum, and traditional souks with local food tastings.',
    fullOverview: 'Step back in time to the 19th century. Stroll through the labyrinthine sand-colored alleyways of Al Fahidi, visit the coffee museum, cross the Creek on a wooden abra, and haggle with friendly traders in the souks.',
    location: 'Al Fahidi Fort, Bur Dubai',
    duration: '3.5 Hours (09:30 – 13:00)',
    meetingPoint: {
      name: 'Al Fahidi Fort, Bur Dubai',
      address: 'Al Fahidi St, Bur Dubai, Dubai, UAE',
      lat: 25.2632,
      lng: 55.2972,
      landmark: 'Next to Dubai Museum main gate',
      instructions: 'Guide waiting with Celeste Holidays badge.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.2632,55.2972'
    },
    heroImage: 'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1518684079-3c830dcef090?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-heritage-std',
        name: 'Heritage Walking Tour + Abra',
        pricing: { adult: 95, kid: 60, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 25,
        inclusions: ['Guided walking tour through Al Fahidi', 'Abra boat ticket', 'Arabic coffee & dates tasting', 'Camel milk ice cream sample'],
        exclusions: ['Hotel transfer']
      },
      {
        id: 'pkg-heritage-food',
        name: 'Street Food Tasting Tour',
        pricing: { adult: 175, kid: 110, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 15,
        inclusions: ['6 distinct Emirati and Arabic street food tastings', 'Shawarma, falafel, luqaimat and saffron tea', 'Private small group guarantee'],
        exclusions: []
      }
    ],
    highlights: ['Visit the Dubai Coffee Museum and historic wind tower houses', 'Taste freshly fried luqaimat drizzled with date syrup', 'Learn insider bargaining tips for gold, saffron, and perfume'],
    itinerary: [
      { time: '09:30 (1 hour)', duration: '1 hour', title: 'Al Fahidi Historical Walk', description: 'Wind towers and traditional courtyards.', locationName: 'Al Fahidi' },
      { time: '10:45 (30 mins)', duration: '30 mins', title: 'Abra Water Taxi Crossing', description: 'Scenic boat ride across Dubai Creek.', locationName: 'Dubai Creek' },
      { time: '11:30 (1.5 hours)', duration: '1.5 hours', title: 'Spice & Gold Souks', description: 'Guided exploration and tastings.', locationName: 'Gold Souk' }
    ],
    whatToBring: ['Modest attire covering knees and shoulders', 'Comfortable sneakers'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 41
  },
  {
    id: 'prod-city-abudhabi',
    category: 'City Tours',
    title: 'Abu Dhabi Grand Mosque & Louvre Full-Day Tour from Dubai',
    shortDescription: 'Full-day excursion to the UAE capital visiting Sheikh Zayed Grand Mosque, Louvre Abu Dhabi, Emirates Palace, and Corniche.',
    fullOverview: 'Travel from Dubai to Abu Dhabi in luxury air-conditioned comfort. Marvel at the breathtaking white marble Sheikh Zayed Grand Mosque, explore masterpieces at Louvre Abu Dhabi, and stop for photos at Emirates Palace.',
    location: 'Hotel Pickup in Dubai / Abu Dhabi Highway',
    duration: '9.0 Hours (08:30 – 17:30)',
    meetingPoint: {
      name: 'Hotel Lobby Pick-up across Dubai',
      address: 'Sheikh Zayed Rd, Dubai, UAE',
      lat: 25.1972,
      lng: 55.2744,
      landmark: 'Direct lobby collection',
      instructions: 'Chauffeur calls 10 minutes prior to arrival.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.1972,55.2744'
    },
    heroImage: 'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1512632570417-a6032a715a38?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-ad-std',
        name: 'Shared AC Coach Tour',
        pricing: { adult: 260, kid: 180, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 45,
        inclusions: ['Return transfer from Dubai hotels', 'Sheikh Zayed Grand Mosque visit with abaya loan', 'Corniche & Emirates Palace photo stop', 'English certified tour guide'],
        exclusions: ['Louvre Museum ticket', 'Lunch']
      },
      {
        id: 'pkg-ad-louvre',
        name: 'Silver Tour with Louvre Museum Ticket',
        pricing: { adult: 395, kid: 240, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 30,
        inclusions: ['All Standard inclusions', 'Louvre Abu Dhabi admission ticket included (2 hours free exploration)', 'Bottled water and dates'],
        exclusions: ['Lunch']
      },
      {
        id: 'pkg-ad-private',
        name: 'Gold Private SUV VIP Tour',
        pricing: { adult: 650, kid: 380, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 6,
        inclusions: ['Private GMC Yukon SUV for your party', 'Louvre Museum entry', 'Buffet lunch at 5-star hotel in Abu Dhabi', 'Custom pacing and photo stops'],
        exclusions: []
      }
    ],
    highlights: ['World-famous Sheikh Zayed Grand Mosque with Swarovski crystal chandeliers', 'Architectural marvel of the Louvre dome designed by Jean Nouvel', 'Scenic coastal drive along the pristine Abu Dhabi Corniche'],
    itinerary: [
      { time: '08:30 (1.5 hours)', duration: '1.5 hours', title: 'Drive to Abu Dhabi', description: 'Scenic highway drive with commentary.', locationName: 'Highway' },
      { time: '10:30 (2 hours)', duration: '2 hours', title: 'Sheikh Zayed Grand Mosque', description: 'Guided tour of the marble mosque.', locationName: 'Grand Mosque' },
      { time: '13:00 (1.5 hours)', duration: '1.5 hours', title: 'Corniche & Lunch Stop', description: 'Photo stop at Emirates Palace and lunch.', locationName: 'Corniche' },
      { time: '14:30 (2 hours)', duration: '2 hours', title: 'Louvre Abu Dhabi', description: 'Museum visit under the floating dome.', locationName: 'Louvre' },
      { time: '16:30 (1 hour)', duration: '1 hour', title: 'Return to Dubai', description: 'Comfortable drop-off at your hotel.', locationName: 'Dubai' }
    ],
    whatToBring: ['Strict modest dress code for the Mosque: long loose clothing covering arms and ankles; women must cover head with scarf', 'Original Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 53
  },
  {
    id: 'prod-city-night',
    category: 'City Tours',
    title: 'Dubai Night Lights & Burj Khalifa Fountain Illuminations Tour',
    shortDescription: 'Evening guided tour through illuminated Dubai Marina, Madinat Jumeirah canals, and the world-famous Dubai Fountain laser show.',
    fullOverview: 'Dubai dazzles when the sun goes down. Explore the Venice-like canals of Souk Madinat Jumeirah with Burj Al Arab glowing in the background, drive down the sparkling neon Sheikh Zayed Road, and watch the Dubai Fountain dance to music.',
    location: 'Souk Madinat Jumeirah / Downtown Dubai',
    duration: '4.0 Hours (18:30 – 22:30)',
    meetingPoint: {
      name: 'Souk Madinat Jumeirah Entrance',
      address: 'King Salman Bin Abdulaziz Al Saud St, Dubai, UAE',
      lat: 25.1332,
      lng: 55.1852,
      landmark: 'Main entrance rotunda and taxi rank',
      instructions: 'Look for Celeste Holidays evening concierge.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.1332,55.1852'
    },
    heroImage: 'https://images.unsplash.com/photo-1526495124232-a04e1849168c?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-night-std',
        name: 'Shared Evening Lights Tour',
        pricing: { adult: 145, kid: 95, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 35,
        inclusions: ['Hotel pick-up & drop-off', 'Guided walking tour through Souk Madinat', 'Dubai Fountain light and music show stop', 'Chilled water'],
        exclusions: ['Dinner']
      },
      {
        id: 'pkg-night-vip',
        name: 'VIP Private Tour with Fountainfront Dinner',
        pricing: { adult: 390, kid: 220, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 10,
        inclusions: ['Private luxury SUV transport', 'Reserved patio dinner table at Abd El Wahab with unobstructed Dubai Fountain views', 'Traditional abra ride on Burj Lake'],
        exclusions: []
      }
    ],
    highlights: ['Watch the world-record choreographed Dubai Fountain show from front row', 'Photograph the illuminated Burj Al Arab from Madinat Jumeirah wooden bridge', 'Panoramic night drive down the futuristic skyscraper canyon of Sheikh Zayed Road'],
    itinerary: [
      { time: '18:30 (30 mins)', duration: '30 mins', title: 'Hotel Collection', description: 'Evening pick-up from your Dubai hotel.', locationName: 'Hotel' },
      { time: '19:15 (1 hour)', duration: '1 hour', title: 'Souk Madinat Jumeirah Canals', description: 'Stroll along traditional waterways.', locationName: 'Souk Madinat' },
      { time: '20:30 (1.5 hours)', duration: '1.5 hours', title: 'Dubai Fountain & Burj Khalifa', description: 'Experience the music and laser show.', locationName: 'Burj Khalifa' },
      { time: '22:00 (30 mins)', duration: '30 mins', title: 'Return Drop-off', description: 'Comfortable night return to hotel.', locationName: 'Hotel' }
    ],
    whatToBring: ['Smart casual attire', 'Camera with night mode'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 39
  },

  // ==========================================
  // CATEGORY 5: DESERT SAFARI (5 Products)
  // ==========================================
  {
    id: 'prod-safari-lahbab',
    category: 'Desert Safari',
    title: 'Lahbab Red Dunes VIP Desert Safari & Starlit BBQ Camp',
    shortDescription: 'High-octane 4x4 dune bashing on the famous Lahbab red dunes, sandboarding, camel rides, falcon encounters, live fire show, and 5-star Arabic BBQ.',
    fullOverview: 'The premier desert safari in Dubai. Journey in a 4x4 Land Cruiser deep into the majestic crimson red dunes of Lahbab. Experience 45 minutes of thrill-a-minute dune bashing, snap sunset photos on the high crests, and retreat to our authentic Bedouin camp.',
    location: 'Lahbab Red Dunes Desert, Dubai',
    duration: '6.0 Hours (15:00 – 21:30)',
    meetingPoint: {
      name: 'Lahbab Red Dunes Starlit Desert Camp',
      address: 'Lahbab Desert Conservation Area, Dubai, UAE',
      lat: 24.9684,
      lng: 55.5921,
      landmark: 'Lahbab Red Dunes Highway 44 Exit',
      instructions: 'Direct 4x4 chauffeur collection from any Dubai hotel lobby or residence.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=24.9684,55.5921'
    },
    heroImage: 'https://images.unsplash.com/photo-1451337516015-6b6e9a44a8a3?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1451337516015-6b6e9a44a8a3?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-safari-std',
        name: 'Standard Desert Safari',
        pricing: { adult: 175, kid: 120, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 30,
        inclusions: ['4x4 Land Cruiser hotel pick-up and drop-off', '45-minute adrenaline red dunes bashing', 'Sandboarding on high dunes', 'Sunset photo stop', 'Camel ride & henna painting', 'Full BBQ dinner buffet (Veg & Non-Veg)', 'Live belly dance, Tanoura, and fire shows'],
        exclusions: ['Quad bike / ATV self-drive', 'VIP table service']
      },
      {
        id: 'pkg-safari-silver',
        name: 'Silver Package with 350cc Quad Biking',
        pricing: { adult: 285, kid: 185, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 20,
        inclusions: ['All Standard inclusions', '30-minute self-drive 350cc Yamaha quad bike in open dunes', 'Upgraded reserved seating area', 'Unlimited soft drinks and water'],
        exclusions: ['Alcoholic beverages']
      },
      {
        id: 'pkg-safari-gold',
        name: 'Gold VIP AC Majlis & Private Land Cruiser',
        pricing: { adult: 380, kid: 240, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 12,
        inclusions: ['Private Land Cruiser V8 transport', 'Air-conditioned VIP lounge seating with personal waiter', 'Live lobster & lamb chops table service', 'Complimentary sheesha pipe', 'Falconry photo encounter'],
        exclusions: []
      }
    ],
    highlights: [
      'Epic 4x4 dune bashing on the famous 300ft high Lahbab Red Dunes',
      'Spectacular sunset photography stop in the pristine open desert',
      'Authentic Bedouin camp with live fire dancers, Tanoura, and belly dancing',
      'Unlimited tea, Arabic qahwa, fresh dates, and live grilled barbecue'
    ],
    itinerary: [
      { time: '15:00 (1.25 hours)', duration: '1 hour 15 mins', title: '4x4 Chauffeur Pickup', description: 'Air-conditioned Land Cruiser picks you up from your Dubai residence or hotel.', locationName: 'Dubai Hotel' },
      { time: '16:15 (30 mins)', duration: '30 mins', title: 'Arrival at Red Dunes & Tire Deflation', description: 'Quick pitstop to adjust tire pressure; optional quad biking.', locationName: 'Lahbab Desert' },
      { time: '16:45 (45 mins)', duration: '45 mins', title: 'Dune Bashing & Sandboarding', description: 'Exciting 45-minute roller coaster drive across the dunes with sunset photo stop.', locationName: 'Red Dunes' },
      { time: '18:00 (3 hours)', duration: '3 hours', title: 'Bedouin Camp Welcome & Shows', description: 'Enter the starlit camp for camel rides, henna, live shows, and dinner.', locationName: 'Bedouin Camp' },
      { time: '21:00 (1 hour)', duration: '1 hour', title: 'Return Drop-off', description: 'Comfortable transfer back to your Dubai hotel.', locationName: 'Dubai Hotel' }
    ],
    whatToBring: ['Comfortable casual cotton clothing', 'Sandals or flip flops for the sand', 'Sunglasses and sunscreen'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 88
  },
  {
    id: 'prod-safari-heritage',
    category: 'Desert Safari',
    title: 'Heritage Falconry & Royal Desert Conservation Reserve Safari',
    shortDescription: 'Eco-conscious vintage 1950s Land Rover safari through Dubai Desert Conservation Reserve with royal falconry and starlit fine dining.',
    fullOverview: 'The most authentic and sustainable desert safari in the Middle East. Ride in museum-quality vintage 1950s open-top Land Rovers through the protected Dubai Desert Conservation Reserve, home to Arabian oryx and gazelles.',
    location: 'Dubai Desert Conservation Reserve (DDCR)',
    duration: '7.0 Hours (14:30 – 21:30)',
    meetingPoint: {
      name: 'Dubai Desert Conservation Reserve Gate',
      address: 'Al Maha Desert Resort Highway, Dubai, UAE',
      lat: 24.8312,
      lng: 55.6214,
      landmark: 'Main Reserve Ranger Station',
      instructions: 'Private collection from hotel lobby by conservation guide.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=24.8312,55.6214'
    },
    heroImage: 'https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-heritage-safari',
        name: 'Vintage Land Rover Safari',
        pricing: { adult: 495, kid: 395, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 30,
        inclusions: ['Vintage 1950s Land Rover drive in protected reserve', 'World-class interactive falconry demonstration', 'Traditional Emirati dinner cooked in underground pit', 'Astronomical stargazing with professional telescope'],
        exclusions: []
      },
      {
        id: 'pkg-heritage-private',
        name: 'Exclusive Private Land Rover & Majlis',
        pricing: { adult: 850, kid: 550, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 6,
        inclusions: ['Private vintage vehicle for your party only', 'Private dining tent with dedicated chef and butler', 'Camel caravan ride into the sunset', 'Souvenir desert silk headscarf'],
        exclusions: []
      }
    ],
    highlights: ['Explore the protected reserve where only licensed operators can enter', 'Spot native Arabian oryx, sand gazelles, and desert monitors in the wild', 'Interactive falconry show with trained hunting falcons'],
    itinerary: [
      { time: '14:30 (1 hour)', duration: '1 hour', title: 'Hotel Collection', description: 'Pick up in air-conditioned van to reserve gate.', locationName: 'Hotel' },
      { time: '15:30 (2 hours)', duration: '2 hours', title: 'Vintage Land Rover Nature Drive', description: 'Slow scenic drive tracking wild oryx.', locationName: 'Conservation Reserve' },
      { time: '17:30 (1 hour)', duration: '1 hour', title: 'Sunset Falconry Show', description: 'Falconry demonstration with trainer.', locationName: 'Dunes' },
      { time: '18:30 (2.5 hours)', duration: '2.5 hours', title: 'Heritage Camp & Stargazing', description: '6-course dinner and astronomy session.', locationName: 'Heritage Camp' }
    ],
    whatToBring: ['Casual warm layer for evening', 'Camera'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to departure.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 47
  },
  {
    id: 'prod-safari-balloon',
    category: 'Desert Safari',
    title: 'Sunrise Hot Air Balloon & Red Dunes Desert Safari',
    shortDescription: 'Float 4,000 feet above the Dubai desert at sunrise followed by gourmet breakfast and morning dune drive.',
    fullOverview: 'Experience the desert from above as the morning sun casts gold over endless red dunes. Float peacefully in a hot air balloon with live in-flight falconry, then land for a 5-star champagne breakfast in a royal desert retreat.',
    location: 'Margham Desert Balloon Launch Site',
    duration: '5.5 Hours (04:30 – 10:00)',
    meetingPoint: {
      name: 'Margham Desert Balloon Launch Site',
      address: 'Al Ain Rd, Margham, Dubai, UAE',
      lat: 24.9921,
      lng: 55.6142,
      landmark: 'SkyDive Dubai Desert Campus',
      instructions: 'Pre-dawn hotel collection at 04:30 AM.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=24.9921,55.6142'
    },
    heroImage: 'https://images.unsplash.com/photo-1507608869274-d3177c8bb4c7?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1507608869274-d3177c8bb4c7?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-balloon-std',
        name: 'Standard Sunrise Balloon Flight',
        pricing: { adult: 950, kid: 850, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 24,
        inclusions: ['45-60 minute sunrise hot air balloon flight at 4,000ft', 'Full gourmet breakfast buffet at desert camp', 'Flight certificate signed by captain', 'Return transfer from Dubai hotels'],
        exclusions: []
      },
      {
        id: 'pkg-balloon-vip',
        name: 'Platinum VIP Balloon & Vintage Rover',
        pricing: { adult: 1650, kid: 1350, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 12,
        inclusions: ['First compartment priority flight', 'Live falcon release from the balloon basket in mid-air', 'Caviar, smoked salmon, and eggs Benedict breakfast', 'Vintage Land Rover nature drive through reserve'],
        exclusions: []
      }
    ],
    highlights: ['Watch the sun rise over the Hajar Mountains from 4,000 feet altitude', 'Experience the world’s only hot air balloon flight with live airborne falconry', 'Celebrate landing with a lavish 5-star breakfast buffet in the dunes'],
    itinerary: [
      { time: '04:30 (1 hour)', duration: '1 hour', title: 'Pre-Dawn Hotel Pickup', description: 'Drive out to Margham desert launch site.', locationName: 'Hotel' },
      { time: '05:45 (1 hour)', duration: '1 hour', title: 'Sunrise Balloon Ascent', description: 'Float over golden dunes as sun breaks.', locationName: 'Sky 4000ft' },
      { time: '07:00 (1.5 hours)', duration: '1.5 hours', title: 'Camp Breakfast & Falconry', description: 'Gourmet breakfast and camel rides.', locationName: 'Desert Camp' },
      { time: '09:00 (1 hour)', duration: '1 hour', title: 'Return Hotel Drop-off', description: 'Back to your hotel by 10:00 AM.', locationName: 'Hotel' }
    ],
    whatToBring: ['Warm jacket (cold in desert before sunrise)', 'Camera or phone with lanyard'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to flight.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 38
  },
  {
    id: 'prod-safari-overnight',
    category: 'Desert Safari',
    title: 'Overnight Bedouin Oasis Stargazing & Morning Dune Bashing',
    shortDescription: 'Sleep under a canopy of stars in private Arabian glamping tents with late-night campfire, barbecue dinner, and morning breakfast.',
    fullOverview: 'Experience the tranquil beauty of the desert after all the tourists have gone home. Sleep in comfortable private Bedouin glamping suites equipped with real beds and pillows, listen to campfire tales under the Milky Way, and wake up to a sunrise camel trek.',
    location: 'Al Marmoom Desert Conservation Reserve',
    duration: '18.0 Hours (15:00 to 09:00 Next Morning)',
    meetingPoint: {
      name: 'Al Marmoom Desert Conservation Reserve',
      address: 'Al Qudra Rd, Dubai, UAE',
      lat: 24.8621,
      lng: 55.3892,
      landmark: 'Love Lake Dubai entrance',
      instructions: '4x4 safari vehicle picks you up with your overnight bags.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=24.8621,55.3892'
    },
    heroImage: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1510525009512-ad7fc0c02958?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-overnight-std',
        name: 'Private Deluxe Glamping Tent',
        pricing: { adult: 395, kid: 240, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 20,
        inclusions: ['Overnight glamping tent with real beds, linen, and duvets', 'Full evening desert safari with dune bashing & shows', 'Campfire marshmallows and astronomy session', 'Fresh morning Arabian breakfast and sunrise camel ride'],
        exclusions: []
      },
      {
        id: 'pkg-overnight-vip',
        name: 'VIP Suite Tent with Ensuite Bathroom',
        pricing: { adult: 650, kid: 380, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 10,
        inclusions: ['Ensuite glamping tent with private shower & toilet', 'Dedicated waiter and private campfire majlis', 'Shisha on demand and midnight snack platter'],
        exclusions: []
      }
    ],
    highlights: ['Pure silence of the Arabian desert under millions of sparkling stars', 'Campfire storytelling with tea, dates, and roasted marshmallows', 'Early morning sunrise camel trek before breakfast'],
    itinerary: [
      { time: '15:00 Day 1', duration: 'Full Day', title: 'Safari Arrival & Evening Program', description: 'Dune bashing, sunset photos, and starlit dinner.', locationName: 'Desert Camp' },
      { time: '22:00 Day 1', duration: 'Overnight', title: 'Campfire & Stargazing', description: 'Campfire is lit; sleep in comfortable glamping tents.', locationName: 'Bedouin Oasis' },
      { time: '06:00 Day 2', duration: 'Morning', title: 'Sunrise Camel Ride & Breakfast', description: 'Watch the sunrise on camelback followed by fresh breakfast.', locationName: 'Dunes' }
    ],
    whatToBring: ['Overnight bag with warm layers for nighttime', 'Toiletries', 'ID or Passport'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to arrival.',
    featured: false,
    active: true,
    rating: 4.9,
    reviewCount: 27
  },
  {
    id: 'prod-safari-private',
    category: 'Desert Safari',
    title: 'VIP Private Desert Safari in GMC Yukon with 5-Star Dune-Top Dining',
    shortDescription: 'Ultra-exclusive private safari in a GMC Yukon Denali with dedicated desert master, private sunset dune setup, and 5-star waiter service.',
    fullOverview: 'The ultimate bespoke desert luxury. Travel exclusively with your party in a premium GMC Yukon Denali. Enjoy private dune bashing tailored to your comfort level, followed by an isolated dune-top carpeted majlis with private waiter and barbecue.',
    location: 'Lahbab Red Dunes Private Sanctuary',
    duration: '6.0 Hours (15:30 – 21:30)',
    meetingPoint: {
      name: 'Lahbab Red Dunes Private Sanctuary',
      address: 'Lahbab Rd, Dubai, UAE',
      lat: 24.9684,
      lng: 55.5921,
      landmark: 'Private Gate 4',
      instructions: 'Private chauffeur meets you at hotel entrance.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=24.9684,55.5921'
    },
    heroImage: 'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1451337516015-6b6e9a44a8a3?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-pvt-safari-yukon',
        name: 'Private GMC Yukon Safari (Up to 6 guests)',
        pricing: { adult: 1850, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 6,
        inclusions: ['Entire GMC Yukon Denali for your party', 'Customized gentle or extreme dune bashing', 'Private dune-top carpeted majlis setup for sunset', 'VIP dinner table in private air-conditioned gazebo'],
        exclusions: []
      },
      {
        id: 'pkg-pvt-safari-chef',
        name: 'Private Safari with Personal Chef on Dune Top',
        pricing: { adult: 3200, kid: 0, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 6,
        inclusions: ['Isolated dune setup away from all other tourists', 'Personal chef cooking live ribeye steaks, lobster tails, and gourmet mezze', 'Unlimited French champagne and premium wine', 'Falconry expert present throughout sunset'],
        exclusions: []
      }
    ],
    highlights: ['Completely private vehicle and customized driving style', 'Dine on top of an isolated red dune under the open sky', 'Five-star white glove table service in the middle of the desert'],
    itinerary: [
      { time: '15:30 (1 hour)', duration: '1 hour', title: 'VIP Chauffeur Pickup', description: 'GMC Yukon Denali collection.', locationName: 'Hotel' },
      { time: '16:45 (45 mins)', duration: '45 mins', title: 'Private Red Dunes Bashing', description: 'Tailored dune driving.', locationName: 'Lahbab' },
      { time: '17:30 (1 hour)', duration: '1 hour', title: 'Sunset Dune-Top Champagne', description: 'Private sunset table on high dune.', locationName: 'High Dune' },
      { time: '18:45 (2.5 hours)', duration: '2.5 hours', title: '5-Star Dinner & Stargazing', description: 'Personal chef grilled dinner.', locationName: 'Private Gazebo' }
    ],
    whatToBring: ['Casual chic desert attire', 'Passport or Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to departure.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 19
  },

  // ==========================================
  // CATEGORY 6: JETSKI HOURLY YACHT (5 Products)
  // ==========================================
  {
    id: 'prod-jetski-burj',
    category: 'Jetski Hourly Yacht',
    title: 'Burj Al Arab Hourly Jetski Safari & Luxury Yacht Experience',
    shortDescription: 'High-speed Yamaha WaveRunner jet ski tour to Burj Al Arab and Atlantis, paired with optional private yacht sun-deck lounge.',
    fullOverview: 'Feel the rush of flying across Dubai’s crystal turquoise waters on a high-powered 2026 Yamaha WaveRunner FX SVHO. Led by certified sea marshals, race past the sail-shaped Burj Al Arab, circle the Palm Jumeirah archipelago, and capture epic GoPro action videos, followed by complimentary chill time on our luxury marina yacht.',
    location: 'Dubai Harbour Marina, Marina Gate B',
    duration: '1.0 to 3.0 Hours',
    meetingPoint: {
      name: 'Dubai Harbour Marina Gate B',
      address: 'Dubai Harbour Marina Promenade, Dubai, UAE',
      lat: 25.0931,
      lng: 55.1408,
      landmark: 'Next to Marina Slipway B and Jetski floating pontoon',
      instructions: 'Check in with sea marshal team 15 minutes prior to session.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0931,55.1408'
    },
    heroImage: 'https://images.unsplash.com/photo-1559827291-72ee739d0d9a?w=900&auto=format&fit=crop&q=80',
    gallery: [
      'https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80',
      '/src/assets/images/celeste_dubai_yacht_marina_1793366630778.jpg'
    ],
    packages: [
      {
        id: 'pkg-jetski-1hr',
        name: 'Standard 60-Min Burj Al Arab Safari',
        pricing: { adult: 490, kid: 250, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 10,
        inclusions: ['1-hour Yamaha 1100cc WaveRunner rental', 'Coast Guard certified instructor & life jackets', 'Free photo and video stops in front of Burj Al Arab', 'Locker and shower facilities'],
        exclusions: ['Yacht flybridge access']
      },
      {
        id: 'pkg-jetski-2hr',
        name: 'Silver 120-Min Palm & Atlantis Grand Tour',
        pricing: { adult: 890, kid: 450, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 8,
        inclusions: ['2-hour supercharged Yamaha FX jet ski', 'Complete cruise around Palm Jumeirah crescent and Atlantis The Royal', 'High-res 4K GoPro action footage provided on USB', 'Fuel and safety equipment included'],
        exclusions: []
      },
      {
        id: 'pkg-jetski-combo',
        name: 'Gold VIP Jetski + 50ft Yacht Duo (3h)',
        pricing: { adult: 1650, kid: 850, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 12,
        inclusions: ['2 private Yamaha jet skis on standby', '3-hour private 50ft luxury motor yacht for family/friends', 'Gourmet fresh fruit skewers and soft drinks onboard', 'Towels, snorkeling gear, and Bluetooth stereo'],
        exclusions: []
      }
    ],
    highlights: [
      'Brand new 2026 Yamaha WaveRunner fleet with top speed stability',
      'Unmatched close-up water angles of the iconic 7-star Burj Al Arab',
      'Certified Dubai Maritime City Authority instructor accompanying every tour',
      'High-speed thrill with complete safety briefing and life vest fitting'
    ],
    itinerary: [
      { time: 'Minute 00 (15 mins)', duration: '15 mins', title: 'Marina Check-in & Safety Briefing', description: 'Meet the instructors at Dubai Harbour, put on life vests and review hand signals.', locationName: 'Dubai Harbour' },
      { time: 'Minute 15 (20 mins)', duration: '20 mins', title: 'Open Water Acceleration', description: 'Glide out of harbour channel into high speed zone.', locationName: 'Arabian Gulf' },
      { time: 'Minute 35 (20 mins)', duration: '20 mins', title: 'Burj Al Arab Photo Session', description: 'Anchor briefly directly in front of the sail hotel for stunning photos.', locationName: 'Burj Al Arab' },
      { time: 'Minute 55 (15 mins)', duration: '15 mins', title: 'Scenic Return & Yacht Lounge', description: 'Cruise back to Dubai Harbour dock; enjoy fresh cold towels.', locationName: 'Dubai Harbour' }
    ],
    whatToBring: ['Swimwear or rashguard', 'Original Passport or Emirates ID (Mandatory for Coast Guard)', 'Waterproof phone case'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to slot.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 51
  },
  {
    id: 'prod-jetski-marina',
    category: 'Jetski Hourly Yacht',
    title: 'Dubai Marina & JBR 60-Minute High-Power Yamaha FX Jetski Tour',
    shortDescription: 'Race along the glittering JBR coastline and Dubai Marina entrance on a 300HP Yamaha supercharged WaveRunner.',
    fullOverview: 'Experience the adrenaline of carving turns against the backdrop of Ain Dubai and the JBR skyscraper skyline. Our sea marshals lead you through the official Dubai maritime speed corridor.',
    location: 'Dubai Marina Yacht Club Pier 7 / Slipway',
    duration: '1.0 Hour (Hourly Slots 09:00 to 18:00)',
    meetingPoint: {
      name: 'Dubai Marina Watersports Pontoon',
      address: 'Dubai Marina Promenade, Pier 7, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Next to Marina Mall Footbridge',
      instructions: 'Check in at the Watersports counter 15 minutes before time.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1628172164478-f685955b2160?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-jetski-single',
        name: 'Single Rider 60-Min',
        pricing: { adult: 450, kid: 0, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 1,
        inclusions: ['60 minutes solo Yamaha WaveRunner', 'Fuel and life vest included', 'GoPro photos taken by instructor'],
        exclusions: []
      },
      {
        id: 'pkg-jetski-double',
        name: 'Double Rider (Driver + Passenger)',
        pricing: { adult: 550, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 2,
        inclusions: ['60 minutes shared jet ski for 2 persons', 'Switch drivers midway if desired', 'Waterproof phone pouch'],
        exclusions: []
      }
    ],
    highlights: ['300HP supercharged engine with rapid acceleration', 'Speed along JBR Beach and Bluewaters island', 'Instructors capture action photography for free'],
    itinerary: [
      { time: 'Minute 00', duration: '10 mins', title: 'Lifejacket Fitting & Controls', description: 'Learn throttle and kill-switch.', locationName: 'Pontoon' },
      { time: 'Minute 10', duration: '40 mins', title: 'Open Water Speed Run', description: 'High speed run past Ain Dubai.', locationName: 'JBR Coast' },
      { time: 'Minute 50', duration: '10 mins', title: 'Marina Return', description: 'Docking and photo transfer.', locationName: 'Pontoon' }
    ],
    whatToBring: ['Swimwear', 'Original ID Card or Passport'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to slot.',
    featured: false,
    active: true,
    rating: 4.8,
    reviewCount: 34
  },
  {
    id: 'prod-jetski-atlantis',
    category: 'Jetski Hourly Yacht',
    title: 'Atlantis The Palm & Palm Jumeirah 90-Minute Jetski Expedition',
    shortDescription: 'Epic 90-minute coastal journey circumnavigating Palm Jumeirah to Atlantis The Royal and Burj Al Arab.',
    fullOverview: 'The premier jet ski expedition in the UAE. Circumnavigate the magnificent Palm Jumeirah crescent, pause in front of Atlantis The Royal for iconic photos, and open up the throttle on the open ocean.',
    location: 'Dubai Harbour Marina Gate B',
    duration: '1.5 Hours',
    meetingPoint: {
      name: 'Dubai Harbour Marina Gate B',
      address: 'Dubai Harbour Cruise Terminal, Dubai, UAE',
      lat: 25.0931,
      lng: 55.1408,
      landmark: 'Gate B Jetski Pontoon',
      instructions: 'Instructors waiting in red rashguards.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0931,55.1408'
    },
    heroImage: 'https://images.unsplash.com/photo-1563245372-f21724e3856d?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-atlantis-exp',
        name: 'Standard 90-Min Expedition',
        pricing: { adult: 750, kid: 350, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 8,
        inclusions: ['90-minute guided expedition', 'Circumnavigation of Palm Jumeirah', 'Full fuel, lifejackets, and insurance', 'Complimentary photo shoot at Atlantis'],
        exclusions: []
      },
      {
        id: 'pkg-atlantis-vip',
        name: 'VIP Sea-Doo RXT-X 300HP High Performance',
        pricing: { adult: 980, kid: 450, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 6,
        inclusions: ['Sea-Doo 300HP launch control model', 'Dedicated private sea marshal guide', 'Full 4K GoPro action video edited on USB'],
        exclusions: []
      }
    ],
    highlights: ['Complete circumnavigation of Palm Jumeirah', 'Stop in front of Atlantis The Royal for magazine-quality photos', 'Experience open-sea riding with professional safety marshals'],
    itinerary: [
      { time: 'Minute 00', duration: '15 mins', title: 'Harbour Briefing', description: 'Safety protocols and throttle test.', locationName: 'Dubai Harbour' },
      { time: 'Minute 15', duration: '30 mins', title: 'Palm Crescent Ride', description: 'Cruising the outer crescent.', locationName: 'Palm Jumeirah' },
      { time: 'Minute 45', duration: '30 mins', title: 'Atlantis The Royal Shoot', description: 'Photo stops and freestyle riding.', locationName: 'Atlantis' },
      { time: 'Minute 75', duration: '15 mins', title: 'High-Speed Marina Return', description: 'Full throttle return to base.', locationName: 'Dubai Harbour' }
    ],
    whatToBring: ['Swimwear', 'Original Passport / Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: true,
    active: true,
    rating: 4.9,
    reviewCount: 44
  },
  {
    id: 'prod-jetski-combo',
    category: 'Jetski Hourly Yacht',
    title: 'Combined Jetski & 42ft Yacht Rental Combo (2 Hours)',
    shortDescription: 'Ultimate sea duo: 42ft private yacht anchored at Atlantis lagoon with two dedicated Yamaha jet skis for unlimited riding.',
    fullOverview: 'The perfect party and family combination on the water. Relax and sunbathe aboard your private 42ft motor yacht with music and drinks, while thrill-seekers take turns ripping across the waves on two dedicated jet skis.',
    location: 'Dubai Marina Yacht Club Pier 7',
    duration: '2.0 Hours',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 Slipway 9',
      instructions: 'Private yacht master welcomes entire group at slipway.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1544717305-2782549b5136?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1567899378494-47b22a2ae96a?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-combo-2h',
        name: '2-Hour Yacht + 1 Jet Ski Combo',
        pricing: { adult: 1250, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 12,
        inclusions: ['42ft private motor yacht for 2 hours (Up to 12 guests)', '1 Yamaha WaveRunner stationed alongside yacht', 'Soft drinks, water, and ice box', 'Fuel and captain included'],
        exclusions: ['Second jet ski']
      },
      {
        id: 'pkg-combo-twin',
        name: '3-Hour VIP Yacht + 2 Twin Jet Skis',
        pricing: { adult: 2150, kid: 0, infant: 0 },
        b2bDiscountPercent: 25,
        minOccupancy: 1,
        maxOccupancy: 15,
        inclusions: ['3 hours private yacht charter', '2 high-performance Yamaha jet skis on standby', 'Live barbecue grill on yacht flybridge with burgers & skewers', 'Inflatable water donut ride and snorkeling gear'],
        exclusions: []
      }
    ],
    highlights: ['Best of both worlds: luxury yacht relaxation paired with jet ski adrenaline', 'Unlimited riding right from the yacht swim platform', 'Great for groups where some want to chill and others want thrill'],
    itinerary: [
      { time: 'Hour 1 (1 hour)', duration: '1 hour', title: 'Yacht Cruise to Lagoon', description: 'Scenic cruise past Ain Dubai.', locationName: 'Dubai Marina' },
      { time: 'Hour 2 (1 hour)', duration: '1 hour', title: 'Anchored Jet Ski Sessions', description: 'Unlimited jet ski sessions and swimming.', locationName: 'Atlantis Lagoon' }
    ],
    whatToBring: ['Swimwear and towels', 'ID or Passport for all guests'],
    cancellationPolicy: 'Free cancellation up to 48 hours prior to departure.',
    featured: true,
    active: true,
    rating: 5.0,
    reviewCount: 30
  },
  {
    id: 'prod-jetski-speed',
    category: 'Jetski Hourly Yacht',
    title: 'Ain Dubai 30-Minute Speed Jetski Adrenaline Splash',
    shortDescription: 'Fast, intense 30-minute high-speed blast around Bluewaters Island and Ain Dubai for thrill-seekers short on time.',
    fullOverview: 'Short on time but craving high octane adrenaline? Jump on a 2026 Yamaha WaveRunner for an intense 30-minute speed blast directly around the base of Ain Dubai wheel and JBR Beach.',
    location: 'Dubai Marina Yacht Club Pier 7',
    duration: '30 Minutes',
    meetingPoint: {
      name: 'Dubai Marina Yacht Club Pier 7',
      address: 'Pier 7, Dubai Marina Promenade, Dubai, UAE',
      lat: 25.0782,
      lng: 55.1412,
      landmark: 'Pier 7 Pontoon Dock',
      instructions: 'Quick 5-minute safety vest check-in.',
      googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=25.0782,55.1412'
    },
    heroImage: 'https://images.unsplash.com/photo-1533558701576-23c65e0272fb?w=900&auto=format&fit=crop&q=80',
    gallery: ['https://images.unsplash.com/photo-1544551763-46a013bb70d5?w=800&auto=format&fit=crop&q=80'],
    packages: [
      {
        id: 'pkg-speed-single',
        name: '30-Minute Solo Blast',
        pricing: { adult: 295, kid: 0, infant: 0 },
        b2bDiscountPercent: 15,
        minOccupancy: 1,
        maxOccupancy: 1,
        inclusions: ['30 minutes high-speed Yamaha rental', 'Fuel and life jacket included', 'Photo stop at Ain Dubai'],
        exclusions: []
      },
      {
        id: 'pkg-speed-double',
        name: '30-Minute Tandem Blast (2 Pax)',
        pricing: { adult: 380, kid: 0, infant: 0 },
        b2bDiscountPercent: 20,
        minOccupancy: 1,
        maxOccupancy: 2,
        inclusions: ['30 minutes tandem jet ski for driver & passenger', 'Life jackets for both', 'Instructor photo set'],
        exclusions: []
      }
    ],
    highlights: ['Quick and affordable jet ski thrill', 'Right next to Ain Dubai Ferris Wheel', 'No prior experience required'],
    itinerary: [
      { time: 'Minute 00', duration: '5 mins', title: 'Quick Check-in', description: 'Put on life vest and review controls.', locationName: 'Pier 7' },
      { time: 'Minute 05', duration: '20 mins', title: 'Ain Dubai Speed Loop', description: 'Carve turns under the wheel.', locationName: 'Ain Dubai' },
      { time: 'Minute 25', duration: '5 mins', title: 'Return Docking', description: 'Back to Pier 7 pontoon.', locationName: 'Pier 7' }
    ],
    whatToBring: ['Swimwear', 'Passport or Emirates ID'],
    cancellationPolicy: 'Free cancellation up to 24 hours prior to departure.',
    featured: false,
    active: true,
    rating: 4.7,
    reviewCount: 28
  }
];
