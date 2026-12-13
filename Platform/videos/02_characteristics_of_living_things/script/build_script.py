"""Writes script/Glosses.json and script/Lesson.json of video 2 (kept as the record of how they were made)."""
import json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parents[3]                # Platform
VID = ROOT / "videos/02_characteristics_of_living_things"
lex = json.loads((ROOT / "library/signs/Dictionary.json").read_text())
lib = json.loads((ROOT / "library/signs/Sources.json").read_text())
rules = json.loads((ROOT / "library/signs/Rules.json").read_text())

# new signs: gloss -> (dictionary title, category, status, note)
NEW = {
 "ALIVE": ("alive", "adjectives", "FOUND", "Used for 'living' in 'living things'."),
 "VERTEBRATE": ("vertebrate", "science", "FOUND", ""),
 "INVERTEBRATE": ("invertebrate", "science", "FOUND", ""),
 "ELEPHANT": ("elephant", "mammals", "FOUND", ""), "PARROT": ("parrot", "birds", "FOUND", ""),
 "FROG": ("frog", "insects-spiders-reptiles", "FOUND", ""), "SKELETON": ("Skeleton", "body-anatomy", "FOUND", ""),
 "BONE": ("bone", "body-anatomy", "FOUND", ""), "BODY": ("Body", "body-anatomy", "FOUND", ""),
 "INSIDE": ("inside", "prepositions", "FOUND", ""), "EXAMPLE": ("example", "nouns-general", "FOUND", "Used for 'like' (for example)."),
 "FISH": ("fish", "marine-life", "FOUND", ""), "ANT": ("ant", "insects-spiders-reptiles", "FOUND", ""),
 "SNAIL": ("snail", "marine-life", "FOUND", ""), "MAMMAL": ("mammals", "mammals", "FOUND", ""),
 "DOG": ("dog", "mammals", "FOUND", ""), "BIRD": ("bird", "birds", "FOUND", ""),
 "REPTILE": ("reptile", "insects-spiders-reptiles", "FOUND", ""), "LIZARD": ("Lizard", "insects-spiders-reptiles", "FOUND", ""),
 "SHARK": ("shark", "marine-life", "FOUND", ""), "AMPHIBIAN": ("amphibians", "science", "FOUND", ""),
 "CRAB": ("crab", "marine-life", "FOUND", ""), "OCTOPUS": ("octopus", "marine-life", "FOUND", ""),
 "EARTHWORM": ("earthworm", "insects-spiders-reptiles", "FOUND", ""), "JELLYFISH": ("jelly fish", "marine-life", "FOUND", ""),
 "BEAR": ("bear", "mammals", "FOUND", ""), "EAGLE": ("Eagle", "birds", "FOUND", ""), "BEE": ("bee", "insects-spiders-reptiles", "FOUND", ""),
 "HONEY": ("honey", "food-general", "FOUND", ""), "MAKE": ("make", "verbs", "FOUND", ""),
 "NATURE": ("nature", "nouns-general", "FOUND", ""), "HOUSE": ("House", "around-the-house", "SUBSTITUTE", "House used for 'home' (of animals)."),
 "CARE": ("Care", "verbs", "FOUND", "Take care of."), "TREE": ("tree", "flowers-plants-trees", "FOUND", ""),
 "WATER": ("water", "drinks", "SUBSTITUTE", "Water (drink) used for the sea. No sea entry."),
 "CLEAN": ("tidy", "adjectives", "SUBSTITUTE", "Tidy used for clean. No clean entry."),
 "PLANT": ("grow (plant)", "verbs", "SUBSTITUTE", "No noun entry for plant; the sign for a plant growing is used. Confirm."),
 "GROW": ("grow", "verbs", "FOUND", ""), "FLOWER": ("flower", "flowers-plants-trees", "FOUND", ""),
 "TODAY": ("today", "calendar-time", "FOUND", ""), "BEAUTIFUL": ("beautiful", "adjectives", "FOUND", ""),
 "FRUIT": ("fruit", "fruits", "FOUND", ""), "SEED": ("seed", "flowers-plants-trees", "FOUND", ""),
 "TINY": ("tiny", "adjectives", "SUBSTITUTE", "Tiny used for small. No small entry."),
 "GARDEN": ("Garden", "around-the-house", "FOUND", ""),
 "HIBISCUS": ("china rose", "flowers-plants-trees", "FOUND", "China rose is the hibiscus (gurhal)."),
 "ROSE": ("rose", "flowers-plants-trees", "FOUND", ""), "SUNFLOWER": ("sunflower", "flowers-plants-trees", "FOUND", ""),
 "MANGO": ("mango", "fruits", "FOUND", ""), "PAPAYA": ("papaya", "fruits", "FOUND", ""),
 "LEAF": ("leaf", "flowers-plants-trees", "FOUND", ""), "DOWN": ("Down", "adverbs", "SUBSTITUTE", "Down used for 'under' (the leaves)."),
 "CONIFER": ("conifer", "flowers-plants-trees", "FOUND", "Used for the pine tree."),
 "CONE": ("cone", "nouns-general", "SUBSTITUTE", "The entry may mean the shape (cone); a pine cone is meant. Confirm."),
 "OXYGEN": ("oxygen", "science", "FOUND", ""), "GIVE": ("give", "verbs", "FOUND", ""),
 "BREATHE": ("breathe", "verbs", "FOUND", ""), "ROOT": ("root", "flowers-plants-trees", "FOUND", ""),
 "STEM": ("stem", "flowers-plants-trees", "FOUND", ""), "EAT": ("Eat", "verbs", "FOUND", ""),
 "STAY": ("stay", "verbs", "FOUND", ""),
 "MEET": ("meet", "verbs", "FOUND", ""), "LOVE": ("love", "verbs", "FOUND", ""),
 "STRANGE": ("strange", "adjectives", "FOUND", ""), "AGAIN": ("again", "calendar-time", "FOUND", ""),
 "FORGET": ("forget", "verbs", "FOUND", ""), "GOODBYE": ("goodbye", "sentences", "FOUND", ""),
 "EASY": ("easy", "adjectives", "FOUND", ""), "LIFE-CYCLE": ("life cycle", "science", "FOUND", ""),
 "START": ("Start", "verbs", "FOUND", ""), "HARD": ("hard", "adjectives", "FOUND", "Used for the hard cover of a seed."),
 "BABY": ("baby", "family-marriage", "SUBSTITUTE", "Baby (child) used for the baby plant inside a seed (embryo). Confirm."),
 "FIRST": ("first", "numbers", "FOUND", ""), "YOUNG": ("young", "adjectives", "FOUND", ""),
 "MALE": ("male", "adjectives", "FOUND", ""), "FEMALE": ("female", "adjectives", "FOUND", ""),
 "JOIN": ("join", "verbs", "FOUND", ""), "MOST": ("most", "pronouns", "FOUND", ""),
 "FINALLY": ("Finally", "adverbs", "FOUND", "Used for 'final stage'. The entry 'last' means previous."),
}

