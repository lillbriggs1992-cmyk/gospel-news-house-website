import type {
  ArtistProfile,
  ChartEntry,
  LyricsEntry,
  NewsPost,
  NewsletterSubscriber,
  SiteSettings,
  SongTrack,
  SubmissionItem,
  VideoItem,
} from '../types.ts';

export interface PortalState {
  posts: NewsPost[];
  songs: SongTrack[];
  videos: VideoItem[];
  lyrics: LyricsEntry[];
  charts: ChartEntry[];
  artists: ArtistProfile[];
  submissions: SubmissionItem[];
  subscribers: NewsletterSubscriber[];
  settings: SiteSettings;
}

export const INITIAL_SETTINGS: SiteSettings = {
  siteName: 'Gospel News House',
  tagline: 'The Voice of Contemporary Gospel Music, Culture & Ministry',
  breakingEnabled: true,
  contactEmail: 'editorial@gospelnewshouse.com',
  socialInstagram: 'https://instagram.com',
  socialYoutube: 'https://youtube.com',
  socialX: 'https://x.com',
  heroBannerNote: 'Weekly Gospel Top 20 updated every Friday · Submit new singles for editorial review',
};

export const INITIAL_POSTS: NewsPost[] = [
  {
    id: 'post-1',
    slug: 'mercy-chinedu-sells-out-london-worship-arena-announces-live-album',
    title: 'Mercy Chinedu Sells Out 18,000-Capacity London Arena & Announces Live Worship Album',
    category: 'News',
    excerpt:
      'Following an unforgettable three-hour night of unbroken praise and Afrogospel anthems, the award-winning worship leader confirmed a 16-track live recording arrives next month.',
    content:
      'London witnessed a landmark evening for contemporary gospel music on Friday night as Mercy Chinedu led an eighteen-thousand-strong congregation through an electrifying three-hour worship gathering.\n\nBacked by a twenty-four-piece orchestra and a sixty-voice sanctuary choir, the night opened with acoustic hymns before swelling into brass-driven Afrogospel celebration. Attendees streamed in from across the United Kingdom, West Africa, and North America for what organizers called the fastest sellout in the venue’s sacred music history.\n\nSpeaking backstage to Gospel News House immediately after the benediction, Chinedu confirmed that the full evening was captured in high-definition audio and film. The resulting live album, titled Altar of Grace (Live in London), features guest ministrations from David Okafor, Grace Alabi, and Bethel Choir UK.\n\n"Every chorus we sang tonight came out of quiet morning prayer rooms," Chinedu shared. "Seeing thousands of voices lift one unified sound reminds us that worship crosses every border and generation."\n\nPre-saves open this Friday alongside the lead video single, while Gospel News House will host an exclusive track-by-track listening preview ahead of release day.',
    coverImage: '/src/assets/images/hero_gospel_worship_1796586508979.jpg',
    author: 'Toluwanimi Adeyemi',
    publishedAt: '2026-12-06T09:15:00.000Z',
    readTime: '4 min read',
    featuredHero: true,
    trending: true,
    breaking: true,
    likes: 482,
    views: 14890,
    comments: [
      {
        id: 'c-1',
        author: 'Chisom E.',
        body: 'Being in that auditorium felt unforgettable. Waiting eagerly for the live album drop.',
        createdAt: '2026-12-06T10:02:00.000Z',
      },
      {
        id: 'c-2',
        author: 'Pastor Daniel K.',
        body: 'The choir arrangement on the closing hymn blessed my whole family.',
        createdAt: '2026-12-06T10:45:00.000Z',
      },
    ],
  },
  {
    id: 'post-2',
    slug: 'inside-the-analog-studio-revival-shaping-2026-afrogospel',
    title: 'Inside the Analog Studio Revival Shaping 2026 Afrogospel Production',
    category: 'Interviews',
    excerpt:
      'Producers and acoustic session players across Lagos, Accra, and Atlanta explain why live percussion, warm tape consoles, and organic guitar are defining today’s gospel charts.',
    content:
      'Step inside Sound Sanctuary Studios on a Thursday afternoon and the first thing you notice is not a laptop screen—it is the hum of an analog mixing desk, a vintage upright piano, and acoustic guitars mic’d with warm ribbon capsules.\n\nOver the past eighteen months, a wave of gospel producers has deliberately stepped back from quantized, heavily synthesized templates in favor of live band chemistry. Songs charting across Gospel News House’s Top 20 increasingly showcase talking drums locked with bass guitars, natural room reverb, and unhurried choral harmonies.\n\n"Congregations can feel when musicians are actually breathing together in the same room," says veteran producer Emmanuel Cole. "When we record the choir around two stereo microphones and leave the subtle warmth intact, the track carries real spiritual weight."\n\nYounger Afrogospel acts have embraced the movement wholeheartedly, blending highlife guitar lines and contemporary R&B chord voicings with timeless hymnody. The result is a sound equally at home on Sunday morning playlists and global festival stages.',
    coverImage: '/src/assets/images/studio_recording_session_1796586509057.jpg',
    author: 'Miriam Osei',
    publishedAt: '2026-12-05T16:40:00.000Z',
    readTime: '5 min read',
    featuredHero: false,
    trending: true,
    breaking: false,
    likes: 318,
    views: 9420,
    comments: [],
  },
  {
    id: 'post-3',
    slug: 'praisefest-live-choir-summit-dates-announced-across-four-cities',
    title: 'PraiseFest Live Choir Summit Announces 2027 Tour Dates Across Four Major Cities',
    category: 'Events',
    excerpt:
      'The biennial choral gathering brings together 120 vocalists, music directors, and worship songwriters for workshops and arena praise nights.',
    content:
      'Organizers of the PraiseFest Live Choir Summit have unveiled a four-city schedule spanning Lagos, Nairobi, London, and Dallas, kicking off in early spring.\n\nEach stop pairs daytime music director intensives—covering vocal arrangement, live sound engineering, and congregational leadership—with an evening arena recording open to the public. Registration for church choirs opens next Monday through official partner ministries.',
    coverImage: '/src/assets/images/choir_live_ministration_1796586509691.jpg',
    author: 'Samuel Mensah',
    publishedAt: '2026-12-05T11:20:00.000Z',
    readTime: '3 min read',
    featuredHero: false,
    trending: true,
    breaking: true,
    likes: 264,
    views: 7810,
    comments: [],
  },
  {
    id: 'post-4',
    slug: 'album-review-caleb-owusu-quiet-altar-delivers-masterclass-in-restraint',
    title: 'Album Review: Caleb Owusu’s "Quiet Altar" Delivers a Masterclass in Worship Restraint',
    category: 'Reviews',
    excerpt:
      'Recorded primarily with grand piano and cello, the eight-track project trades stadium spectacle for deeply contemplative scripture-rooted songwriting.',
    content:
      'In an era where many worship records chase maximalist arena builds from track one, Caleb Owusu’s Quiet Altar slows the tempo down to a whisper. Anchored by resonant grand piano voicings and understated cello counterpoint, the project creates space for lyricism steeped in the Psalms.\n\nStandout cut "Morning Mercy" lingers for nearly seven minutes without ever feeling rushed, allowing Owusu’s warm baritone to carry each stanza with conviction. Quiet Altar earns a 9.2/10 editorial rating and stands among the finest devotional releases of the year.',
    coverImage: 'artwork:ivory-hymn',
    author: 'Hannah Boateng',
    publishedAt: '2026-12-04T14:00:00.000Z',
    readTime: '4 min read',
    featuredHero: false,
    trending: false,
    breaking: false,
    likes: 195,
    views: 5340,
    comments: [],
  },
  {
    id: 'post-5',
    slug: '10-emerging-afrogospel-voices-transforming-campus-fellowships',
    title: '10 Emerging Afrogospel Voices Transforming Campus Fellowships Worldwide',
    category: 'Lists',
    excerpt:
      'From acoustic bedroom recordings to viral Sunday choir covers, meet the new generation of Christian songwriters reshaping youth worship.',
    content:
      'Across university chapels and independent home studios, a fresh cohort of young gospel artists is writing praise music that speaks directly to campus life, resilience, and everyday faith.\n\nOur editorial desk compiled ten breakout voices whose recent singles have surged across youth fellowships, gospel radio, and GNH streaming charts this quarter.',
    coverImage: 'artwork:gold-vinyl',
    author: 'GNH Editorial Desk',
    publishedAt: '2026-12-03T10:30:00.000Z',
    readTime: '6 min read',
    featuredHero: false,
    trending: true,
    breaking: false,
    likes: 412,
    views: 11250,
    comments: [],
  },
  {
    id: 'post-6',
    slug: 'gnh-ministry-podcast-episode-42-stewardship-and-creative-calling',
    title: 'GNH Ministry Podcast Ep. 42: Stewardship, Burnout & Sustaining a Creative Calling',
    category: 'Podcasts',
    excerpt:
      'Touring worship leaders sit down for an honest roundtable on sabbath rhythms, songwriting integrity, and serving local congregations.',
    content:
      'In this week’s episode of the Gospel News House Podcast, three seasoned worship pastors unpack how artists can guard their spiritual well-being amid demanding travel schedules and social media pressure.\n\nListeners will come away with practical habits for weekly rest, team accountability, and keeping local church service at the center of public ministry.',
    coverImage: 'artwork:crimson-choir',
    author: 'Deborah Nwosu',
    publishedAt: '2026-12-02T08:00:00.000Z',
    readTime: '3 min read',
    featuredHero: false,
    trending: false,
    breaking: false,
    likes: 158,
    views: 4190,
    comments: [],
  },
];

