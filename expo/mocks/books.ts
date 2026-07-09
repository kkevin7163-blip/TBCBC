import { Book } from '@/types';

export const books: Book[] = [
  {
    id: '1',
    title: 'The Midnight Library',
    author: 'Matt Haig',
    price: 1950,
    cost: 975,
    coverImage: 'https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=400&h=600&fit=crop',
    description: 'Between life and death there is a library, and within that library, the shelves go on forever. Every book provides a chance to try another life you could have lived.',
    genre: 'Fiction',
    rating: 4.5,
    pages: 304,
    publishedYear: 2020,
    isFeatured: true,
    isNewArrival: false,
    isBookOfMonth: true,
    stock: 45,
    minStock: 10,
    supplierId: 'supplier-1',
    isbn: '9780525559474',
  },
  {
    id: '2',
    title: 'Atomic Habits',
    author: 'James Clear',
    price: 2210,
    cost: 1075,
    coverImage: 'https://images.unsplash.com/photo-1589829085413-56de8ae18c73?w=400&h=600&fit=crop',
    description: 'An easy and proven way to build good habits and break bad ones. Tiny changes, remarkable results.',
    genre: 'Self-Help',
    rating: 4.8,
    pages: 320,
    publishedYear: 2018,
    isFeatured: true,
    isNewArrival: false,
    stock: 8,
    minStock: 15,
    supplierId: 'supplier-1',
    isbn: '9780735211292',
  },
  {
    id: '3',
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    price: 2470,
    cost: 1170,
    coverImage: 'https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=400&h=600&fit=crop',
    description: 'A lone astronaut must save the earth from disaster in this propulsive interstellar adventure.',
    genre: 'Sci-Fi',
    rating: 4.7,
    pages: 496,
    publishedYear: 2021,
    isFeatured: false,
    isNewArrival: true,
    stock: 32,
    minStock: 10,
    supplierId: 'supplier-1',
    isbn: '9780593135204',
  },
  {
    id: '4',
    title: 'The Song of Achilles',
    author: 'Madeline Miller',
    price: 1820,
    cost: 880,
    coverImage: 'https://images.unsplash.com/photo-1512820790803-83ca734da794?w=400&h=600&fit=crop',
    description: "A tale of gods, kings, immortal fame, and the human heart. A reimagining of Homer's Iliad.",
    genre: 'Historical Fiction',
    rating: 4.6,
    pages: 378,
    publishedYear: 2012,
    isFeatured: true,
    isNewArrival: false,
    stock: 0,
    minStock: 10,
    supplierId: 'supplier-1',
    isbn: '9780062060624',
  },
  {
    id: '5',
    title: 'Educated',
    author: 'Tara Westover',
    price: 2080,
    cost: 1010,
    coverImage: 'https://images.unsplash.com/photo-1497633762265-9d179a990aa6?w=400&h=600&fit=crop',
    description: 'A memoir about a young girl who leaves her survivalist family and goes on to earn a PhD from Cambridge University.',
    genre: 'Memoir',
    rating: 4.4,
    pages: 352,
    publishedYear: 2018,
    isFeatured: false,
    isNewArrival: true,
    stock: 22,
    minStock: 8,
    supplierId: 'supplier-1',
    isbn: '9780399590504',
  },
  {
    id: '6',
    title: 'Klara and the Sun',
    author: 'Kazuo Ishiguro',
    price: 2340,
    cost: 1105,
    coverImage: 'https://images.unsplash.com/photo-1495446815901-a7297e633e8d?w=400&h=600&fit=crop',
    description: 'From the Nobel Prize-winning author, a magnificent new novel about the wonders and perils of technology.',
    genre: 'Fiction',
    rating: 4.3,
    pages: 307,
    publishedYear: 2021,
    isFeatured: false,
    isNewArrival: true,
    stock: 5,
    minStock: 12,
    supplierId: 'supplier-1',
    isbn: '9780593318171',
  },
  {
    id: '7',
    title: 'The Psychology of Money',
    author: 'Morgan Housel',
    price: 1885,
    cost: 910,
    coverImage: 'https://images.unsplash.com/photo-1554244933-d876deb6b2ff?w=400&h=600&fit=crop',
    description: 'Timeless lessons on wealth, greed, and happiness doing well with money.',
    genre: 'Finance',
    rating: 4.6,
    pages: 256,
    publishedYear: 2020,
    isFeatured: false,
    isNewArrival: false,
    stock: 60,
    minStock: 15,
    supplierId: 'supplier-1',
    isbn: '9780857197689',
  },
  {
    id: '8',
    title: 'Circe',
    author: 'Madeline Miller',
    price: 2015,
    cost: 945,
    coverImage: 'https://images.unsplash.com/photo-1524578271613-d550eacf6090?w=400&h=600&fit=crop',
    description: 'In the house of Helios, god of the sun and mightiest of the Titans, a daughter is born.',
    genre: 'Fantasy',
    rating: 4.5,
    pages: 393,
    publishedYear: 2018,
    isFeatured: true,
    isNewArrival: false,
    stock: 18,
    minStock: 10,
    supplierId: 'supplier-1',
    isbn: '9781409231428',
  },
];

export const genres = ['All', 'Fiction', 'Self-Help', 'Sci-Fi', 'Historical Fiction', 'Memoir', 'Fantasy', 'Finance'];

export function getBookById(id: string): Book | undefined {
  return books.find(b => b.id === id);
}

export function getFeaturedBooks(): Book[] {
  return books.filter(b => b.isFeatured);
}

export function getNewArrivals(): Book[] {
  return books.filter(b => b.isNewArrival);
}

export function getBooksByGenre(genre: string): Book[] {
  if (genre === 'All') return books;
  return books.filter(b => b.genre === genre);
}

export function getBookOfMonth(): Book | undefined {
  return books.find(b => b.isBookOfMonth);
}

export function getLowStockBooks(): Book[] {
  return books.filter(b => b.stock <= b.minStock);
}

export function getOutOfStockBooks(): Book[] {
  return books.filter(b => b.stock === 0);
}