A, P = "Part 1: Animals", "Part 2: Plants"
# id, part, [start, end] in source/Source.mp4 (where the sentence is said), English, Urdu, gloss line, notes
SENT = [
 ("A01", A, [32.1, 42.4], "Animals are in two big groups: vertebrates and invertebrates.",
  "جانوروں کے دو بڑے گروہ ہیں: ریڑھ دار اور بے ریڑھ۔", "FS:ANIMAL CATEGORY TWO | VERTEBRATE | INVERTEBRATE", ""),
 ("A02", A, [44.2, 60.6], "Vertebrates, like the elephant, the parrot and the frog, have a skeleton inside. They have bones.",
  "ریڑھ دار جانوروں، جیسے ہاتھی، طوطا اور مینڈک، کے جسم کے اندر ڈھانچہ ہوتا ہے۔ ان کی ہڈیاں ہوتی ہیں۔",
  "VERTEBRATE | EXAMPLE ELEPHANT PARROT FROG | BODY INSIDE SKELETON | BONE", ""),
 ("A03", A, [61.6, 77.9], "Look! This is the skeleton of an elephant, a frog and a fish.",
  "دیکھیں! یہ ہاتھی، مینڈک اور مچھلی کا ڈھانچہ ہے۔", "LOOK | ELEPHANT SKELETON | FROG SKELETON | FISH SKELETON", ""),
 ("A04", A, [78.4, 95.6], "Invertebrates have no bones. There is no skeleton inside them, like the ant and the snail.",
  "بے ریڑھ جانوروں کی ہڈیاں نہیں ہوتیں۔ ان کے اندر ڈھانچہ نہیں ہوتا، جیسے چیونٹی اور گھونگا۔",
  "INVERTEBRATE | BONE NOT | BODY INSIDE SKELETON NOT | EXAMPLE ANT SNAIL", "Head shake on both NOTs."),
 ("A05", A, [96.2, 119.8], "Vertebrates are in five groups. Mammals, like the dog. Birds, like the parrot. Reptiles, like the lizard.",
  "ریڑھ دار جانوروں کے پانچ گروہ ہیں۔ ممالیہ، جیسے کتا۔ پرندے، جیسے طوطا۔ رینگنے والے جانور، جیسے چھپکلی۔",
  "VERTEBRATE CATEGORY FIVE | MAMMAL EXAMPLE DOG | BIRD EXAMPLE PARROT | REPTILE EXAMPLE LIZARD", "The video shows a gecko, a kind of lizard."),
 ("A06", A, [120.0, 131.6], "Fish, like the shark. Amphibians, like the frog.",
  "مچھلیاں، جیسے شارک۔ جل تھلیے، جیسے مینڈک۔", "FISH EXAMPLE SHARK | AMPHIBIAN EXAMPLE FROG", ""),
 ("A07", A, [132.8, 152.6], "Remember: there are five groups of vertebrates. Mammals, birds, reptiles, fish and amphibians.",
  "یاد رکھیں: ریڑھ دار جانوروں کے پانچ گروہ ہیں۔ ممالیہ، پرندے، رینگنے والے جانور، مچھلیاں اور جل تھلیے۔",
  "REMEMBER | VERTEBRATE CATEGORY FIVE | MAMMAL BIRD REPTILE FISH AMPHIBIAN", ""),
 ("A08", A, [153.0, 177.9], "Invertebrates are of many different kinds, like the crab, the octopus and the worm.",
  "بے ریڑھ جانور کئی طرح کے ہیں، جیسے کیکڑا، آکٹوپس اور کیچوا۔",
  "INVERTEBRATE CATEGORY DIFFERENT | EXAMPLE CRAB OCTOPUS EARTHWORM",
  "The narration names the groups (arthropods, molluscs, annelids); the lesson keeps only the animals."),
 ("A09", A, [189.6, 195.7], "The jellyfish is an invertebrate too.", "جیلی فش بھی بے ریڑھ جانور ہے۔", "JELLYFISH | INVERTEBRATE SAME", ""),
 ("A10", A, [221.5, 244.8], "Let us check. Is the bear a vertebrate? Yes! The bear has bones. It is a mammal.",
  "آئیں جانچیں۔ کیا ریچھ ریڑھ دار ہے؟ جی ہاں! ریچھ کی ہڈیاں ہوتی ہیں۔ یہ ممالیہ ہے۔",
  "CHECK | BEAR VERTEBRATE | YES | BEAR BONE | MAMMAL", "Raised eyebrows on BEAR VERTEBRATE (question)."),
 ("A11", A, [246.7, 259.0], "The slug is like a snail with no shell. It is an invertebrate. It has no bones.",
  "سلگ بغیر خول کے گھونگے جیسا ہے۔ یہ بے ریڑھ جانور ہے۔ اس کی ہڈیاں نہیں ہوتیں۔",
  "FS:SLUG | SNAIL SAME | INVERTEBRATE | BONE NOT", "No slug entry: fingerspelled once."),
 ("A12", A, [259.2, 268.3], "The eagle has bones. It is a bird, so it is a vertebrate.",
  "عقاب کی ہڈیاں ہوتی ہیں۔ یہ پرندہ ہے، اس لیے ریڑھ دار ہے۔", "EAGLE BONE | BIRD | SO VERTEBRATE", ""),
 ("A13", A, [268.5, 296.0], "Bees have no bones. They are invertebrates, and they make honey.",
  "شہد کی مکھیوں کی ہڈیاں نہیں ہوتیں۔ یہ بے ریڑھ جانور ہیں اور شہد بناتی ہیں۔", "BEE BONE NOT | INVERTEBRATE | HONEY MAKE", ""),
 ("A14", A, [372.8, 399.1], "We must take care of nature, the home of all animals. Let us keep the forests and the seas clean.",
  "ہمیں فطرت کا خیال رکھنا چاہیے، جو سب جانوروں کا گھر ہے۔ آئیں جنگلوں اور سمندروں کو صاف رکھیں۔",
  "NATURE | ALL FS:ANIMAL HOUSE | WE CARE MUST | TREE WATER CLEAN", "No forest or sea entry: TREE and WATER."),
 ("P01", P, [413.5, 426.4], "Today we learn about flowering and non-flowering plants. Flowers are beautiful.",
  "آج ہم پھول دار اور بغیر پھول کے پودوں کے بارے میں سیکھیں گے۔ پھول خوبصورت ہوتے ہیں۔",
  "TODAY WE LEARN | PLANT FLOWER | PLANT FLOWER NOT | FLOWER BEAUTIFUL", ""),
 ("P02", P, [426.4, 432.4], "These are the fruits of flowering plants. Small seeds are inside the fruits.",
  "یہ پھول دار پودوں کے پھل ہیں۔ پھلوں کے اندر چھوٹے بیج ہوتے ہیں۔", "THIS FRUIT | FLOWER PLANT | FRUIT INSIDE SEED TINY", ""),
 ("P03", P, [432.4, 443.5], "Flowering plants make flowers. From the flowers, new plants can grow.",
  "پھول دار پودے پھول بناتے ہیں۔ پھولوں سے نئے پودے اگ سکتے ہیں۔", "FLOWER PLANT | FLOWER MAKE | NEW PLANT GROW",
  "The narration's 'vascular plant' and 'angiosperms' are left out."),
 ("P04", P, [450.7, 474.0], "Look at this garden: the hibiscus, the rose, the sunflower, the mango tree and the papaya. They are flowering plants.",
  "اس باغ کو دیکھیں: گڑہل، گلاب، سورج مکھی، آم کا درخت اور پپیتا۔ یہ سب پھول دار پودے ہیں۔",
  "GARDEN LOOK | HIBISCUS ROSE SUNFLOWER | MANGO TREE PAPAYA | ALL FLOWER PLANT", ""),
 ("P05", P, [540.9, 554.9], "The fern has no flowers. Plants with no flowers are called non-flowering plants.",
  "فرن کے پھول نہیں ہوتے۔ جن پودوں کے پھول نہیں ہوتے انہیں بغیر پھول کے پودے کہتے ہیں۔",
  "FS:FERN FLOWER NOT | PLANT FLOWER NOT | NAME THIS", "No fern entry: fingerspelled."),
 ("P06", P, [554.9, 570.8], "Under the fern's leaves are little bags of spores. New plants grow from the spores.",
  "فرن کے پتوں کے نیچے سپورز کی چھوٹی تھیلیاں ہوتی ہیں۔ سپورز سے نئے پودے اگتے ہیں۔",
  "LEAF DOWN | FS:SPORE TINY | NEW PLANT GROW", "No spore entry: fingerspelled."),
 ("P07", P, [570.8, 587.2], "Non-flowering plants are of two kinds. Mosses and ferns use spores. Pine trees use seeds.",
  "بغیر پھول کے پودوں کی دو قسمیں ہیں۔ کائی اور فرن سپورز سے اگتے ہیں۔ چیڑ کے درخت بیجوں سے۔",
  "PLANT FLOWER NOT | CATEGORY TWO | FS:MOSS FERN SPORE | CONIFER TREE SEED", "FERN and SPORE fingerspelled; MOSS fingerspelled once."),
 ("P08", P, [627.2, 644.6], "Pine trees make their seeds in cones. New plants grow from the seeds.",
  "چیڑ کے درخت اپنے بیج کونز میں بناتے ہیں۔ بیجوں سے نئے پودے اگتے ہیں۔",
  "CONIFER TREE | CONE INSIDE SEED | SEED NEW PLANT GROW", ""),
 ("P09", P, [644.6, 657.9], "Plants give us oxygen to breathe. We should take care of plants.",
  "پودے ہمیں سانس لینے کے لیے آکسیجن دیتے ہیں۔ ہمیں پودوں کا خیال رکھنا چاہیے۔",
  "PLANT OXYGEN GIVE | WE BREATHE | PLANT CARE MUST", ""),
]

