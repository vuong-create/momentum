import {
  Activity, AlarmClock, Apple, Archive, ArrowUpRight, Backpack, Banknote, Bath, BedDouble, Bike,
  Binoculars, Book, BookMarked, BookOpen, Bookmark, BottleWine, Brain, BriefcaseBusiness, Brush,
  Bus, Calendar, Camera, Car, Carrot, ChartNoAxesColumnIncreasing, Check, ChefHat, ClipboardList,
  Clock, CloudSun, Coffee, Coins, Compass, CookingPot, CreditCard, Croissant, CupSoda, Dumbbell,
  Droplet, Earth, Egg, Ellipsis, Eye, Film, Fish, Flag, Flame, Flower2, Footprints, Gamepad2,
  Gift, GlassWater, Globe, GraduationCap, Guitar, HandHeart, Handshake, Headphones, Heart, HeartPulse,
  House, IceCreamCone, Languages, Laptop, Leaf, Library, ListChecks, Mail, Map as MapIcon, MapPin, Megaphone,
  Mic, Monitor, Moon, Mountain, Music, NotebookPen, Palette, Pencil, PersonStanding, Phone, Piano,
  PiggyBank, Pizza, Plane, Play, Plus, Podcast, Receipt, Repeat, Rocket, Salad, Sandwich, Scissors,
  ShoppingBag, ShoppingBasket, ShoppingCart, Shuffle, Smile, Snowflake, Sofa, Soup, Sparkles,
  Sprout, Star, Sun, Sunrise, Sunset, Target, Timer, TrainFront, Trash2, TrendingUp, Trophy,
  Truck, Umbrella, Users, Utensils, Video, Volleyball, Wallet, WandSparkles, Waves, Wheat, Wind,
  Wine, Wrench, Zap, Banana, BicepsFlexed, Calculator, Cat, Cherry, CircleDollarSign, Dog, Drum, Glasses,
  Goal, Grape, Joystick, Landmark, Luggage, Medal, MessagesSquare, Microwave, Milk, PenTool, Pill,
  Puzzle, ShieldPlus, ShowerHead, Tent, Trees, UserRound, type LucideIcon,
} from "lucide-react";

