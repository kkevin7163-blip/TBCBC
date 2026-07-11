import { SwapListing, SwapRequest, MyBook } from '@/types';

export const initialMyBooks: MyBook[] = [
  {
    id: 'mb-1',
    title: 'Dune',
    author: 'Frank Herbert',
    coverImage: 'https://images.unsplash.com/photo-1509021436665-8f07dbf5bf1d?w=400&h=600&fit=crop',
    genre: 'Sci-Fi',
    condition: 'good',
    availableForSwap: true,
    ownerId: 'member-1',
  },
  {
    id: 'mb-2',
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    coverImage: 'https://images.unsplash.com/photo-1543002588-bfa74002ed7e?w=400&h=600&fit=crop',
    genre: 'Fiction',
    condition: 'like-new',
    availableForSwap: false,
    ownerId: 'member-1',
  },
];

export const initialSwapListings: SwapListing[] = [
  {
    id: 'swap-1',
    book: {
      id: 'mb-s1',
      title: '1984',
      author: 'George Orwell',
      coverImage: 'https://images.unsplash.com/photo-1541963463532-d68292c34b19?w=400&h=600&fit=crop',
      genre: 'Fiction',
      condition: 'good',
      availableForSwap: true,
      ownerId: 'member-2',
    },
    ownerId: 'member-2',
    ownerName: 'Sarah Wairimu',
    description: 'Classic dystopian novel in good condition. Minor wear on spine.',
    lookingFor: 'Any sci-fi or fantasy book',
    status: 'available',
    createdAt: '2026-02-05T10:00:00.000Z',
  },
  {
    id: 'swap-2',
    book: {
      id: 'mb-s2',
      title: 'Sapiens',
      author: 'Yuval Noah Harari',
      coverImage: 'https://images.unsplash.com/photo-1532012197267-da84d127e765?w=400&h=600&fit=crop',
      genre: 'Non-Fiction',
      condition: 'like-new',
      availableForSwap: true,
      ownerId: 'member-3',
    },
    ownerId: 'member-3',
    ownerName: 'James Mwangi',
    description: 'Barely read, practically brand new. A fascinating history of humankind.',
    lookingFor: 'Self-help or psychology books',
    status: 'available',
    createdAt: '2026-02-07T14:30:00.000Z',
  },
  {
    id: 'swap-3',
    book: {
      id: 'mb-s3',
      title: 'The Alchemist',
      author: 'Paulo Coelho',
      coverImage: 'https://images.unsplash.com/photo-1476275466078-4007374efbbe?w=400&h=600&fit=crop',
      genre: 'Fiction',
      condition: 'fair',
      availableForSwap: true,
      ownerId: 'member-4',
    },
    ownerId: 'member-4',
    ownerName: 'Maya Patel',
    description: 'Well-loved copy with some highlighting. A beautiful story about following your dreams.',
    lookingFor: 'Any fiction or memoir',
    status: 'available',
    createdAt: '2026-02-09T09:15:00.000Z',
  },
];

export const initialSwapRequests: SwapRequest[] = [];