G = "Part 1: Animals"
# added after the first review: every stretch where the narrator speaks is signed (names too hard to sign are
# shown in the captions only)
EXTRA = [
 ("G01", G, [6.4, 14.2], "Hello, friends! Today we meet a group of living things that I really love.",
  "ہیلو دوستو! آج ہم جانداروں کے ایک گروہ سے ملیں گے جو مجھے بہت پسند ہے۔", "HELLO | TODAY ALIVE CATEGORY MEET | LOVE", ""),
 ("G02", G, [17.2, 21.9], "Today we get to know the animal kingdom.", "آج ہم جانوروں کی دنیا کو جانیں گے۔",
  "TODAY WE FS:ANIMAL KNOW", ""),
 ("A08b", A, [178.3, 188.6], "Echinoderms, like this spiky sea urchin, and sponges.",
  "ایکائنوڈرمز، جیسے یہ کانٹے دار سمندری خارپشت، اور اسفنج۔", "EXAMPLE THIS FS:URCHIN | FS:SPONGE",
  "No sea urchin or (animal) sponge entry: fingerspelled. The group name is in the caption only."),
 ("A09b", A, [195.9, 198.6], "They really have strange names!", "ان کے نام واقعی عجیب ہیں!", "NAME STRANGE", ""),
 ("A09c", A, [201.4, 214.8], "Arthropods, molluscs, annelids, echinoderms, sponges and cnidarians: the six groups of invertebrates. They are very interesting!",
  "آرتھروپوڈز، مولسکس، اینیلڈز، ایکائنوڈرمز، اسفنج اور نائڈیرینز: بے ریڑھ جانوروں کے چھ گروہ۔ یہ بہت دلچسپ ہیں!",
  "INVERTEBRATE CATEGORY SIX | INTERESTING", "The six names are in the caption only."),
 ("R01", A, [297.7, 305.2], "Now we know more about the animal kingdom, and about vertebrates and invertebrates.",
  "اب ہم جانوروں کی دنیا، اور ریڑھ دار اور بے ریڑھ جانوروں کے بارے میں زیادہ جانتے ہیں۔",
  "NOW WE KNOW | FS:ANIMAL | VERTEBRATE INVERTEBRATE", ""),
 ("R02", A, [307.2, 312.6], "Let us look at it again, so we do not forget. Let us review!",
  "آئیں اسے دوبارہ دیکھیں تاکہ ہم بھول نہ جائیں۔ آئیں دہرائیں!", "AGAIN LOOK | FORGET NOT", ""),
 ("R03", A, [315.6, 324.3], "The animal kingdom has two main groups: vertebrates and invertebrates.",
  "جانوروں کی دنیا کے دو بڑے گروہ ہیں: ریڑھ دار اور بے ریڑھ۔", "FS:ANIMAL CATEGORY TWO | VERTEBRATE | INVERTEBRATE", ""),
 ("R04", A, [324.8, 344.6], "Vertebrates have bones, a skeleton inside. They are in five groups: mammals, birds, reptiles, fish and amphibians.",
  "ریڑھ دار جانوروں کی ہڈیاں، یعنی اندر ڈھانچہ ہوتا ہے۔ ان کے پانچ گروہ ہیں: ممالیہ، پرندے، رینگنے والے جانور، مچھلیاں اور جل تھلیے۔",
  "VERTEBRATE BONE | BODY INSIDE SKELETON | CATEGORY FIVE | MAMMAL BIRD REPTILE FISH AMPHIBIAN", ""),
 ("R05", A, [347.4, 370.9], "Invertebrates have no skeleton inside and no bones. They are in six groups: arthropods, molluscs, annelids, echinoderms, sponges and cnidarians.",
  "بے ریڑھ جانوروں کے اندر ڈھانچہ اور ہڈیاں نہیں ہوتیں۔ ان کے چھ گروہ ہیں: آرتھروپوڈز، مولسکس، اینیلڈز، ایکائنوڈرمز، اسفنج اور نائڈیرینز۔",
  "INVERTEBRATE | BODY INSIDE SKELETON NOT | BONE NOT | CATEGORY SIX", "The six names are in the caption only."),
 ("A15", A, [399.2, 401.0], "Goodbye, friends!", "خدا حافظ دوستو!", "GOODBYE", ""),
 ("P03b", P, [443.4, 450.2], "You can easily see flowering plants. Most plants on land are flowering plants.",
  "پھول دار پودے آسانی سے نظر آتے ہیں۔ خشکی کے زیادہ تر پودے پھول دار ہوتے ہیں۔", "FLOWER PLANT | SEE EASY | PLANT MOST FLOWER", ""),
 ("L01", P, [473.9, 477.8], "Let us look at the life cycle of flowering plants.", "آئیں پھول دار پودوں کا دورِ حیات دیکھیں۔",
  "FLOWER PLANT LIFE-CYCLE LOOK", ""),
 ("L02", P, [478.4, 487.4], "Seed. Plants start life as seeds. A seed has a hard cover that protects the baby plant inside.",
  "بیج۔ پودے اپنی زندگی بیج سے شروع کرتے ہیں۔ بیج کا سخت خول اندر موجود ننھے پودے کی حفاظت کرتا ہے۔",
  "SEED | PLANT START SEED | SEED HARD COVER | INSIDE BABY PLANT PROTECT", ""),
 ("L03", P, [487.8, 497.4], "Germination. The seed needs air, water and soil to grow. First tiny roots come out, then the stem grows.",
  "انکھوا پھوٹنا۔ بیج کو اگنے کے لیے ہوا، پانی اور مٹی چاہیے۔ پہلے چھوٹی جڑیں نکلتی ہیں، پھر تنا بڑھتا ہے۔",
  "SEED GROW NEED | FS:AIR WATER FS:SOIL | FIRST ROOT TINY | AFTER STEM GROW", "No air or soil entry: fingerspelled."),
 ("L04", P, [498.2, 505.4], "Seedling. A young plant comes out. You can see small leaves on the tiny plant.",
  "پنیری۔ ایک ننھا پودا نکلتا ہے۔ ننھے پودے پر چھوٹے پتے نظر آتے ہیں۔", "YOUNG PLANT | TINY LEAF SEE", ""),
 ("L05", P, [506.2, 514.8], "Mature plant. The young plant grows into a big plant with roots, stems and leaves.",
  "بالغ پودا۔ ننھا پودا بڑھ کر جڑوں، تنوں اور پتوں والا بڑا پودا بن جاتا ہے۔", "YOUNG PLANT GROW | BIG PLANT | ROOT STEM LEAF", ""),
 ("L06", P, [515.6, 528.0], "Flowering. The big plant makes flowers, and the flowers make seeds. The seeds fall down, and the life cycle starts again.",
  "پھول آنا۔ بڑا پودا پھول بناتا ہے، اور پھول بیج بناتے ہیں۔ بیج نیچے گرتے ہیں اور دورِ حیات پھر سے شروع ہو جاتا ہے۔",
  "BIG PLANT FLOWER MAKE | FLOWER SEED MAKE | SEED DOWN FALL | LIFE-CYCLE AGAIN START", ""),
 ("L07", P, [528.7, 539.3], "This is the life cycle of a plant: seed, germination, seedling, mature plant, flowering, and again.",
  "یہ پودے کا دورِ حیات ہے: بیج، انکھوا، پنیری، بالغ پودا، پھول، اور پھر سے۔",
  "THIS PLANT LIFE-CYCLE | SEED | GROW | YOUNG PLANT | BIG PLANT | FLOWER | AGAIN", ""),
 ("F01", P, [587.1, 593.9], "Now the life cycle of a non-flowering plant, the fern. It uses spores to make new plants.",
  "اب بغیر پھول کے پودے، فرن، کا دورِ حیات۔ یہ نئے پودے بنانے کے لیے سپورز استعمال کرتا ہے۔",
  "NOW PLANT FLOWER NOT FERN LIFE-CYCLE | SPORE NEW PLANT MAKE", ""),
 ("F02", P, [594.6, 604.4], "First, tiny spores appear under the leaves, in spore cases called sporangia.",
  "پہلے پتوں کے نیچے چھوٹے سپورز نکلتے ہیں، سپور کی تھیلیوں میں جنہیں سپورینجیا کہتے ہیں۔", "FIRST | LEAF DOWN SPORE TINY",
  "'Sporangia' is in the caption only."),
 ("F03", P, [605.2, 618.8], "Next, the grown plant makes male and female cells. They join, and a new fern grows.",
  "پھر بڑا پودا نر اور مادہ خلیے بناتا ہے۔ یہ آپس میں ملتے ہیں اور نیا فرن اگتا ہے۔",
  "AFTER | BIG PLANT MALE FEMALE MAKE | JOIN | NEW FERN GROW",
  "Simplified: the narration's gametophyte, gametes, zygote and DNA are left out. A teacher should check the wording."),
 ("F04", P, [619.3, 626.5], "Last, the fern grows and lets out spores. Then the life cycle starts again.",
  "آخر میں فرن بڑا ہو کر سپورز چھوڑتا ہے۔ پھر دورِ حیات دوبارہ شروع ہوتا ہے۔", "FINALLY FERN GROW | SPORE GIVE | LIFE-CYCLE AGAIN START", ""),
 ("P10", P, [657.8, 664.4], "Now you know a lot about flowering and non-flowering plants. Goodbye!",
  "اب آپ پھول دار اور بغیر پھول کے پودوں کے بارے میں بہت کچھ جانتے ہیں۔ خدا حافظ!",
  "NOW YOU KNOW | PLANT FLOWER | PLANT FLOWER NOT | GOODBYE", ""),
]
SENT = sorted(SENT + EXTRA, key=lambda x: x[2][0])
# FS words used more than once are fingerspelled only the first time; afterwards the word is still fingerspelled
# (no sign exists), so write them as FS: everywhere
SENT = [(i, p, v, en, ur, re.sub(r"(?<![:A-Z])(FERN|SPORE)\b", r"FS:\1", g), n) for i, p, v, en, ur, g, n in SENT]