export const INITIAL_SONGS: SongTrack[] = [
  {
    id: 'song-1',
    slug: 'golden-grace-mercy-chinedu',
    title: 'Golden Grace',
    artist: 'Mercy Chinedu',
    featuring: 'David Okafor',
    producer: 'Emmanuel Cole',
    genre: 'Afrogospel',
    album: 'Altar of Grace',
    duration: '4:12',
    coverImage: '/src/assets/images/album_afrogospel_cover_1796586509280.jpg',
    audioUrl: '',
    downloadable: true,
    releaseDate: '2026-12-05',
    description:
      'An uplifting Afrogospel anthem pairing radiant brass hooks and talking-drum grooves with soaring choral declarations of unmerited grace.',
    lyricsId: 'lyric-1',
    plays: 84210,
    likes: 1290,
    featured: true,
  },
  {
    id: 'song-2',
    slug: 'morning-mercy-caleb-owusu',
    title: 'Morning Mercy',
    artist: 'Caleb Owusu',
    featuring: '',
    producer: 'Caleb Owusu',
    genre: 'Worship',
    album: 'Quiet Altar',
    duration: '5:48',
    coverImage: '/src/assets/images/acoustic_hymn_cover_1796586509451.jpg',
    audioUrl: '',
    downloadable: true,
    releaseDate: '2026-12-04',
    description:
      'Intimate grand-piano worship ballad inspired by Lamentations 3, crafted for personal devotion and quiet sanctuary prayer.',
    lyricsId: 'lyric-2',
    plays: 61540,
    likes: 940,
    featured: true,
  },
  {
    id: 'song-3',
    slug: 'hallelujah-victory-song-grace-alabi',
    title: 'Hallelujah (Victory Song)',
    artist: 'Grace Alabi',
    featuring: 'Sanctuary Mass Choir',
    producer: 'Kofi Mensah',
    genre: 'Choir & Live',
    album: 'PraiseFest Live',
    duration: '6:05',
    coverImage: '/src/assets/images/choir_live_ministration_1796586509691.jpg',
    audioUrl: '',
    downloadable: true,
    releaseDate: '2026-12-02',
    description:
      'Live choir showcase capturing thunderous congregation harmonies and dynamic call-and-response praise.',
    lyricsId: 'lyric-3',
    plays: 53890,
    likes: 810,
    featured: false,
  },
  {
    id: 'song-4',
    slug: 'overflow-praise-zion-collective',
    title: 'Overflow Praise',
    artist: 'Zion Collective',
    featuring: 'Joy Adeola',
    producer: 'Tunde Keys',
    genre: 'Praise',
    album: 'New Wine EP',
    duration: '3:54',
    coverImage: 'artwork:gold-vinyl',
    audioUrl: '',
    downloadable: true,
    releaseDate: '2026-11-30',
    description:
      'High-energy Sunday thanksgiving groove driven by bright electric basslines, horns, and celebratory praise chants.',
    lyricsId: 'lyric-4',
    plays: 47200,
    likes: 695,
    featured: false,
  },
  {
    id: 'song-5',
    slug: 'anchor-of-my-soul-esther-okafor',
    title: 'Anchor of My Soul',
    artist: 'Esther Okafor',
    featuring: '',
    producer: 'Samuel Mensah',
    genre: 'Contemporary',
    album: 'Still Waters',
    duration: '4:28',
    coverImage: 'artwork:obsidian-wave',
    audioUrl: '',
    downloadable: false,
    releaseDate: '2026-11-28',
    description:
      'Soulful contemporary Christian ballad blending acoustic fingerstyle guitar with rich vocal harmonies.',
    lyricsId: '',
    plays: 38910,
    likes: 512,
    featured: false,
  },
  {
    id: 'song-6',
    slug: 'holy-is-the-lord-hymn-reimagined-emmanuel-cole',
    title: 'Holy Is the Lord (Hymn Reimagined)',
    artist: 'Emmanuel Cole',
    featuring: 'Caleb Owusu',
    producer: 'Emmanuel Cole',
    genre: 'Hymns',
    album: 'Heritage Hymns Vol. 2',
    duration: '4:52',
    coverImage: 'artwork:ivory-hymn',
    audioUrl: '',
    downloadable: true,
    releaseDate: '2026-11-24',
    description:
      'A reverent acoustic reimagining of the timeless sanctuary hymn recorded live on vintage analog tape.',
    lyricsId: '',
    plays: 31450,
    likes: 430,
    featured: false,
  },
];

