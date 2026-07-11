import { Conversation, ChatMessage } from '@/types';

export const initialConversations: Conversation[] = [
  {
    id: 'conv-1',
    participantIds: ['member-1', 'member-2'],
    participantNames: ['Reader', 'Sarah Wairimu'],
    lastMessage: 'Hey! Are you interested in swapping books?',
    lastMessageAt: '2026-02-10T15:30:00.000Z',
    unreadCount: 1,
  },
  {
    id: 'conv-2',
    participantIds: ['member-1', 'member-3'],
    participantNames: ['Reader', 'James Mwangi'],
    lastMessage: 'The book club meeting was great!',
    lastMessageAt: '2026-02-09T18:45:00.000Z',
    unreadCount: 0,
  },
];

export const initialMessages: ChatMessage[] = [
  {
    id: 'msg-1',
    conversationId: 'conv-1',
    senderId: 'member-2',
    senderName: 'Sarah Wairimu',
    text: 'Hi there! I saw you have Dune listed for swap.',
    createdAt: '2026-02-10T15:00:00.000Z',
  },
  {
    id: 'msg-2',
    conversationId: 'conv-1',
    senderId: 'member-1',
    senderName: 'Reader',
    text: "Yes! I'm looking to swap it. What do you have?",
    createdAt: '2026-02-10T15:15:00.000Z',
  },
  {
    id: 'msg-3',
    conversationId: 'conv-1',
    senderId: 'member-2',
    senderName: 'Sarah Wairimu',
    text: 'Hey! Are you interested in swapping books?',
    createdAt: '2026-02-10T15:30:00.000Z',
  },
  {
    id: 'msg-4',
    conversationId: 'conv-2',
    senderId: 'member-3',
    senderName: 'James Mwangi',
    text: 'Did you enjoy the last book pick?',
    createdAt: '2026-02-09T18:00:00.000Z',
  },
  {
    id: 'msg-5',
    conversationId: 'conv-2',
    senderId: 'member-1',
    senderName: 'Reader',
    text: 'Absolutely! The Midnight Library was incredible.',
    createdAt: '2026-02-09T18:20:00.000Z',
  },
  {
    id: 'msg-6',
    conversationId: 'conv-2',
    senderId: 'member-3',
    senderName: 'James Mwangi',
    text: 'The book club meeting was great!',
    createdAt: '2026-02-09T18:45:00.000Z',
  },
];