CARDS = [
 {"id": "intro", "card": True, "title": "Groups of Living Things", "title_ur": "جانداروں کے گروہ",
  "text": "A Grade 4 science lesson in Pakistan Sign Language", "text_ur": "پاکستانی اشاروں کی زبان میں جماعت چہارم کا سائنس کا سبق",
  "note": "Ishaara AI, by Zaynab Shahid and Laiba Riaz", "gloss_line": "HELLO | WE LEARN | ALIVE CATEGORY"},
 "GREETING",
 {"id": "compare", "card": True, "title": "Plants and animals", "title_ur": "پودے اور جانور",
  "text": "Plants make their own food and stay in one place. Animals eat food and move from place to place.",
  "text_ur": "پودے اپنی خوراک خود بناتے ہیں اور ایک جگہ رہتے ہیں۔ جانور خوراک کھاتے ہیں اور جگہ جگہ جاتے ہیں۔",
  "gloss_line": "PLANT | EAT MAKE | STAY | FS:ANIMAL | EAT | MOVE"},
 {"id": "part1", "card": True, "title": "Part 1: Animals", "title_ur": "حصہ 1: جانور",
  "text": "Animals with a backbone, and animals without a backbone", "text_ur": "ریڑھ کی ہڈی والے جانور، اور بغیر ریڑھ کی ہڈی کے جانور",
  "gloss_line": "VERTEBRATE | INVERTEBRATE"},
 *[None],  # animal sentences
 {"id": "part2", "card": True, "title": "Part 2: Plants", "title_ur": "حصہ 2: پودے",
  "text": "Plants with flowers, and plants without flowers", "text_ur": "پھول دار پودے، اور بغیر پھول کے پودے",
  "gloss_line": "PLANT FLOWER | PLANT FLOWER NOT"},
 *[None],  # plant sentences
 {"id": "same", "card": True, "title": "Same and different", "title_ur": "ایک جیسے اور مختلف",
  "text": "All plants have roots, stems and leaves. Flowering plants make flowers and seeds. Non-flowering plants make spores or cones.",
  "text_ur": "سب پودوں کی جڑیں، تنے اور پتے ہوتے ہیں۔ پھول دار پودے پھول اور بیج بناتے ہیں۔ بغیر پھول کے پودے سپورز یا کون بناتے ہیں۔",
  "gloss_line": "PLANT ALL | ROOT STEM LEAF SAME | FLOWER PLANT | FLOWER SEED MAKE | PLANT FLOWER NOT | FS:SPORE CONE"},
 {"id": "diversity", "card": True, "title": "So many kinds of life", "title_ur": "زندگی کی کتنی ہی قسمیں",
  "text": "There are many different animals and plants. Every one is special. Let us protect them all.",
  "text_ur": "جانوروں اور پودوں کی بہت سی مختلف قسمیں ہیں۔ ہر ایک خاص ہے۔ آئیں ہم ان سب کی حفاظت کریں۔",
  "gloss_line": "FS:ANIMAL PLANT | CATEGORY DIFFERENT | EVERY SPECIAL | WE ALL PROTECT"},
 {"id": "end", "card": True, "title": "Well done!", "title_ur": "شاباش!", "text": "You have learned about the groups of living things.",
  "text_ur": "آپ نے جانداروں کے گروہوں کے بارے میں سیکھ لیا۔", "credits": True, "gloss_line": "YOU LEARN FINISH"},
]
segments = []
for c in CARDS:
    if c == "GREETING":
        segments += [{"id": i, "part": p, "video": v, "en": en, "ur": ur} for i, p, v, en, ur, g, n in SENT if i.startswith("G")]
    elif c is None:
        part = A if not any(s.get("part") == A and not s["id"].startswith("G") for s in segments) else P
        segments += [{"id": i, "part": p, "video": v, "en": en, "ur": ur} for i, p, v, en, ur, g, n in SENT if p == part and not i.startswith("G")]
    else:
        segments.append({k: v for k, v in c.items()})