export const INITIAL_VIDEOS: VideoItem[] = [
  {
    id: 'vid-1',
    slug: 'mercy-chinedu-golden-grace-live-london-video',
    title: 'Mercy Chinedu — Golden Grace (Live in London Official Video)',
    artist: 'Mercy Chinedu ft. David Okafor',
    category: 'Live Ministration',
    thumbnail: '/src/assets/images/hero_gospel_worship_1796586508979.jpg',
    videoUrl: 'gnh-session:golden-grace',
    duration: '5:18',
    publishedAt: '2026-12-06T08:00:00.000Z',
    description:
      'Recorded live before 18,000 worshippers in London, featuring the full Sanctuary Choir and brass section.',
    views: 128400,
    featured: true,
  },
  {
    id: 'vid-2',
    slug: 'praisefest-sanctuary-choir-hallelujah-victory-song',
    title: 'Grace Alabi & Sanctuary Mass Choir — Hallelujah (Victory Song)',
    artist: 'Grace Alabi',
    category: 'Official Video',
    thumbnail: '/src/assets/images/choir_live_ministration_1796586509691.jpg',
    videoUrl: 'gnh-session:hallelujah-victory',
    duration: '6:10',
    publishedAt: '2026-12-04T15:30:00.000Z',
    description:
      'Vibrant multi-camera theater performance from PraiseFest Live capturing unforgettable choral precision.',
    views: 89200,
    featured: true,
  },
  {
    id: 'vid-3',
    slug: 'studio-sessions-building-the-afrogospel-sound',
    title: 'GNH Studio Sessions: Building the Analog Afrogospel Sound',
    artist: 'Emmanuel Cole & Miriam Osei',
    category: 'Interview',
    thumbnail: '/src/assets/images/studio_recording_session_1796586509057.jpg',
    videoUrl: 'gnh-session:analog-studio',
    duration: '12:44',
    publishedAt: '2026-12-02T12:00:00.000Z',
    description:
      'Inside the mixing room with producer Emmanuel Cole breaking down live rhythm arrangements and choir mic placement.',
    views: 44100,
    featured: false,
  },
  {
    id: 'vid-4',
    slug: 'caleb-owusu-morning-mercy-acoustic-lyric-film',
    title: 'Caleb Owusu — Morning Mercy (Acoustic Piano Lyric Film)',
    artist: 'Caleb Owusu',
    category: 'Lyric Video',
    thumbnail: '/src/assets/images/acoustic_hymn_cover_1796586509451.jpg',
    videoUrl: 'gnh-session:morning-mercy',
    duration: '5:50',
    publishedAt: '2026-11-29T09:00:00.000Z',
    description:
      'Minimalist golden-hour piano performance with synchronized congregational lyrics.',
    views: 36750,
    featured: false,
  },
];