type Row = [slug: string, glyph: LucideIcon, keywords?: string];
const groups = {
  Fitness: [
    ["dumbbell", Dumbbell, "gym workout lift weights strength training"], ["activity", Activity, "cardio exercise"],
    ["heart-pulse", HeartPulse, "cardio health"], ["footprints", Footprints, "walk steps run running"],
    ["person-standing", PersonStanding, "stretch yoga mobility posture"], ["bike", Bike, "cycling ride"],
    ["volleyball", Volleyball, "sports vb coaching practice"], ["waves", Waves, "swim pool surf"],
    ["timer", Timer, "intervals pace"], ["target", Target, "accuracy sport"], ["trophy", Trophy, "win competition"],
    ["flame", Flame, "intensity"], ["zap", Zap, "explosive speed"], ["mountain", Mountain, "hike climbing"],
    ["biceps", BicepsFlexed, "arms push pull gym strength"], ["medal", Medal, "win exercise race"], ["goal", Goal, "soccer sports"],
  ],
  Wellness: [
    ["glass-water", GlassWater, "drink water hydrate hydration"], ["droplet", Droplet, "water hydrate"],
    ["bed-double", BedDouble, "rest sleep nap"], ["moon", Moon, "night bedtime sleep"], ["sun", Sun, "sunlight daylight"],
    ["sunrise", Sunrise, "morning wake"], ["sunset", Sunset, "evening wind down"], ["wind", Wind, "breath breathing meditate"],
    ["brain", Brain, "meditation mental health"], ["smile", Smile, "mood happiness"], ["bath", Bath, "shower hygiene"],
    ["leaf", Leaf, "relax nature"], ["flower", Flower2, "flower calm"], ["sparkles", Sparkles, "clean skincare self care"],
    ["sofa", Sofa, "rest recovery"], ["alarm-clock", AlarmClock, "wake up"], ["eye", Eye, "screen break"],
    ["pill", Pill, "medication vitamins supplements creatine"], ["shield-plus", ShieldPlus, "health care"], ["shower", ShowerHead, "shower rinse"],
  ],
  Food: [
    ["chef-hat", ChefHat, "chef cooking"], ["cooking-pot", CookingPot, "cook dinner meal prep recipe skillet"],
    ["utensils", Utensils, "meal lunch dinner food eating"], ["salad", Salad, "vegetables greens"],
    ["apple", Apple, "fruit snack"], ["carrot", Carrot, "vegetables"], ["egg", Egg, "breakfast protein"],
    ["fish", Fish, "seafood meal"], ["wheat", Wheat, "grains bread"], ["croissant", Croissant, "bakery pastry"],
    ["sandwich", Sandwich], ["pizza", Pizza, "takeout"], ["soup", Soup, "meal bowl"], ["coffee", Coffee, "tea brew caffeine"],
    ["cup-soda", CupSoda, "drink soda"], ["wine", Wine, "alcohol"], ["bottle-wine", BottleWine, "bottle alcohol"],
    ["ice-cream", IceCreamCone, "dessert"], ["grocery-basket", ShoppingBasket, "groceries shopping"],
    ["banana", Banana, "fruit snack"], ["cherry", Cherry, "fruit"], ["grape", Grape, "fruit"],
    ["milk", Milk, "breakfast dairy"], ["microwave", Microwave, "heat meal leftovers"],
  ],
  Learning: [
    ["book-open", BookOpen, "read reading pages books"], ["book", Book, "read reading pages"],
    ["book-marked", BookMarked, "reading study textbook"], ["bookmark", Bookmark, "save reading"],
    ["library", Library, "books read research"], ["notebook-pen", NotebookPen, "journal diary notes writing"],
    ["pencil", Pencil, "write draw"], ["languages", Languages, "chinese mandarin vocabulary practice study"],
    ["graduation-cap", GraduationCap, "school class course"], ["globe", Globe, "geography language world"],
    ["headphones", Headphones, "listen audiobook music"], ["podcast", Podcast, "listen audio"],
    ["binoculars", Binoculars, "observe research"], ["mic", Mic, "speaking voice pronunciation"],
    ["glasses", Glasses, "reading focus"], ["calculator", Calculator, "math practice"],
  ],
  Social: [
    ["users", Users, "friends family group people"], ["heart", Heart, "date partner love"],
    ["hand-heart", HandHeart, "kindness volunteer help gratitude"], ["handshake", Handshake, "meet social connect"],
    ["phone", Phone, "call contact talk"], ["mail", Mail, "message email"], ["video", Video, "video call"],
    ["gift", Gift, "birthday celebrate"], ["megaphone", Megaphone, "event announce"],
    ["camera", Camera, "photo memories"], ["music", Music, "party dance music"],
    ["person", UserRound, "alone solo"], ["messages", MessagesSquare, "chat conversation friends"],
  ],
  "Work and money": [
    ["briefcase", BriefcaseBusiness, "work job office"], ["calendar", Calendar, "planning appointment"],
    ["clipboard-list", ClipboardList, "plan organize checklist"], ["list-checks", ListChecks, "task checklist"],
    ["laptop", Laptop, "software study work computer"], ["monitor", Monitor, "computer overtime screen"],
    ["clock", Clock, "time focus"], ["chart", ChartNoAxesColumnIncreasing, "progress analytics stats"],
    ["trending-up", TrendingUp, "growth investing market stocks"], ["arrow-up-right", ArrowUpRight, "growth improve"],
    ["wallet", Wallet, "budget spending money"], ["banknote", Banknote, "cash money"], ["coins", Coins, "change money"],
    ["credit-card", CreditCard, "payment spending"], ["piggy-bank", PiggyBank, "savings no spend"],
    ["receipt", Receipt, "transactions ledger"], ["shopping-cart", ShoppingCart, "shopping purchases"],
    ["shopping-bag", ShoppingBag, "shopping purchases"], ["archive", Archive, "files organize"],
    ["dollar", CircleDollarSign, "money no spend budget"], ["bank", Landmark, "banking savings"],
  ],
  "Home and travel": [
    ["house", House, "home stayed in"], ["sprout", Sprout, "garden plants"], ["trash", Trash2, "clean chores"],
    ["wrench", Wrench, "repair tools chores"], ["scissors", Scissors, "craft cut haircut"],
    ["car", Car, "drive commute road trip"], ["bus", Bus, "transit commute"], ["train", TrainFront, "rail commute"],
    ["plane", Plane, "flight trip travel"], ["truck", Truck, "delivery move"], ["backpack", Backpack, "hike school travel"],
    ["map", MapIcon, "travel explore"], ["map-pin", MapPin, "location visit"], ["compass", Compass, "hike navigation"],
    ["earth", Earth, "planet outdoors travel"], ["cloud-sun", CloudSun, "weather outdoors"],
    ["umbrella", Umbrella, "rain"], ["snowflake", Snowflake, "winter cold"],
    ["dog", Dog, "pet walk"], ["cat", Cat, "pet care"], ["tent", Tent, "camping outdoors"],
    ["trees", Trees, "forest outdoors nature"], ["luggage", Luggage, "pack trip travel"],
  ],
  Creative: [
    ["palette", Palette, "art paint color"], ["brush", Brush, "paint art draw"], ["guitar", Guitar, "music practice"],
    ["piano", Piano, "music practice keyboard"], ["film", Film, "movie watch"], ["play", Play, "show watch media"],
    ["gamepad", Gamepad2, "gaming games"], ["star", Star, "favorite creative"], ["wand", WandSparkles, "create ideas"],
    ["rocket", Rocket, "project launch"], ["flag", Flag, "milestone"], ["repeat", Repeat, "routine habit"],
    ["shuffle", Shuffle, "random variety"], ["check", Check, "done complete"], ["plus", Plus, "add"],
    ["ellipsis", Ellipsis, "other general"],
    ["pen-tool", PenTool, "design illustration"], ["drum", Drum, "music rhythm"],
    ["puzzle", Puzzle, "hobby solve"], ["joystick", Joystick, "gaming games"],
  ],
} satisfies Record<string, Row[]>;