lesson = {"heading": "Groups of Living Things", "grade": "Grade 4 Science", "file_name": "Living_Things_Lesson",
          "pictures_credit": "Happy Learning English and learning junction",
          "sources": [
              {"start": 0.0, "url": "https://www.youtube.com/watch?v=LGxmZqQBOdU", "channel": "Happy Learning English",
               "title": "THE ANIMAL KINGDOM. VERTEBRATES AND INVERTEBRATES | Educational Videos for Kids"},
              {"start": 413.0, "url": "https://www.youtube.com/watch?v=FbrjnHm-CnI", "channel": "learning junction",
               "title": "Flowering and non flowering plants | Plant life cycle | Video for Kids"}],
          "question_signs": {"A10": ["BEAR", "VERTEBRATE"]},
          "segments": segments}

units = []
for i, p, v, en, ur, g, n in SENT:
    units.append({"id": i, "tier": "CORE", "start_sec": v[0], "end_sec": v[1], "spoken_en": en, "caption_ur": ur,
                  "glosses": [t for t in g.replace("|", " ").split()], "gloss_line": g, "notes": n})
for c in CARDS:
    if isinstance(c, dict):
        units.append({"id": c["id"], "tier": "CORE", "start_sec": 0, "end_sec": 0, "spoken_en": c["text"], "caption_ur": c["text_ur"],
                      "glosses": c["gloss_line"].replace("|", " ").split(), "gloss_line": c["gloss_line"], "notes": "Title card, our own text."})