export const INITIAL_LYRICS: LyricsEntry[] = [
  {
    id: 'lyric-1',
    slug: 'golden-grace-lyrics-mercy-chinedu',
    songTitle: 'Golden Grace',
    artist: 'Mercy Chinedu ft. David Okafor',
    album: 'Altar of Grace',
    producer: 'Emmanuel Cole',
    releaseYear: '2026',
    songId: 'song-1',
    views: 24910,
    verified: true,
    content: `[Verse 1 - Mercy Chinedu]
When the night grew heavy and the road seemed long
You placed inside my spirit an eternal song
Not by strength of human hands, not by earthly fame
Every step I walk today is anchored in Your name

[Chorus]
Golden grace, falling like the morning rain
Lifting every valley, washing every stain
From the rising of the sun until the shadows flee
Your unfailing mercy is enough for me

[Verse 2 - David Okafor]
Doors no man could open swung before my eyes
Turning weary mourning into songs of praise
Every promise spoken stands forever true
All my days and melodies belong to You

[Bridge]
Hallelujah, we lift our hands in wonder
Faithful through every storm and thunder
Generation to generation sings Your praise
We stand amazed in Your golden grace

[Outro]
Enough for me, Your grace is enough for me
Forever singing of Your faithfulness`,
  },
  {
    id: 'lyric-2',
    slug: 'morning-mercy-lyrics-caleb-owusu',
    songTitle: 'Morning Mercy',
    artist: 'Caleb Owusu',
    album: 'Quiet Altar',
    producer: 'Caleb Owusu',
    releaseYear: '2026',
    songId: 'song-2',
    views: 18340,
    verified: true,
    content: `[Verse 1]
Before the city wakes, before the noise begins
I lay my worries down where quiet worship wins
Your compassion never fails, new with every dawn
Strength for every breath until the night is gone

[Chorus]
Great is Your faithfulness, steady and sure
Mercy upon mercy, tender and pure
I will wait upon the Lord, my soul is at rest
In the shelter of Your wings forever blessed

[Bridge]
You are my portion, my heart cries out
Even in the silence, You remove all doubt
Fresh oil for today, fresh peace for the way
Morning mercy meets me as I pray`,
  },
  {
    id: 'lyric-3',
    slug: 'hallelujah-victory-song-lyrics-grace-alabi',
    songTitle: 'Hallelujah (Victory Song)',
    artist: 'Grace Alabi',
    album: 'PraiseFest Live',
    producer: 'Kofi Mensah',
    releaseYear: '2026',
    songId: 'song-3',
    views: 15220,
    verified: true,
    content: `[Intro Choir]
Lift the banner high, let the nations sing
Glory to the Lamb, our victorious King!

[Chorus]
Hallelujah, the battle is already won
Hallelujah, the darkness bows before the Son
Every chain is broken, every heart made free
We shout the victory song for all the world to see

[Vamp]
He reigns, He reigns in majesty
Forever crowned in victory!`,
  },
  {
    id: 'lyric-4',
    slug: 'overflow-praise-lyrics-zion-collective',
    songTitle: 'Overflow Praise',
    artist: 'Zion Collective ft. Joy Adeola',
    album: 'New Wine EP',
    producer: 'Tunde Keys',
    releaseYear: '2026',
    songId: 'song-4',
    views: 11890,
    verified: true,
    content: `[Verse 1]
Count every blessing, see what the Lord has done
Joy like a river that can never be outrun
Hands in the air, dancing in the sanctuary light
Turning every shadow into testimonies bright

[Chorus]
Overflow, overflow, let the praise overflow
From Lagos to London let the whole earth know
Goodness and mercy chasing after us today
Nothing can stop the grateful song we play`,
  },
];