export type HabitIconEntry = { id: string; label: string; category: string; glyph: LucideIcon; keywords: string };
export const habitIconCategories = Object.keys(groups);
export const habitIcons: HabitIconEntry[] = Object.entries(groups).flatMap(([category, entries]) =>
  (entries as Row[]).map(([slug, glyph, keywords = ""]) => ({
    id: "lucide:" + slug, label: slug.replace(/-/g, " ").replace(/^./, first => first.toUpperCase()), category, glyph, keywords,
  })));

const byId = new Map(habitIcons.map(icon => [icon.id, icon]));
const legacy = new Map(Object.entries({
  progress: "chart", journal: "book-open", athletics: "dumbbell", chinese: "languages",
  cooking: "cooking-pot", planner: "calendar", finance: "trending-up", home: "house",
}));
export function findHabitIcon(id?: string | null) {
  if (!id) return undefined;
  const slug = legacy.get(id);
  return byId.get(slug ? "lucide:" + slug : id);
}

function words(text: string): string[] { return text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []; }
export function searchHabitIcons(query: string, category = "") {
  const terms = words(query);
  return habitIcons.filter(icon => {
    const haystack = (icon.label + " " + icon.keywords).toLowerCase();
    return (!category || icon.category === category) && terms.every(term => haystack.includes(term));
  });
}

export function suggestedHabitIcons(title: string, category: string) {
  const terms = termsForSuggestion(title);
  const categoryText = category.toLowerCase().trim();
  return habitIcons.map(icon => {
    const label = words(icon.label), keywords = words(icon.keywords);
    const score = terms.reduce((total, term) => total + (label.includes(term) ? 3 : keywords.includes(term) ? 2 : 0), 0) +
      (categoryText && icon.category.toLowerCase() === categoryText ? 1 : 0);
    return { icon, score };
  }).filter(result => result.score > 0).sort((a, b) => b.score - a.score).slice(0, 6).map(result => result.icon);
}

function termsForSuggestion(title: string) {
  return words(title).filter(word => word.length > 1 && !["min", "minutes", "day", "the", "for"].includes(word));
}