signs, problems = {}, []
def entry(title, cat):
    for x in lex:
        if x["cat"] == cat and x["title"].strip().lower() == title.lower():
            return x
    problems.append(f"{title}/{cat}")
for u in units:
    for t in u["glosses"]:
        if t.startswith("FS:") or t in rules["skip"] or t in rules["signs"] or t in signs:
            continue
        if t in lib:
            x = lib[t]
            signs[t] = {"status": x["status"], "title": x["dictionary_title"], "urdu": x["urdu"], "cat": x["category"],
                        "url": x["source_page"], "note": x.get("note", "")}
        elif t in NEW:
            title, cat, status, note = NEW[t]
            x = entry(title, cat)
            if x:
                signs[t] = {"status": status, "title": x["title"], "urdu": x["urdu"], "cat": cat, "url": x["url"], "note": note}
        else:
            problems.append(f"no entry chosen for {t}")
glosses = {"topic_id": "g4_science_groups_of_living_things", "title_en": "Groups of Living Things", "grade": 4, "subject": "science",
           "source_video": [s["url"] for s in lesson["sources"]], "review_status": "draft, not reviewed by a PSL signer",
           "timing_assumption_seconds": {"sign": 1.2, "classifier": 1.2, "pointing": 0.5, "fingerspelled_letter": 0.4},
           "units": units, "signs": dict(sorted(signs.items()))}
if problems:
    raise SystemExit("problems: " + ", ".join(problems))
(VID / "script").mkdir(exist_ok=True)
(VID / "script/Glosses.json").write_text(json.dumps(glosses, ensure_ascii=False, indent=1), encoding="utf-8")
(VID / "script/Lesson.json").write_text(json.dumps(lesson, ensure_ascii=False, indent=1), encoding="utf-8")
new = [t for t in signs if t not in lib]
print(len(segments), "segments,", len(units), "units,", len(signs), "signs,", len(new), "new:", " ".join(new))
print("fingerspelled:", sorted({t for u in units for t in u["glosses"] if t.startswith("FS:")}))