export const INITIAL_CHARTS: ChartEntry[] = [
  {
    id: 'chart-1',
    rank: 1,
    previousRank: 2,
    movement: 'up',
    weeksOnChart: 6,
    peakRank: 1,
    songId: 'song-1',
    title: 'Golden Grace',
    artist: 'Mercy Chinedu ft. David Okafor',
    coverImage: '/src/assets/images/album_afrogospel_cover_1796586509280.jpg',
    streamsLabel: '84.2K',
    audioUrl: '',
  },
  {
    id: 'chart-2',
    rank: 2,
    previousRank: 1,
    movement: 'down',
    weeksOnChart: 9,
    peakRank: 1,
    songId: 'song-2',
    title: 'Morning Mercy',
    artist: 'Caleb Owusu',
    coverImage: '/src/assets/images/acoustic_hymn_cover_1796586509451.jpg',
    streamsLabel: '61.5K',
    audioUrl: '',
  },
  {
    id: 'chart-3',
    rank: 3,
    previousRank: null,
    movement: 'new',
    weeksOnChart: 1,
    peakRank: 3,
    songId: 'song-3',
    title: 'Hallelujah (Victory Song)',
    artist: 'Grace Alabi',
    coverImage: '/src/assets/images/choir_live_ministration_1796586509691.jpg',
    streamsLabel: '53.8K',
    audioUrl: '',
  },
  {
    id: 'chart-4',
    rank: 4,
    previousRank: 4,
    movement: 'same',
    weeksOnChart: 5,
    peakRank: 3,
    songId: 'song-4',
    title: 'Overflow Praise',
    artist: 'Zion Collective ft. Joy Adeola',
    coverImage: 'artwork:gold-vinyl',
    streamsLabel: '47.2K',
    audioUrl: '',
  },
  {
    id: 'chart-5',
    rank: 5,
    previousRank: 7,
    movement: 'up',
    weeksOnChart: 4,
    peakRank: 5,
    songId: 'song-5',
    title: 'Anchor of My Soul',
    artist: 'Esther Okafor',
    coverImage: 'artwork:obsidian-wave',
    streamsLabel: '38.9K',
    audioUrl: '',
  },
  {
    id: 'chart-6',
    rank: 6,
    previousRank: 5,
    movement: 'down',
    weeksOnChart: 7,
    peakRank: 4,
    songId: 'song-6',
    title: 'Holy Is the Lord (Hymn Reimagined)',
    artist: 'Emmanuel Cole',
    coverImage: 'artwork:ivory-hymn',
    streamsLabel: '31.4K',
    audioUrl: '',
  },
  {
    id: 'chart-7',
    rank: 7,
    previousRank: 9,
    movement: 'up',
    weeksOnChart: 3,
    peakRank: 7,
    songId: 'song-1',
    title: 'Covenant Keeper',
    artist: 'David Okafor',
    coverImage: 'artwork:crimson-choir',
    streamsLabel: '28.1K',
    audioUrl: '',
  },
  {
    id: 'chart-8',
    rank: 8,
    previousRank: null,
    movement: 'new',
    weeksOnChart: 1,
    peakRank: 8,
    songId: 'song-2',
    title: 'Rivers of Living Water',
    artist: 'Joy Adeola',
    coverImage: 'artwork:gold-vinyl',
    streamsLabel: '24.6K',
    audioUrl: '',
  },
  {
    id: 'chart-9',
    rank: 9,
    previousRank: 8,
    movement: 'down',
    weeksOnChart: 11,
    peakRank: 2,
    songId: 'song-4',
    title: 'Banner of Peace',
    artist: 'Bethel Choir UK',
    coverImage: 'artwork:obsidian-wave',
    streamsLabel: '21.9K',
    audioUrl: '',
  },
  {
    id: 'chart-10',
    rank: 10,
    previousRank: 10,
    movement: 'same',
    weeksOnChart: 4,
    peakRank: 9,
    songId: 'song-5',
    title: 'Light in the Valley',
    artist: 'Samuel Mensah',
    coverImage: 'artwork:ivory-hymn',
    streamsLabel: '19.3K',
    audioUrl: '',
  },
];

