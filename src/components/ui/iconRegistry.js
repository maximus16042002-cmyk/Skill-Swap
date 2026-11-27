/**
 * Explicit name -> component map for icons referenced by string in data
 * (notification types, achievements). Importing icons one by one keeps
 * lucide tree-shakeable instead of bundling the whole set.
 */
import {
  ArrowLeftRight, Handshake, XCircle, Undo2, CalendarPlus, CalendarCheck, CalendarX,
  PartyPopper, Star, MessageCircle, Bell, Sparkles, BadgeCheck, Layers, Lightbulb, Send,
  Network, MessagesSquare, Flame, Trophy, GraduationCap, MessageSquareHeart,
  Code2, Palette, Languages, Camera, Music, Dumbbell, BookOpen, Briefcase, Shapes,
} from 'lucide-react';

export const ICONS = {
  ArrowLeftRight, Handshake, XCircle, Undo2, CalendarPlus, CalendarCheck, CalendarX,
  PartyPopper, Star, MessageCircle, Bell, Sparkles, BadgeCheck, Layers, Lightbulb, Send,
  Network, MessagesSquare, Flame, Trophy, GraduationCap, MessageSquareHeart,
  Code2, Palette, Languages, Camera, Music, Dumbbell, BookOpen, Briefcase, Shapes,
};

export const getIcon = (name, fallback = Bell) => ICONS[name] || fallback;