export const INITIAL_ARTISTS: ArtistProfile[] = [
  {
    id: 'art-1',
    slug: 'mercy-chinedu',
    name: 'Mercy Chinedu',
    letter: 'M',
    location: 'Lagos & London',
    genres: ['Afrogospel', 'Worship'],
    bio: 'Award-winning worship leader and songwriter celebrated for bridging high-energy Afrogospel praise with deeply reverent arena worship.',
    imageUrl: '/src/assets/images/hero_gospel_worship_1796586508979.jpg',
    verified: true,
    monthlyListeners: '1.4M',
    socials: { instagram: 'https://instagram.com', youtube: 'https://youtube.com', spotify: 'https://open.spotify.com' },
  },
  {
    id: 'art-2',
    slug: 'caleb-owusu',
    name: 'Caleb Owusu',
    letter: 'C',
    location: 'Accra, Ghana',
    genres: ['Worship', 'Hymns'],
    bio: 'Pianist, composer, and devotion-focused worship minister known for stripped-back piano arrangements and Psalm-inspired lyricism.',
    imageUrl: '/src/assets/images/acoustic_hymn_cover_1796586509451.jpg',
    verified: true,
    monthlyListeners: '620K',
    socials: { instagram: 'https://instagram.com', youtube: 'https://youtube.com' },
  },
  {
    id: 'art-3',
    slug: 'grace-alabi',
    name: 'Grace Alabi',
    letter: 'G',
    location: 'Abuja, Nigeria',
    genres: ['Choir & Live', 'Praise'],
    bio: 'Dynamic choral director and lead vocalist spearheading large-ensemble praise recordings across Africa and Europe.',
    imageUrl: '/src/assets/images/choir_live_ministration_1796586509691.jpg',
    verified: true,
    monthlyListeners: '810K',
    socials: { youtube: 'https://youtube.com', spotify: 'https://open.spotify.com' },
  },
  {
    id: 'art-4',
    slug: 'emmanuel-cole',
    name: 'Emmanuel Cole',
    letter: 'E',
    location: 'Atlanta, GA',
    genres: ['Hymns', 'Contemporary'],
    bio: 'Analog record producer, multi-instrumentalist, and arranger championing live band instrumentation in modern gospel.',
    imageUrl: '/src/assets/images/studio_recording_session_1796586509057.jpg',
    verified: true,
    monthlyListeners: '440K',
    socials: { instagram: 'https://instagram.com' },
  },
  {
    id: 'art-5',
    slug: 'david-okafor',
    name: 'David Okafor',
    letter: 'D',
    location: 'Lagos, Nigeria',
    genres: ['Afrogospel', 'Praise'],
    bio: 'Singer-songwriter blending horn-driven praise anthems with vibrant contemporary Afro-fusion rhythms.',
    imageUrl: 'artwork:crimson-choir',
    verified: true,
    monthlyListeners: '530K',
    socials: { instagram: 'https://instagram.com', youtube: 'https://youtube.com' },
  },
  {
    id: 'art-6',
    slug: 'zion-collective',
    name: 'Zion Collective',
    letter: 'Z',
    location: 'London, UK',
    genres: ['Praise', 'Contemporary'],
    bio: 'Collaborative gospel band of vocalists, horn players, and session musicians delivering joyful Sunday anthems.',
    imageUrl: 'artwork:gold-vinyl',
    verified: true,
    monthlyListeners: '390K',
    socials: { spotify: 'https://open.spotify.com' },
  },
];

export const INITIAL_SUBMISSIONS: SubmissionItem[] = [
  {
    id: 'sub-1',
    type: 'song',
    artistName: 'Abigail Mensah',
    email: 'abigail@example.com',
    title: 'Faithful Forever',
    genreOrCategory: 'Worship',
    mediaUrl: '',
    coverUrl: '',
    notes: 'New single recorded live at Accra Youth Worship Night. Seeking editorial feature and chart review.',
    status: 'pending',
    submittedAt: '2026-12-06T07:30:00.000Z',
  },
];

export const INITIAL_STATE: PortalState = {
  posts: INITIAL_POSTS,
  songs: INITIAL_SONGS,
  videos: INITIAL_VIDEOS,
  lyrics: INITIAL_LYRICS,
  charts: INITIAL_CHARTS,
  artists: INITIAL_ARTISTS,
  submissions: INITIAL_SUBMISSIONS,
  subscribers: [],
  settings: INITIAL_SETTINGS,
};
